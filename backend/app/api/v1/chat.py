import asyncio
import json
from collections.abc import AsyncGenerator
from io import BytesIO

from chromadb.errors import InvalidArgumentError
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response, StreamingResponse
from reportlab.pdfgen import canvas
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.generation.llm_client import LLMHTTPError, get_llm_client
from app.core.generation.prompt_builder import build_prompt
from app.core.pipeline import answer_question, citations_from_chunks
from app.core.retrieval.retriever import retrieve_context
from app.core.retrieval.vector_store import ChromaVectorStore
from app.db import get_db_session
from app.dependencies import ensure_user_owns_documents, get_current_user
from app.models.chat import ChatMessage, ChatSession, ChatSessionDocument
from app.models.user import User
from app.schemas.query import Citation, QueryRequest, QueryResponse

router = APIRouter(prefix="/chat", tags=["chat"])
llm = get_llm_client()
store = ChromaVectorStore()


def _prepare_prompt_and_citations(payload: QueryRequest) -> tuple[str, list[dict[str, str | int | None]]]:
    chunks = retrieve_context(
        question=payload.question,
        store=store,
        document_ids=payload.document_ids,
    )
    prompt_chunks = [{"text": c["text"]} for c in chunks]
    prompt = build_prompt(question=payload.question, chunks=prompt_chunks)
    citations = citations_from_chunks(chunks)
    return prompt, citations


def _encode_sse(event: str | None, data: str) -> str:
    lines = data.splitlines() or [""]
    parts: list[str] = []
    if event:
        parts.append(f"event: {event}")
    parts.extend(f"data: {line}" for line in lines)
    return "\n".join(parts) + "\n\n"


async def _validate_session_documents(payload: QueryRequest, user: User, db: AsyncSession) -> None:
    if payload.session_id is None:
        return
    cs = await db.get(ChatSession, payload.session_id)
    if cs is None or cs.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    result = await db.execute(
        select(ChatSessionDocument.document_id).where(ChatSessionDocument.session_id == payload.session_id)
    )
    linked = set(result.scalars().all())
    if set(payload.document_ids) != linked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="document_ids must match the selected chat session documents",
        )


@router.post("", response_model=QueryResponse)
async def chat_once(
    payload: QueryRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
) -> QueryResponse:
    await ensure_user_owns_documents(user, payload.document_ids, db)
    await _validate_session_documents(payload, user, db)
    try:
        answer, citations = await answer_question(
            payload.question, store=store, llm=llm, document_ids=payload.document_ids
        )
    except InvalidArgumentError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Vector index mismatch or unavailable. Re-upload documents or clear chroma_data after changing "
                f"OLLAMA_EMBEDDING_MODEL. Details: {exc!s}"
            ),
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc) or "Embedding or retrieval service unavailable.",
        ) from exc
    except LLMHTTPError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=exc.detail) from exc

    citation_models = [Citation(**item) for item in citations]
    if payload.session_id is not None:
        db.add(
            ChatMessage(
                session_id=payload.session_id,
                role="user",
                content=payload.question,
                citations_json=None,
            )
        )
        db.add(
            ChatMessage(
                session_id=payload.session_id,
                role="assistant",
                content=answer,
                citations_json=[c.model_dump() for c in citation_models],
            )
        )
        await db.commit()
    return QueryResponse(answer=answer, citations=citation_models)


@router.post("/stream")
async def stream_chat(
    payload: QueryRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
) -> StreamingResponse:
    """Stream SSE: citations event, then token chunks, then done; optional session persistence."""
    await ensure_user_owns_documents(user, payload.document_ids, db)
    await _validate_session_documents(payload, user, db)

    try:
        prompt, citation_list = await asyncio.to_thread(_prepare_prompt_and_citations, payload)
    except InvalidArgumentError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Vector index mismatch or unavailable. Re-upload documents or clear chroma_data after changing "
                f"OLLAMA_EMBEDDING_MODEL. Details: {exc!s}"
            ),
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc) or "Embedding or retrieval service unavailable.",
        ) from exc

    async def stream_with_llm_errors() -> AsyncGenerator[str, None]:
        answer_parts: list[str] = []
        persist_ok = False
        try:
            yield _encode_sse("citations", json.dumps(citation_list))
            async for token in llm.stream(prompt):
                answer_parts.append(token)
                yield _encode_sse(None, token)
            yield _encode_sse("done", "[DONE]")
            persist_ok = True
        except LLMHTTPError as exc:
            yield _encode_sse(None, f"[LLM error] {exc.detail}")
            yield _encode_sse("done", "[DONE]")
        finally:
            if persist_ok and payload.session_id is not None:
                full = "".join(answer_parts)
                citations_payload = [dict(c) for c in citation_list]
                db.add(
                    ChatMessage(
                        session_id=payload.session_id,
                        role="user",
                        content=payload.question,
                        citations_json=None,
                    )
                )
                db.add(
                    ChatMessage(
                        session_id=payload.session_id,
                        role="assistant",
                        content=full,
                        citations_json=citations_payload,
                    )
                )
                await db.commit()

    return StreamingResponse(stream_with_llm_errors(), media_type="text/event-stream")


@router.post("/export", response_class=Response)
async def export_chat(
    payload: QueryRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> Response:
    """Export grounded answer to a simple PDF report."""
    await ensure_user_owns_documents(user, payload.document_ids, session)
    try:
        answer, _ = await answer_question(payload.question, store=store, llm=llm, document_ids=payload.document_ids)
    except InvalidArgumentError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Vector index mismatch or unavailable. Re-upload documents or clear chroma_data after changing "
                f"OLLAMA_EMBEDDING_MODEL. Details: {exc!s}"
            ),
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc) or "Embedding or retrieval service unavailable.",
        ) from exc
    except LLMHTTPError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=exc.detail) from exc
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer)
    pdf.drawString(60, 800, "DocMind Export")
    pdf.drawString(60, 780, f"Question: {payload.question[:120]}")
    y = 760
    for line in _wrap_text(answer, 90):
        pdf.drawString(60, y, line)
        y -= 14
        if y < 60:
            pdf.showPage()
            y = 800
    pdf.save()
    return Response(content=buffer.getvalue(), media_type="application/pdf")


def _wrap_text(text: str, width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur: list[str] = []
    count = 0
    for w in words:
        add = len(w) + (1 if cur else 0)
        if count + add > width and cur:
            lines.append(" ".join(cur))
            cur = [w]
            count = len(w)
        else:
            cur.append(w)
            count += add
    if cur:
        lines.append(" ".join(cur))
    return lines or [""]

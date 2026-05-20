from chromadb.errors import InvalidArgumentError
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.generation.llm_client import LLMHTTPError, get_llm_client
from app.core.pipeline import answer_question
from app.core.retrieval.vector_store import ChromaVectorStore
from app.db import get_db_session
from app.dependencies import ensure_user_owns_documents, get_current_user
from app.models.user import User
from app.schemas.query import Citation, QueryRequest, QueryResponse

router = APIRouter(prefix="/query", tags=["query"])
store = ChromaVectorStore()
llm = get_llm_client()


@router.post("", response_model=QueryResponse)
async def query_documents(
    payload: QueryRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> QueryResponse:
    """Run non-streaming grounded query over indexed chunks."""
    await ensure_user_owns_documents(user, payload.document_ids, session)
    try:
        answer, citations = await answer_question(
            payload.question, store=store, llm=llm, document_ids=payload.document_ids
        )
    except InvalidArgumentError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Vector index mismatch or unavailable. If you changed OLLAMA_EMBEDDING_MODEL, "
                "re-upload documents or clear the chroma_data folder so chunks match the new embedding size. "
                f"Details: {exc!s}"
            ),
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc) or "Embedding or retrieval service unavailable.",
        ) from exc
    except LLMHTTPError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=exc.detail) from exc
    return QueryResponse(answer=answer, citations=[Citation(**item) for item in citations])

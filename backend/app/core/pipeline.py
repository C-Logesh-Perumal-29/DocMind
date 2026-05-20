from __future__ import annotations

from pathlib import Path
from typing import Any
from uuid import UUID

from app.core.generation.llm_client import LLMClient
from app.core.generation.prompt_builder import build_prompt
from app.core.ingestion.chunker import chunk_text
from app.core.ingestion.embedder import embed_texts
from app.core.ingestion.parser import parse_document
from app.core.retrieval.retriever import retrieve_context
from app.core.retrieval.vector_store import VectorStore


async def ingest_document(document_id: UUID, file_path: Path, content_type: str, store: VectorStore) -> int:
    """Parse, chunk, embed, and index a document into vector store."""
    text, segments = await parse_document(file_path=file_path, content_type=content_type)
    chunks = chunk_text(text)
    if not chunks:
        chunks = ["[No extractable text for this document.]"]
    embeddings = embed_texts(chunks)
    metadata = []
    for index, chunk in enumerate(chunks):
        page = segments[min(index, len(segments) - 1)].get("page") if segments else None
        md: dict[str, Any] = {"document_id": str(document_id), "snippet": chunk[:240]}
        if page is not None:
            md["page"] = int(page)
        metadata.append(md)
    store.upsert(document_id=str(document_id), embeddings=embeddings, chunks=chunks, metadata=metadata)
    return len(chunks)


def citations_from_chunks(chunks: list[dict]) -> list[dict[str, str | int | None]]:
    """Build citation metadata from retrieved chunks (order matches [1], [2] in prompt)."""
    citations: list[dict[str, str | int | None]] = []
    for c in chunks:
        meta = c.get("metadata") or {}
        raw_page = meta.get("page")
        page: int | None
        if raw_page is None:
            page = None
        else:
            page = int(raw_page) if not isinstance(raw_page, int) else raw_page
        citations.append(
            {
                "chunk_id": str(c["chunk_id"]),
                "page": page,
                "snippet": str(meta.get("snippet", "") or ""),
            }
        )
    return citations


async def answer_question(
    question: str,
    store: VectorStore,
    llm: LLMClient,
    document_ids: list[UUID],
) -> tuple[str, list[dict[str, str | int | None]]]:
    """Run retrieval-augmented generation pipeline over selected documents."""
    chunks = retrieve_context(question=question, store=store, document_ids=document_ids)
    prompt_chunks = [{"text": c["text"]} for c in chunks]
    prompt = build_prompt(question=question, chunks=prompt_chunks)
    answer = await llm.complete(prompt)
    citations = citations_from_chunks(chunks)
    return answer, citations

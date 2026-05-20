from __future__ import annotations

from uuid import UUID

from app.core.ingestion.embedder import embed_texts
from app.core.retrieval.reranker import rerank
from app.core.retrieval.vector_store import VectorStore


def retrieve_context(
    question: str,
    store: VectorStore,
    top_k: int = 8,
    rerank_k: int = 5,
    document_ids: list[UUID] | None = None,
) -> list[dict]:
    """Retrieve most relevant chunks, optionally scoped to selected documents."""
    query_embedding = embed_texts([question])[0]
    id_filter: list[str] | None = None
    if document_ids is not None:
        id_filter = [str(d) for d in document_ids]
    candidates = store.query(query_embedding=query_embedding, top_k=top_k, document_ids=id_filter)
    return rerank(question=question, chunks=candidates, top_k=rerank_k)

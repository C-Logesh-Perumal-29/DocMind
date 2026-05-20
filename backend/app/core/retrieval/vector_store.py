from abc import ABC, abstractmethod
from typing import Any

import chromadb

from app.config import chroma_collection_name_for_embedding_model, get_settings


class VectorStore(ABC):
    """Abstract vector store contract."""

    @abstractmethod
    def upsert(self, document_id: str, embeddings: list[list[float]], chunks: list[str], metadata: list[dict[str, Any]]) -> None:
        """Insert or update vectors."""

    @abstractmethod
    def query(
        self, query_embedding: list[float], top_k: int = 8, document_ids: list[str] | None = None
    ) -> list[dict[str, Any]]:
        """Query nearest chunks, optionally limited to given document ids."""

    @abstractmethod
    def delete_document(self, document_id: str) -> None:
        """Remove all vectors for a document."""


class ChromaVectorStore(VectorStore):
    """Persistent Chroma implementation."""

    def __init__(self, collection_name: str | None = None) -> None:
        settings = get_settings()
        name = collection_name or chroma_collection_name_for_embedding_model(settings.ollama_embedding_model)
        client = chromadb.PersistentClient(path=settings.chroma_persist_directory)
        self.collection = client.get_or_create_collection(name=name)

    def upsert(
        self, document_id: str, embeddings: list[list[float]], chunks: list[str], metadata: list[dict[str, Any]]
    ) -> None:
        ids = [f"{document_id}_{idx}" for idx in range(len(chunks))]
        self.collection.upsert(ids=ids, embeddings=embeddings, documents=chunks, metadatas=metadata)

    def query(self, query_embedding: list[float], top_k: int = 8, document_ids: list[str] | None = None) -> list[dict[str, Any]]:
        where: dict[str, Any] | None = None
        if document_ids:
            where = {"document_id": {"$in": document_ids}}
        kwargs: dict[str, Any] = {"query_embeddings": [query_embedding], "n_results": top_k}
        if where is not None:
            kwargs["where"] = where
        result = self.collection.query(**kwargs)
        out: list[dict[str, Any]] = []
        for idx, doc in enumerate(result["documents"][0]):
            meta = result["metadatas"][0][idx]
            dist = result["distances"][0][idx] if result.get("distances") else None
            out.append(
                {
                    "chunk_id": result["ids"][0][idx],
                    "text": doc,
                    "metadata": meta,
                    "distance": dist,
                }
            )
        return out

    def delete_document(self, document_id: str) -> None:
        self.collection.delete(where={"document_id": document_id})

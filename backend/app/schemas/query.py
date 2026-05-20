import uuid

from pydantic import BaseModel, Field


class QueryRequest(BaseModel):
    """RAG query payload."""

    document_ids: list[uuid.UUID] = Field(..., min_length=1)
    question: str
    session_id: uuid.UUID | None = None


class Citation(BaseModel):
    """Grounding citation metadata."""

    chunk_id: str
    page: int | None
    snippet: str


class QueryResponse(BaseModel):
    """Query response payload."""

    answer: str
    citations: list[Citation]

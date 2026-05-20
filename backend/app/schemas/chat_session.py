import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class ChatSessionCreate(BaseModel):
    """Create a chat session scoped to documents."""

    document_ids: list[uuid.UUID] = Field(..., min_length=1)
    title: str | None = Field(None, max_length=255)


class ChatSessionListItem(BaseModel):
    """Session row for list UI."""

    id: uuid.UUID
    title: str | None
    created_at: datetime
    updated_at: datetime
    document_ids: list[uuid.UUID] = Field(default_factory=list)


class ChatMessageItem(BaseModel):
    """Persisted message with optional citations for assistant turns."""

    id: uuid.UUID
    role: str
    content: str
    created_at: datetime
    citations: list[dict] | None = None


class ChatMessagesResponse(BaseModel):
    """Ordered messages for a session."""

    session_id: uuid.UUID
    messages: list[ChatMessageItem]

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ChatSessionResponse(BaseModel):
    """Chat session payload."""

    id: uuid.UUID
    document_id: uuid.UUID
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class ChatMessageResponse(BaseModel):
    """Chat message payload."""

    id: uuid.UUID
    role: str
    content: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

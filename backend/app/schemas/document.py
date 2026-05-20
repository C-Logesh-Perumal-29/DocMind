import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

from app.models.document import DocumentStatus


class DocumentResponse(BaseModel):
    """Document metadata response."""

    id: uuid.UUID
    filename: str
    content_type: str
    status: DocumentStatus
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class UploadResponse(BaseModel):
    """Upload acknowledgment response."""

    doc_id: uuid.UUID
    status: DocumentStatus


class DocumentPreviewResponse(BaseModel):
    """Normalized preview payload for any supported document."""

    mode: Literal["pdf", "image", "text"]
    content_type: str
    text: str | None = None
    truncated: bool = False

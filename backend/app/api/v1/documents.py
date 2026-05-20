import asyncio
from datetime import datetime, timezone
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.ingestion.parser import parse_document
from app.core.pipeline import ingest_document
from app.core.retrieval.vector_store import ChromaVectorStore
from app.db import SessionLocal, get_db_session
from app.dependencies import get_current_user
from app.models.document import Document, DocumentStatus
from app.models.user import User
from app.schemas.document import DocumentPreviewResponse, DocumentResponse, UploadResponse
from app.utils.file_handler import normalize_filename, save_upload_file

router = APIRouter(prefix="/documents", tags=["documents"])
store = ChromaVectorStore()


def _normalize_utc(dt: datetime) -> datetime:
    """Return timezone-aware UTC datetime for stable API serialization."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _to_document_response(doc: Document) -> DocumentResponse:
    """Convert ORM row to API response with normalized UTC timestamp."""
    return DocumentResponse(
        id=doc.id,
        filename=doc.filename,
        content_type=doc.content_type,
        status=doc.status,
        created_at=_normalize_utc(doc.created_at),
    )


def _preview_mode_from_type(content_type: str) -> str:
    """Map normalized content type to frontend preview mode."""
    ct = content_type.lower().split(";")[0].strip()
    if ct == "application/pdf":
        return "pdf"
    if ct.startswith("image/"):
        return "image"
    return "text"


@router.post("/upload", response_model=UploadResponse)
async def upload_document(
    file: UploadFile = File(...), user: User = Depends(get_current_user), session: AsyncSession = Depends(get_db_session)
) -> UploadResponse:
    """Upload a document and start ingestion asynchronously."""
    safe_name = normalize_filename(file.filename or "unknown")
    doc = Document(user_id=user.id, filename=safe_name, content_type="application/octet-stream")
    session.add(doc)
    await session.commit()
    await session.refresh(doc)
    file_path, content_type = await save_upload_file(doc.id, file)
    doc.content_type = content_type
    await session.commit()
    asyncio.create_task(_run_ingestion(doc.id, file_path, content_type))
    return UploadResponse(doc_id=doc.id, status=DocumentStatus.queued)


async def _run_ingestion(doc_id: UUID, file_path: Path, content_type: str) -> None:
    """Background ingestion task that updates processing status."""
    async with SessionLocal() as session:
        try:
            doc = await session.get(Document, doc_id)
            if not doc:
                return
            doc.status = DocumentStatus.processing
            await session.commit()
            await ingest_document(document_id=doc_id, file_path=file_path, content_type=content_type, store=store)
            doc = await session.get(Document, doc_id)
            if doc:
                doc.status = DocumentStatus.ready
                await session.commit()
        except Exception:
            doc = await session.get(Document, doc_id)
            if doc:
                doc.status = DocumentStatus.failed
                await session.commit()


@router.get("", response_model=list[DocumentResponse])
async def list_documents(user: User = Depends(get_current_user), session: AsyncSession = Depends(get_db_session)) -> list[DocumentResponse]:
    """List documents uploaded by current user."""
    result = await session.execute(select(Document).where(Document.user_id == user.id).order_by(Document.created_at.desc()))
    docs = result.scalars().all()
    return [_to_document_response(doc) for doc in docs]


@router.get("/{document_id}/file")
async def get_document_file(
    document_id: UUID,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> FileResponse:
    """Stream raw file for preview (e.g. PDF in iframe via blob URL on the client)."""
    doc = await session.get(Document, document_id)
    if doc is None or doc.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    settings = get_settings()
    path = Path(settings.upload_dir) / f"{document_id}_{doc.filename}"
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found on disk")
    return FileResponse(
        path=path,
        media_type=doc.content_type or "application/octet-stream",
        filename=doc.filename,
    )


@router.get("/{document_id}/preview", response_model=DocumentPreviewResponse)
async def get_document_preview(
    document_id: UUID,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> DocumentPreviewResponse:
    """Return preview metadata/content so all supported types can be shown in-app."""
    doc = await session.get(Document, document_id)
    if doc is None or doc.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    settings = get_settings()
    path = Path(settings.upload_dir) / f"{document_id}_{doc.filename}"
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found on disk")

    content_type = doc.content_type or "application/octet-stream"
    mode = _preview_mode_from_type(content_type)
    if mode in {"pdf", "image"}:
        return DocumentPreviewResponse(mode=mode, content_type=content_type)

    text, _segments = await parse_document(path, content_type)
    max_chars = 20000
    trimmed = text[:max_chars]
    return DocumentPreviewResponse(
        mode="text",
        content_type=content_type,
        text=trimmed,
        truncated=len(text) > max_chars,
    )


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: UUID, user: User = Depends(get_current_user), session: AsyncSession = Depends(get_db_session)
) -> DocumentResponse:
    """Get one document details by id."""
    doc = await session.get(Document, document_id)
    if doc is None or doc.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return _to_document_response(doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: UUID,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> None:
    """Delete document metadata, vectors, and stored file."""
    doc = await session.get(Document, document_id)
    if doc is None or doc.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    settings = get_settings()
    path = Path(settings.upload_dir) / f"{document_id}_{doc.filename}"
    store.delete_document(str(document_id))
    if path.is_file():
        path.unlink()
    await session.delete(doc)
    await session.commit()

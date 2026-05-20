import mimetypes
from pathlib import Path
from uuid import UUID

from fastapi import HTTPException, UploadFile, status

from app.config import get_settings

mimetypes.add_type("image/webp", ".webp")

ALLOWED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/csv",
    "application/csv",
    "text/markdown",
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/tiff",
    "image/bmp",
    "image/webp",
}


def normalize_filename(name: str) -> str:
    """Fix common extension typos (PNF→PNG, BIF→BMP)."""
    lower = name.lower()
    if lower.endswith(".pnf"):
        return name[:-4] + ".png"
    if lower.endswith(".bif"):
        return name[:-4] + ".bmp"
    return name


def resolve_content_type(content_type: str | None, filename: str) -> str:
    """Prefer declared type; fall back to extension-based guess for octet-stream."""
    raw = (content_type or "").split(";")[0].strip().lower()
    if raw and raw != "application/octet-stream":
        return raw
    guessed, _ = mimetypes.guess_type(filename)
    return guessed or raw or "application/octet-stream"


def _coerce_allowed_type(resolved: str, filename: str) -> str:
    """Ensure we map uploads to a supported MIME type."""
    if resolved in ALLOWED_TYPES:
        return resolved
    lower = filename.lower()
    if lower.endswith(".webp"):
        return "image/webp"
    guessed, _ = mimetypes.guess_type(filename)
    if guessed in ALLOWED_TYPES:
        return guessed
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")


async def save_upload_file(document_id: UUID, upload: UploadFile) -> tuple[Path, str]:
    """Validate and persist uploaded file on disk. Returns path and normalized content type."""
    settings = get_settings()
    filename = normalize_filename(upload.filename or "unknown")
    resolved = resolve_content_type(upload.content_type, filename)
    content_type = _coerce_allowed_type(resolved, filename)

    content = await upload.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="File too large")

    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_path = upload_dir / f"{document_id}_{filename}"
    file_path.write_bytes(content)
    return file_path, content_type

"""Parse uploads into plain text for chunking (PDF, Office, CSV, images via Ollama vision OCR)."""

from __future__ import annotations

import asyncio
import csv
import io
from pathlib import Path

import fitz
from docx import Document as DocxDocument


async def _parse_image_ollama_only(file_path: Path) -> tuple[str, list[dict[str, int | str | None]]]:
    """Extract text from images using IMAGE_OCR_MODEL only (no Tesseract fallback)."""
    from app.core.ingestion.image_ocr_ollama import transcribe_image_with_ollama

    text = await transcribe_image_with_ollama(file_path)
    return text, [{"page": None, "snippet": text[:400]}]


async def parse_document(file_path: Path, content_type: str) -> tuple[str, list[dict[str, int | str | None]]]:
    """Parse supported document into text and citation-aware segments."""
    ct = content_type.lower().split(";")[0].strip()

    if ct == "application/pdf":
        return await asyncio.to_thread(_parse_pdf, file_path)

    if ct == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        return await asyncio.to_thread(_parse_docx, file_path)

    if ct in {"text/csv", "application/csv"}:
        return await asyncio.to_thread(_parse_csv, file_path)

    if ct.startswith("image/"):
        return await _parse_image_ollama_only(file_path)

    # Plain text and unknown text/* — read as UTF-8
    if ct.startswith("text/") or ct == "application/json":
        text = await asyncio.to_thread(lambda: file_path.read_text(encoding="utf-8", errors="ignore"))
        return text, [{"page": None, "snippet": text[:400]}]

    # Fallback: try UTF-8 read
    text = await asyncio.to_thread(lambda: file_path.read_text(encoding="utf-8", errors="ignore"))
    return text, [{"page": None, "snippet": text[:400]}]


def _parse_pdf(file_path: Path) -> tuple[str, list[dict[str, int | str | None]]]:
    doc = fitz.open(file_path)
    try:
        pages: list[str] = []
        segments: list[dict[str, int | str | None]] = []
        for idx, page in enumerate(doc):
            content = page.get_text("text").strip()
            if content:
                pages.append(content)
                segments.append({"page": idx + 1, "snippet": content[:400]})
        return "\n\n".join(pages), segments
    finally:
        doc.close()


def _parse_docx(file_path: Path) -> tuple[str, list[dict[str, int | str | None]]]:
    doc = DocxDocument(str(file_path))
    text = "\n".join(par.text for par in doc.paragraphs if par.text.strip())
    return text, [{"page": None, "snippet": text[:400]}]


def _parse_csv(file_path: Path) -> tuple[str, list[dict[str, int | str | None]]]:
    raw = file_path.read_text(encoding="utf-8", errors="ignore")
    sample = raw[:8192]
    try:
        dialect = csv.Sniffer().sniff(sample)
    except csv.Error:
        dialect = csv.excel
    reader = csv.reader(io.StringIO(raw), dialect)
    rows = ["\t".join(row) for row in reader]
    text = "\n".join(rows)
    return text, [{"page": None, "snippet": text[:400]}]

"""Image text extraction via Ollama vision only (OpenAI-compatible /v1/chat/completions)."""

from __future__ import annotations

import asyncio
import base64
import io
import logging
from pathlib import Path

from PIL import Image
from openai import OpenAIError

from app.config import get_settings
from app.core.generation.llm_client import get_openai_async_client

logger = logging.getLogger(__name__)

_OCR_PROMPT = (
    "Transcribe all legible text in this image as plain text only. "
    "Preserve line breaks where obvious. If there is no readable text, reply exactly: (No text detected.)"
)


def _resize_longest_side(im: Image.Image, max_side: int) -> Image.Image:
    w, h = im.size
    if max(w, h) <= max_side:
        return im
    scale = max_side / float(max(w, h))
    new_w = max(1, int(w * scale))
    new_h = max(1, int(h * scale))
    resample = Image.Resampling.LANCZOS if hasattr(Image, "Resampling") else Image.LANCZOS
    return im.resize((new_w, new_h), resample)


def _prepare_image_data_url(file_path: Path, max_side: int) -> str:
    """Load image, resize, encode PNG, return data:image/png;base64,... URL."""
    with Image.open(file_path) as im:
        im = im.convert("RGB")
        im = _resize_longest_side(im, max_side)
        buf = io.BytesIO()
        im.save(buf, format="PNG", optimize=True)
        raw = buf.getvalue()
    b64 = base64.standard_b64encode(raw).decode("ascii")
    return f"data:image/png;base64,{b64}"


async def transcribe_image_with_ollama(file_path: Path) -> str:
    """Extract text using IMAGE_OCR_MODEL via the configured Ollama OpenAI-compatible API. Raises on failure."""
    settings = get_settings()
    try:
        data_url = await asyncio.to_thread(_prepare_image_data_url, file_path, settings.image_ocr_max_side_px)
    except Exception as exc:
        logger.exception("Image prepare for Ollama OCR failed for %s", file_path)
        raise RuntimeError(f"Could not read or encode image for OCR: {exc}") from exc

    try:
        client = get_openai_async_client()
        response = await client.chat.completions.create(
            model=settings.image_ocr_model,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": _OCR_PROMPT},
                        {"type": "image_url", "image_url": {"url": data_url}},
                    ],
                }
            ],
            stream=False,
        )
    except OpenAIError as exc:
        logger.exception("Ollama vision OCR API error for %s", file_path)
        raise RuntimeError(f"Ollama vision OCR failed: {exc}") from exc
    except Exception as exc:
        logger.exception("Ollama vision OCR failed for %s", file_path)
        raise RuntimeError(f"Ollama vision OCR failed: {exc}") from exc

    choice = response.choices[0].message
    content = choice.content if choice else None
    if not content or not str(content).strip():
        raise RuntimeError("Ollama vision OCR returned empty text")
    return str(content).strip()

"""Embedding via local Ollama HTTP API (no HuggingFace / sentence-transformers)."""

from __future__ import annotations

import httpx

from app.config import get_settings


def embed_texts(texts: list[str]) -> list[list[float]]:
    """Generate embeddings for texts using local Ollama ``/api/embed``."""
    if not texts:
        return []
    settings = get_settings()
    base = settings.ollama_embedding_base_url.rstrip("/")
    model = settings.ollama_embedding_model
    timeout = httpx.Timeout(120.0, connect=10.0)

    try:
        with httpx.Client(timeout=timeout) as client:
            r = client.post(f"{base}/api/embed", json={"model": model, "input": texts})
            r.raise_for_status()
            data = r.json()
    except httpx.ConnectError as exc:
        raise RuntimeError(
            f"Cannot reach local Ollama for embeddings at {base}. "
            "Start Ollama and ensure OLLAMA_EMBEDDING_BASE_URL / OLLAMA_EMBEDDING_MODEL are set."
        ) from exc
    except httpx.HTTPStatusError as exc:
        # Older Ollama: try legacy endpoint per string
        if exc.response is not None and exc.response.status_code == 404:
            return _embed_legacy_loop(base, model, texts, timeout)
        raise RuntimeError(
            f"Ollama embeddings request failed ({exc.response.status_code if exc.response else '?'}): "
            f"{exc.response.text[:500] if exc.response else exc}"
        ) from exc

    if "embeddings" in data and isinstance(data["embeddings"], list):
        return data["embeddings"]
    if "embedding" in data:
        return [data["embedding"]]
    raise RuntimeError(f"Unexpected Ollama /api/embed response keys: {list(data.keys())}")


def _embed_legacy_loop(base: str, model: str, texts: list[str], timeout: httpx.Timeout) -> list[list[float]]:
    """Fallback for servers without batch ``/api/embed``."""
    out: list[list[float]] = []
    with httpx.Client(timeout=timeout) as client:
        for text in texts:
            r = client.post(f"{base}/api/embeddings", json={"model": model, "input": text})
            if r.status_code == 404:
                r = client.post(f"{base}/api/embeddings", json={"model": model, "prompt": text})
            r.raise_for_status()
            data = r.json()
            if "embedding" not in data:
                raise RuntimeError(f"Unexpected legacy embed response: {list(data.keys())}")
            out.append(data["embedding"])
    return out

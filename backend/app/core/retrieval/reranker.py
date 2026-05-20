"""Vector-only ordering: use Chroma distance scores (no HuggingFace CrossEncoder)."""

from __future__ import annotations

from typing import Any


def rerank(question: str, chunks: list[dict[str, Any]], top_k: int = 5) -> list[dict[str, Any]]:
    """Keep the top ``top_k`` chunks by ascending distance (lower is better)."""
    _ = question
    if not chunks:
        return []
    sorted_chunks = sorted(chunks, key=lambda c: float(c.get("distance") or 0.0))
    return sorted_chunks[:top_k]

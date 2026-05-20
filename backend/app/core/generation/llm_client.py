from __future__ import annotations

import asyncio
import logging
from abc import ABC, abstractmethod
from collections.abc import AsyncGenerator

import httpx
from openai import APIConnectionError, APIStatusError, AsyncOpenAI, OpenAIError

from app.config import get_settings

logger = logging.getLogger(__name__)

_openai_async_client: AsyncOpenAI | None = None


def _normalize_openai_base_url(raw: str) -> str:
    """Ensure base URL ends with /v1 for OpenAI-compatible servers (Ollama)."""
    base = raw.rstrip("/")
    if base.endswith("/v1"):
        return base
    return f"{base}/v1"


def _effective_llm_api_key() -> str:
    """Ollama local OpenAI compatibility expects a non-empty key; use 'ollama' if unset."""
    key = get_settings().llm_api_key.strip()
    return key if key else "ollama"


def get_openai_async_client() -> AsyncOpenAI:
    """Lazy AsyncOpenAI client (OpenAI-compatible: Ollama /v1/chat/completions)."""
    global _openai_async_client
    if _openai_async_client is None:
        settings = get_settings()
        base_url = _normalize_openai_base_url(settings.llm_base_url)
        api_key = _effective_llm_api_key()
        try:
            _openai_async_client = AsyncOpenAI(
                api_key=api_key,
                base_url=base_url,
                # httpx: must pass a default timeout OR set connect, read, write, pool explicitly
                timeout=httpx.Timeout(connect=10.0, read=120.0, write=120.0, pool=10.0),
                max_retries=0,
            )
        except Exception as e:
            logger.error("Failed to initialize OpenAI client: %s", e)
            raise
    return _openai_async_client


class LLMHTTPError(Exception):
    """Upstream LLM HTTP failure (auth, rate limit, etc.)."""

    def __init__(self, status_code: int, detail: str) -> None:
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


class LLMClient(ABC):
    """Provider-agnostic LLM client contract."""

    @abstractmethod
    async def complete(self, prompt: str) -> str:
        """Return full model output."""

    @abstractmethod
    async def stream(self, prompt: str) -> AsyncGenerator[str, None]:
        """Stream model output chunks."""


class MockLLMClient(LLMClient):
    """Safe default when USE_MOCK_LLM is enabled."""

    async def complete(self, prompt: str) -> str:
        """Return mocked completion."""
        await asyncio.sleep(0.01)
        _ = prompt
        return (
            "Mock LLM: set USE_MOCK_LLM=false and configure BASE_URL / MODEL "
            "(e.g. BASE_URL=http://127.0.0.1:11434/v1, API_KEY=ollama for local Ollama)."
        )

    async def stream(self, prompt: str) -> AsyncGenerator[str, None]:
        """Stream mocked completion token chunks."""
        _ = prompt
        for token in ["Mock ", "LLM. ", "Set ", "BASE_URL ", "and ", "MODEL."]:
            await asyncio.sleep(0.01)
            yield token


def _llm_auth_error_hint() -> str:
    settings = get_settings()
    base = settings.llm_base_url.lower()
    if "127.0.0.1" in base or "localhost" in base:
        return (
            "LLM authentication failed (401) on local Ollama. "
            "Try API_KEY=ollama (default when unset), ensure Ollama is running, "
            "and BASE_URL ends with /v1 (e.g. http://127.0.0.1:11434/v1)."
        )
    if "ollama.com" in base:
        return (
            "LLM authentication failed (401). For Ollama Cloud set a real API_KEY from "
            "https://ollama.com/settings/keys. For local chat use BASE_URL=http://127.0.0.1:11434/v1 "
            "and pull your MODEL (e.g. ollama pull llama3.2)."
        )
    return (
        "LLM authentication failed (401). Check API_KEY / OPENAI_API_KEY for this host, "
        "or use local Ollama with BASE_URL=http://127.0.0.1:11434/v1 and API_KEY=ollama."
    )


def _map_openai_error(exc: OpenAIError) -> LLMHTTPError:
    if isinstance(exc, APIStatusError):
        code = exc.status_code or 0
        body = ""
        if exc.response is not None:
            try:
                body = exc.response.text[:800]
            except Exception:
                body = str(exc.body)[:800] if getattr(exc, "body", None) else ""
        if code == 401:
            return LLMHTTPError(401, _llm_auth_error_hint())
        if code == 404:
            return LLMHTTPError(
                code,
                f"LLM model or endpoint not found. Pull the model (e.g. `ollama pull {get_settings().llm_model}`) "
                f"or fix BASE_URL / MODEL. Response: {body}",
            )
        return LLMHTTPError(code, f"LLM request failed ({code}): {body or exc!s}")
    if isinstance(exc, APIConnectionError):
        return LLMHTTPError(
            0,
            f"Cannot reach LLM at {_normalize_openai_base_url(get_settings().llm_base_url)}: {exc!s}. "
            "Start Ollama locally or fix BASE_URL.",
        )
    return LLMHTTPError(0, f"LLM error: {exc!s}")


class OpenAICompatibleChatClient(LLMClient):
    """Chat via OpenAI-compatible HTTP API (Ollama: /v1/chat/completions) using the OpenAI Python SDK."""

    async def complete(self, prompt: str) -> str:
        settings = get_settings()
        client = get_openai_async_client()
        try:
            response = await client.chat.completions.create(
                model=settings.llm_model,
                messages=[{"role": "user", "content": prompt}],
                stream=False,
            )
        except OpenAIError as exc:
            raise _map_openai_error(exc) from exc
        choice = response.choices[0].message
        content = choice.content if choice else None
        if not content:
            raise LLMHTTPError(0, f"Empty LLM response: {response!r}")
        return str(content)

    async def stream(self, prompt: str) -> AsyncGenerator[str, None]:
        settings = get_settings()
        client = get_openai_async_client()
        try:
            stream = await client.chat.completions.create(
                model=settings.llm_model,
                messages=[{"role": "user", "content": prompt}],
                stream=True,
            )
        except OpenAIError as exc:
            raise _map_openai_error(exc) from exc
        async for chunk in stream:
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta
            if delta and delta.content:
                yield str(delta.content)


def get_llm_client() -> LLMClient:
    """Return mock LLM when configured; otherwise OpenAI-compatible client (Ollama local/Cloud)."""
    settings = get_settings()
    if settings.use_mock_llm:
        return MockLLMClient()
    return OpenAICompatibleChatClient()

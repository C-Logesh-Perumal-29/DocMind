import re
from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolve backend/.env regardless of current working directory (Alembic, etc.)
_BACKEND_ROOT = Path(__file__).resolve().parent.parent
_ENV_FILE = _BACKEND_ROOT / ".env"


def chroma_collection_name_for_embedding_model(embedding_model: str) -> str:
    """Stable Chroma collection name so each embedding model gets its own dimension schema."""
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", embedding_model).strip("_") or "default"
    # Chroma names are safest when reasonably short
    name = f"docmind_embed_{slug}"
    return name[:512]


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "DocMind API"
    env: str = "development"
    api_v1_prefix: str = "/api/v1"
    debug: bool = True
    database_url: str
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60
    chroma_persist_directory: str = "./chroma_data"
    upload_dir: str = "./uploads"
    max_upload_mb: int = 25
    rate_limit_default: str = "100/minute"

    # LLM chat — OpenAI-style: base URL + optional API key + model (Ollama native /api/chat)
    # Defaults favor local Ollama (no key). For Ollama Cloud set LLM_BASE_URL=https://ollama.com and LLM_API_KEY.
    llm_base_url: str = Field(
        default="http://127.0.0.1:11434",
        validation_alias=AliasChoices("LLM_BASE_URL", "OPENAI_BASE_URL", "OLLAMA_CLOUD_BASE_URL"),
    )
    llm_api_key: str = Field(
        default="",
        validation_alias=AliasChoices("LLM_API_KEY", "OPENAI_API_KEY", "OLLAMA_API_KEY"),
    )
    llm_model: str = Field(
        default="llama3.2",
        validation_alias=AliasChoices("LLM_MODEL", "OPENAI_MODEL", "OLLAMA_CHAT_MODEL"),
    )

    # Image ingestion — vision OCR only, via same OpenAI-compatible host as chat (LLM_BASE_URL /v1)
    image_ocr_model: str = Field(
        default="llava",
        validation_alias=AliasChoices("IMAGE_OCR_MODEL", "OLLAMA_IMAGE_OCR_MODEL"),
    )
    image_ocr_max_side_px: int = Field(default=2048, validation_alias=AliasChoices("IMAGE_OCR_MAX_SIDE_PX"))

    # Local Ollama — embeddings only (no API key required for typical local install)
    ollama_embedding_base_url: str = "http://127.0.0.1:11434"
    ollama_embedding_model: str = "nomic-embed-text"

    # When True, LLM uses MockLLMClient (tests / offline dev without cloud chat).
    use_mock_llm: bool = False

    model_config = SettingsConfigDict(env_file=str(_ENV_FILE), extra="ignore")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()

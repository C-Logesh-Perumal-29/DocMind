from fastapi import FastAPI
from fastapi import Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from loguru import logger
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api.v1 import auth, chat, chat_sessions, documents, query, users
from app.config import get_settings
from app.db import ensure_chat_messages_citations_json_column, ensure_chat_sessions_title_column

settings = get_settings()
limiter = Limiter(key_func=get_remote_address, default_limits=[settings.rate_limit_default])

app = FastAPI(title=settings.app_name, debug=settings.debug)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=settings.api_v1_prefix)
app.include_router(documents.router, prefix=settings.api_v1_prefix)
app.include_router(query.router, prefix=settings.api_v1_prefix)
app.include_router(chat.router, prefix=settings.api_v1_prefix)
app.include_router(chat_sessions.router, prefix=settings.api_v1_prefix)
app.include_router(users.router, prefix=settings.api_v1_prefix)


@app.get("/health")
async def health() -> dict[str, str]:
    """Readiness probe endpoint."""
    return {"status": "ok"}


@app.on_event("startup")
async def startup_schema_guard() -> None:
    """Self-heal minimal schema drift needed by chat sessions routes."""
    title_result = await ensure_chat_sessions_title_column()
    logger.bind(**title_result).info("startup_schema_guard_chat_sessions_title_completed")
    citations_result = await ensure_chat_messages_citations_json_column()
    logger.bind(**citations_result).info("startup_schema_guard_chat_messages_citations_completed")


@app.middleware("http")
async def request_logger(request: Request, call_next):
    """Log inbound requests with basic timing and status."""
    response = await call_next(request)
    logger.bind(path=request.url.path, method=request.method, status=response.status_code).info("request_completed")
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return safe internal error response."""
    logger.bind(path=request.url.path).exception("unhandled_exception")
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})

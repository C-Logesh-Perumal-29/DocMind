from typing import AsyncGenerator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import get_settings

settings = get_settings()
engine = create_async_engine(settings.database_url, future=True, pool_pre_ping=True)
SessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """Yield async SQLAlchemy session for request scope."""
    async with SessionLocal() as session:
        yield session


async def ensure_chat_sessions_title_column() -> dict[str, object]:
    """Ensure `chat_sessions.title` exists for MySQL deployments."""
    if engine.dialect.name != "mysql":
        return {"dialect": engine.dialect.name, "checked": False, "added": False}

    async with engine.begin() as conn:
        db_name = (await conn.execute(text("SELECT DATABASE()"))).scalar_one_or_none()
        title_count = (
            await conn.execute(
                text(
                    """
                    SELECT COUNT(*)
                    FROM information_schema.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'chat_sessions'
                      AND COLUMN_NAME = 'title'
                    """
                )
            )
        ).scalar_one()
        if int(title_count) == 0:
            await conn.execute(text("ALTER TABLE chat_sessions ADD COLUMN title VARCHAR(255) NULL"))
            return {
                "dialect": engine.dialect.name,
                "database": db_name,
                "checked": True,
                "added": True,
            }
        return {
            "dialect": engine.dialect.name,
            "database": db_name,
            "checked": True,
            "added": False,
        }


async def ensure_chat_messages_citations_json_column() -> dict[str, object]:
    """Ensure `chat_messages.citations_json` exists for MySQL deployments."""
    if engine.dialect.name != "mysql":
        return {"dialect": engine.dialect.name, "checked": False, "added": False}

    async with engine.begin() as conn:
        db_name = (await conn.execute(text("SELECT DATABASE()"))).scalar_one_or_none()
        column_count = (
            await conn.execute(
                text(
                    """
                    SELECT COUNT(*)
                    FROM information_schema.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'chat_messages'
                      AND COLUMN_NAME = 'citations_json'
                    """
                )
            )
        ).scalar_one()
        if int(column_count) == 0:
            # Keep type broad and compatible with ORM's optional JSON payloads.
            await conn.execute(text("ALTER TABLE chat_messages ADD COLUMN citations_json JSON NULL"))
            return {
                "dialect": engine.dialect.name,
                "database": db_name,
                "checked": True,
                "added": True,
            }
        return {
            "dialect": engine.dialect.name,
            "database": db_name,
            "checked": True,
            "added": False,
        }

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app.config import get_settings
from app.models.base import Base
from app.models.chat import ChatMessage, ChatSession, ChatSessionDocument
from app.models.document import Document
from app.models.user import User

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def _sync_database_url() -> str:
    """Build sync SQLAlchemy URL for Alembic (pymysql) from DATABASE_URL."""
    # Avoid stale settings if .env was edited after first import
    get_settings.cache_clear()
    try:
        url = get_settings().database_url
    except Exception as exc:
        raise RuntimeError(
            "Could not load DATABASE_URL. Create backend/.env with "
            "DATABASE_URL=mysql+asyncmy://USER:PASSWORD@127.0.0.1:3306/docmind "
            "(use your real MySQL user and password)."
        ) from exc
    if url.startswith("mysql+asyncmy://"):
        return url.replace("mysql+asyncmy://", "mysql+pymysql://", 1)
    if url.startswith("mysql+aiomysql://"):
        return url.replace("mysql+aiomysql://", "mysql+pymysql://", 1)
    if url.startswith("mysql+pymysql://"):
        return url
    preview = url if len(url) <= 60 else f"{url[:57]}..."
    raise ValueError(
        "DATABASE_URL must start with mysql+asyncmy:// (app) or mysql+pymysql://; "
        f"got: {preview}"
    )


def run_migrations_offline() -> None:
    """Run migrations in offline mode."""
    url = _sync_database_url()
    context.configure(url=url, target_metadata=target_metadata, literal_binds=True, dialect_opts={"paramstyle": "named"})
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in online mode."""
    sync_url = _sync_database_url()
    configuration = config.get_section(config.config_ini_section) or {}
    configuration["sqlalchemy.url"] = sync_url
    connectable = engine_from_config(configuration, prefix="sqlalchemy.", poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

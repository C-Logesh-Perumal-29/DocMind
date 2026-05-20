import uuid
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db import get_db_session
from app.models.document import Document
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)], session: Annotated[AsyncSession, Depends(get_db_session)]
) -> User:
    """Resolve authenticated user from bearer token."""
    settings = get_settings()
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id_raw = payload.get("sub")
        token_version_raw = payload.get("tv", 0)
    except JWTError as exc:
        raise credentials_error from exc
    if not user_id_raw:
        raise credentials_error
    try:
        user_id = uuid.UUID(str(user_id_raw))
    except (ValueError, TypeError) as exc:
        raise credentials_error from exc
    result = await session.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise credentials_error
    try:
        token_version = int(token_version_raw)
    except (TypeError, ValueError) as exc:
        raise credentials_error from exc
    if token_version != user.token_version:
        raise credentials_error
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user")
    return user


async def ensure_user_owns_documents(
    user: User, document_ids: list[uuid.UUID], session: AsyncSession
) -> None:
    """Raise 404 if any document is missing or not owned by the user."""
    for doc_id in document_ids:
        doc = await session.get(Document, doc_id)
        if doc is None or doc.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import case, delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db import get_db_session
from app.dependencies import ensure_user_owns_documents, get_current_user
from app.models.chat import ChatMessage, ChatSession, ChatSessionDocument
from app.models.user import User
from app.schemas.chat_session import ChatMessageItem, ChatMessagesResponse, ChatSessionCreate, ChatSessionListItem

router = APIRouter(prefix="/chat/sessions", tags=["chat"])


def _normalize_utc(dt: datetime) -> datetime:
    """Return timezone-aware UTC datetime for stable API serialization."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


async def _get_owned_session(
    session_id: uuid.UUID, user: User, db: AsyncSession
) -> ChatSession:
    cs = await db.get(ChatSession, session_id)
    if cs is None or cs.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    return cs


@router.post("", response_model=ChatSessionListItem, status_code=status.HTTP_201_CREATED)
async def create_chat_session(
    payload: ChatSessionCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
) -> ChatSessionListItem:
    await ensure_user_owns_documents(user, payload.document_ids, db)
    cs = ChatSession(user_id=user.id, title=payload.title)
    db.add(cs)
    await db.flush()
    for doc_id in payload.document_ids:
        db.add(ChatSessionDocument(session_id=cs.id, document_id=doc_id))
    await db.commit()
    await db.refresh(cs)
    return ChatSessionListItem(
        id=cs.id,
        title=cs.title,
        created_at=_normalize_utc(cs.created_at),
        updated_at=_normalize_utc(cs.updated_at),
        document_ids=list(payload.document_ids),
    )


@router.get("", response_model=list[ChatSessionListItem])
async def list_chat_sessions(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
) -> list[ChatSessionListItem]:
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == user.id)
        .order_by(ChatSession.updated_at.desc())
        .options(selectinload(ChatSession.document_links))
    )
    rows = list(result.scalars().all())
    return [
        ChatSessionListItem(
            id=r.id,
            title=r.title,
            created_at=_normalize_utc(r.created_at),
            updated_at=_normalize_utc(r.updated_at),
            document_ids=[l.document_id for l in r.document_links],
        )
        for r in rows
    ]


@router.get("/{session_id}/messages", response_model=ChatMessagesResponse)
async def get_session_messages(
    session_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
) -> ChatMessagesResponse:
    cs = await _get_owned_session(session_id, user, db)
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == cs.id)
        .order_by(
            ChatMessage.created_at.asc(),
            case((ChatMessage.role == "user", 0), (ChatMessage.role == "assistant", 1), else_=2),
            ChatMessage.id.asc(),
        )
    )
    rows = list(result.scalars().all())
    items = [
        ChatMessageItem(
            id=m.id,
            role=m.role,
            content=m.content,
            created_at=_normalize_utc(m.created_at),
            citations=m.citations_json,
        )
        for m in rows
    ]
    return ChatMessagesResponse(session_id=cs.id, messages=items)


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_chat_session(
    session_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
) -> None:
    cs = await _get_owned_session(session_id, user, db)
    await db.execute(delete(ChatMessage).where(ChatMessage.session_id == cs.id))
    await db.execute(delete(ChatSessionDocument).where(ChatSessionDocument.session_id == cs.id))
    await db.execute(delete(ChatSession).where(ChatSession.id == cs.id))
    await db.commit()

"""Multi-document chat sessions and message citations.

Revision ID: 0002_chat_session_documents
Revises: 0001_initial
"""

from alembic import op
import sqlalchemy as sa


revision = "0002_chat_session_documents"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def _column_names(conn, table: str) -> set[str]:
    insp = sa.inspect(conn)
    if not insp.has_table(table):
        return set()
    return {c["name"] for c in insp.get_columns(table)}


def _index_names_on_table(conn, table: str) -> set[str]:
    insp = sa.inspect(conn)
    if not insp.has_table(table):
        return set()
    return {idx["name"] for idx in insp.get_indexes(table)}


def upgrade() -> None:
    conn = op.get_bind()
    insp = sa.inspect(conn)

    if not insp.has_table("chat_session_documents"):
        op.create_table(
            "chat_session_documents",
            sa.Column("session_id", sa.Uuid(), nullable=False),
            sa.Column("document_id", sa.Uuid(), nullable=False),
            sa.ForeignKeyConstraint(["document_id"], ["documents.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["session_id"], ["chat_sessions.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("session_id", "document_id"),
        )
        op.create_index("ix_chat_session_documents_document_id", "chat_session_documents", ["document_id"], unique=False)
    elif "ix_chat_session_documents_document_id" not in _index_names_on_table(conn, "chat_session_documents"):
        op.create_index("ix_chat_session_documents_document_id", "chat_session_documents", ["document_id"], unique=False)

    chat_cols = _column_names(conn, "chat_sessions")
    if "document_id" in chat_cols:
        conn.execute(
            sa.text(
                """
                INSERT IGNORE INTO chat_session_documents (session_id, document_id)
                SELECT id, document_id FROM chat_sessions WHERE document_id IS NOT NULL
                """
            )
        )

        # MySQL requires removing the FK before dropping the supporting index.
        # On some setups SQLAlchemy's inspector misses constrained columns, so
        # we resolve FK names directly from INFORMATION_SCHEMA.
        fk_names = conn.execute(
            sa.text(
                """
                SELECT DISTINCT k.CONSTRAINT_NAME
                FROM information_schema.KEY_COLUMN_USAGE k
                WHERE k.TABLE_SCHEMA = DATABASE()
                  AND k.TABLE_NAME = 'chat_sessions'
                  AND k.COLUMN_NAME = 'document_id'
                  AND k.REFERENCED_TABLE_NAME = 'documents'
                """
            )
        ).scalars().all()
        for fk_name in fk_names:
            conn.execute(sa.text(f"ALTER TABLE chat_sessions DROP FOREIGN KEY `{fk_name}`"))
        if "ix_chat_sessions_document_id" in _index_names_on_table(conn, "chat_sessions"):
            op.drop_index("ix_chat_sessions_document_id", table_name="chat_sessions")
        op.drop_column("chat_sessions", "document_id")

    chat_cols_after = _column_names(conn, "chat_sessions")
    if "title" not in chat_cols_after:
        op.add_column("chat_sessions", sa.Column("title", sa.String(length=255), nullable=True))

    msg_cols = _column_names(conn, "chat_messages")
    if "citations_json" not in msg_cols:
        op.add_column("chat_messages", sa.Column("citations_json", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("chat_messages", "citations_json")
    op.drop_column("chat_sessions", "title")

    op.add_column("chat_sessions", sa.Column("document_id", sa.Uuid(), nullable=True))
    op.create_foreign_key("chat_sessions_ibfk_2", "chat_sessions", "documents", ["document_id"], ["id"])
    op.create_index("ix_chat_sessions_document_id", "chat_sessions", ["document_id"], unique=False)

    conn = op.get_bind()
    conn.execute(
        sa.text(
            """
            UPDATE chat_sessions cs
            INNER JOIN chat_session_documents csd ON cs.id = csd.session_id
            SET cs.document_id = csd.document_id
            WHERE cs.document_id IS NULL
            """
        )
    )
    conn.execute(
        sa.text(
            """
            DELETE csd FROM chat_session_documents csd
            INNER JOIN (
              SELECT session_id, MIN(document_id) AS keep_id
              FROM chat_session_documents
              GROUP BY session_id
              HAVING COUNT(*) > 1
            ) x ON csd.session_id = x.session_id AND csd.document_id != x.keep_id
            """
        )
    )

    op.drop_index("ix_chat_session_documents_document_id", table_name="chat_session_documents")
    op.drop_table("chat_session_documents")

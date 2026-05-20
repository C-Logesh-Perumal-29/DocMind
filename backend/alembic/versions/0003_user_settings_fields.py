"""User settings fields for production-ready account management.

Revision ID: 0003_user_settings_fields
Revises: 0002_chat_session_documents
"""

from alembic import op
import sqlalchemy as sa


revision = "0003_user_settings_fields"
down_revision = "0002_chat_session_documents"
branch_labels = None
depends_on = None


def _column_names(conn, table: str) -> set[str]:
    insp = sa.inspect(conn)
    if not insp.has_table(table):
        return set()
    return {c["name"] for c in insp.get_columns(table)}


def upgrade() -> None:
    conn = op.get_bind()
    user_cols = _column_names(conn, "users")
    if "token_version" not in user_cols:
        op.add_column("users", sa.Column("token_version", sa.Integer(), nullable=False, server_default="0"))
        op.alter_column("users", "token_version", server_default=None)


def downgrade() -> None:
    conn = op.get_bind()
    user_cols = _column_names(conn, "users")
    if "token_version" in user_cols:
        op.drop_column("users", "token_version")

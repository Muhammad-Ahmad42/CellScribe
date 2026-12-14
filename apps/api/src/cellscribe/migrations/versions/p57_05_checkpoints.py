from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p57_05"
down_revision = "p58_08"
branch_labels = None
depends_on = None

WORKSPACE = "workspace_id uuid NOT NULL DEFAULT core.current_workspace()"
TABLES = [
    f"""CREATE TABLE agent.checkpoints (
    thread_id TEXT NOT NULL, checkpoint_ns TEXT NOT NULL DEFAULT '', checkpoint_id TEXT NOT NULL,
    parent_checkpoint_id TEXT, type TEXT, checkpoint JSONB NOT NULL, metadata JSONB NOT NULL DEFAULT '{{}}',
    {WORKSPACE}, created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id))""",
    f"""CREATE TABLE agent.checkpoint_blobs (
    thread_id TEXT NOT NULL, checkpoint_ns TEXT NOT NULL DEFAULT '', channel TEXT NOT NULL,
    version TEXT NOT NULL, type TEXT NOT NULL, blob BYTEA, {WORKSPACE},
    PRIMARY KEY (thread_id, checkpoint_ns, channel, version))""",
    f"""CREATE TABLE agent.checkpoint_writes (
    thread_id TEXT NOT NULL, checkpoint_ns TEXT NOT NULL DEFAULT '', checkpoint_id TEXT NOT NULL,
    task_id TEXT NOT NULL, task_path TEXT NOT NULL DEFAULT '', idx INTEGER NOT NULL, channel TEXT NOT NULL,
    type TEXT, blob BYTEA NOT NULL, {WORKSPACE},
    PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id, task_id, idx))""",
]
NAMES = ("checkpoints", "checkpoint_blobs", "checkpoint_writes")


def upgrade() -> None:
    for statement in TABLES:
        op.execute(statement)
    for name in NAMES:
        op.execute(f"CREATE INDEX {name}_thread ON agent.{name} (thread_id)")
        for statement in secure_tenant_table(f"agent.{name}", support_read=False):
            op.execute(statement)


def downgrade() -> None:
    for name in reversed(NAMES):
        op.execute(f"DROP TABLE agent.{name}")


# Batch 5.7: the LangGraph saver's three tables in the agent schema, each row stamped with its workspace.

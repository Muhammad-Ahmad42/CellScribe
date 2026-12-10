from alembic import op

revision = "p3_22"
down_revision = "p3_21"
branch_labels = None
depends_on = None

CELL_COLUMNS = "workspace_id, site_id, name, rat, band, sector, pci, azimuth_deg, first_seen, last_seen"
REJECT_COLUMNS = "workspace_id, load_id, row_number, column_name, reason_code, detail, created_at"
OUTBOX_COLUMNS = "workspace_id, user_id, created_at, xact_id, type, resource_type, resource_id, version"

UPGRADE = [
    "REVOKE INSERT, UPDATE ON net.cell FROM cs_app",
    "GRANT INSERT (" + CELL_COLUMNS + "), UPDATE (" + CELL_COLUMNS + ") ON net.cell TO cs_app",
    "REVOKE INSERT ON intake.reject FROM cs_app",
    "GRANT INSERT (" + REJECT_COLUMNS + ") ON intake.reject TO cs_app",
    "REVOKE INSERT ON core.event_outbox FROM cs_app",
    "GRANT INSERT (" + OUTBOX_COLUMNS + ") ON core.event_outbox TO cs_app",
]
DOWNGRADE = [
    "REVOKE INSERT ON core.event_outbox FROM cs_app",
    "GRANT INSERT ON core.event_outbox TO cs_app",
    "REVOKE INSERT ON intake.reject FROM cs_app",
    "GRANT INSERT ON intake.reject TO cs_app",
    "REVOKE INSERT, UPDATE ON net.cell FROM cs_app",
    "GRANT INSERT, UPDATE ON net.cell TO cs_app",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Global identity keys are never written by cs_app, so OVERRIDING SYSTEM VALUE cannot probe other workspaces.

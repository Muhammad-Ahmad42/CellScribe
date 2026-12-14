from alembic import op

revision = "p59_10"
down_revision = "p59_09"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER TABLE workflow.issue_state DROP CONSTRAINT issue_state_state",
    "ALTER TABLE workflow.issue_state ADD CONSTRAINT issue_state_state "
    "CHECK (state IN ('new', 'assigned', 'watching', 'dismissed'))",
    "ALTER TABLE workflow.issue_state ADD CONSTRAINT issue_state_reason "
    "CHECK (dismissal_reason IS NULL OR dismissal_reason IN ('known_outage', 'planned_work', 'data_error'))",
    "ALTER TABLE workflow.change DROP CONSTRAINT change_status",
    "DROP INDEX workflow.change_applied",
    "ALTER TABLE workflow.change DROP CONSTRAINT change_before",
    "ALTER TABLE workflow.change DROP CONSTRAINT change_after",
    "ALTER TABLE workflow.change DROP COLUMN applied_at, DROP COLUMN window_before, DROP COLUMN window_after",
    "ALTER TABLE workflow.change ALTER COLUMN kind SET DEFAULT 'other'",
    "ALTER TABLE workflow.change ALTER COLUMN status SET DEFAULT 'planned'",
    "ALTER TABLE workflow.change ADD COLUMN planned_at timestamptz, ADD COLUMN done_at timestamptz, "
    "ADD COLUMN window_days smallint NOT NULL DEFAULT 3 "
    "CONSTRAINT change_window CHECK (window_days BETWEEN 1 AND 30), "
    "ADD COLUMN ticket_ref text CONSTRAINT change_ticket CHECK (length(ticket_ref) BETWEEN 1 AND 60), "
    "ADD COLUMN target_kpi text CONSTRAINT change_target CHECK (target_kpi ~ '^[a-z0-9]+(_[a-z0-9]+)*$'), "
    "ADD COLUMN origin text NOT NULL DEFAULT 'workspace' "
    "CONSTRAINT change_origin CHECK (origin IN ('workspace', 'email')), "
    "ADD COLUMN email_id uuid",
    "ALTER TABLE workflow.change ADD CONSTRAINT change_status "
    "CHECK (status IN ('planned', 'done', 'cancelled'))",
    "ALTER TABLE workflow.change ADD CONSTRAINT change_times CHECK (status <> 'done' OR done_at IS NOT NULL)",
    "ALTER TABLE workflow.change ADD CONSTRAINT change_summary_size CHECK (length(title) <= 200)",
    "CREATE INDEX change_registered ON workflow.change (workspace_id, created_at DESC)",
    "ALTER TABLE workflow.verification DROP CONSTRAINT verification_verdict",
    "ALTER TABLE workflow.verification ADD CONSTRAINT verification_verdict "
    "CHECK (verdict IN ('pass', 'fail', 'not_enough_data'))",
    "ALTER TABLE workflow.verification ADD COLUMN version integer NOT NULL DEFAULT 1, "
    "ADD COLUMN latest boolean NOT NULL DEFAULT true, "
    "ADD COLUMN accepted_by uuid REFERENCES core.app_user (id), ADD COLUMN accepted_at timestamptz",
    "ALTER TABLE workflow.verification ADD CONSTRAINT verification_accepted "
    "CHECK ((accepted_by IS NULL) = (accepted_at IS NULL))",
    "CREATE UNIQUE INDEX verification_one_latest ON workflow.verification "
    "(workspace_id, change_id) WHERE latest",
]
DOWNGRADE = [
    "DROP INDEX workflow.verification_one_latest",
    "ALTER TABLE workflow.verification DROP CONSTRAINT verification_accepted",
    "ALTER TABLE workflow.verification DROP COLUMN accepted_at, DROP COLUMN accepted_by, "
    "DROP COLUMN latest, DROP COLUMN version",
    "ALTER TABLE workflow.verification DROP CONSTRAINT verification_verdict",
    "UPDATE workflow.verification SET verdict = CASE verdict WHEN 'pass' THEN 'improved' "
    "WHEN 'fail' THEN 'worse' ELSE 'inconclusive' END",
    "ALTER TABLE workflow.verification ADD CONSTRAINT verification_verdict "
    "CHECK (verdict IN ('improved', 'no_change', 'worse', 'inconclusive'))",
    "DROP INDEX workflow.change_registered",
    "ALTER TABLE workflow.change DROP CONSTRAINT change_summary_size",
    "ALTER TABLE workflow.change DROP CONSTRAINT change_times",
    "ALTER TABLE workflow.change DROP CONSTRAINT change_status",
    "ALTER TABLE workflow.change ADD COLUMN applied_at timestamptz, "
    "ADD COLUMN window_before smallint NOT NULL DEFAULT 7 "
    "CONSTRAINT change_before CHECK (window_before BETWEEN 1 AND 60), "
    "ADD COLUMN window_after smallint NOT NULL DEFAULT 7 "
    "CONSTRAINT change_after CHECK (window_after BETWEEN 1 AND 60)",
    "UPDATE workflow.change SET applied_at = coalesce(done_at, planned_at, created_at), "
    "status = CASE status WHEN 'planned' THEN 'draft' WHEN 'done' THEN 'registered' ELSE 'rolled_back' END",
    "ALTER TABLE workflow.change ALTER COLUMN applied_at SET NOT NULL",
    "ALTER TABLE workflow.change DROP COLUMN planned_at, DROP COLUMN done_at, DROP COLUMN window_days, "
    "DROP COLUMN ticket_ref, DROP COLUMN target_kpi, DROP COLUMN origin, DROP COLUMN email_id",
    "ALTER TABLE workflow.change ALTER COLUMN status SET DEFAULT 'registered'",
    "ALTER TABLE workflow.change ALTER COLUMN kind DROP DEFAULT",
    "ALTER TABLE workflow.change ADD CONSTRAINT change_status "
    "CHECK (status IN ('draft', 'registered', 'verifying', 'verified', 'rolled_back'))",
    "CREATE INDEX change_applied ON workflow.change (workspace_id, applied_at DESC)",
    "ALTER TABLE workflow.issue_state DROP CONSTRAINT issue_state_reason",
    "ALTER TABLE workflow.issue_state DROP CONSTRAINT issue_state_state",
    "UPDATE workflow.issue_state SET state = CASE state WHEN 'assigned' THEN 'in_progress' "
    "WHEN 'watching' THEN 'acknowledged' ELSE state END",
    "ALTER TABLE workflow.issue_state ADD CONSTRAINT issue_state_state "
    "CHECK (state IN ('new', 'acknowledged', 'in_progress', 'dismissed', 'resolved'))",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 fix: triage states, change times and window, and verdicts as the contract has them.

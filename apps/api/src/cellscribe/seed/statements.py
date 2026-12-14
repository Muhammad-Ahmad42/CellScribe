from psycopg import sql

ORGANISATION = sql.SQL(
    "INSERT INTO core.organisation (id, name, kind) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING"
)
WORKSPACE = sql.SQL(
    "INSERT INTO core.workspace (id, organisation_id, name, time_zone, data_region) "
    "VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
PERSON = sql.SQL(
    "INSERT INTO core.app_user (id, issuer, idp_subject, email, email_verified, display_name, locale) "
    "VALUES (%s, %s, %s, %s, true, %s, %s) ON CONFLICT DO NOTHING"
)
MEMBERSHIP = sql.SQL(
    "INSERT INTO core.membership (workspace_id, user_id, role, created_at, ended_at) "
    "VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
ORG_ADMIN = sql.SQL(
    "INSERT INTO core.org_admin (organisation_id, user_id) VALUES (%s, %s) ON CONFLICT DO NOTHING"
)
INVITATION = sql.SQL(
    "INSERT INTO core.invitation (id, organisation_id, workspace_id, role, email, invited_by, "
    "created_at, expires_at) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
JOB = sql.SQL(
    "INSERT INTO core.job (id, workspace_id, kind, payload, run_after, attempts, max_attempts, locked_by, "
    "locked_at, lock_token, step, created_at, failed_at, last_error) OVERRIDING SYSTEM VALUE "
    "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
JOB_SEQUENCE = sql.SQL(
    "SELECT setval(s, m) FROM (SELECT pg_get_serial_sequence('core.job', 'id')::regclass AS s, "
    "(SELECT max(id) FROM core.job) AS m) x WHERE m > coalesce(pg_sequence_last_value(s), 0)"
)
EVENT = sql.SQL("SELECT audit.append_event(%s, %s, %s, %s)")
WORKSPACE_EVENT = sql.SQL("SELECT audit.append_event(%s, 'seed.loaded', %s, %s)")
PLATFORM_EVENT = sql.SQL("SELECT audit.append_platform_event('seed.loaded', 'seed:cellscribe', %s)")


# The seed's statements: every insert keeps the fixtures' keys and does nothing when the row is already there.

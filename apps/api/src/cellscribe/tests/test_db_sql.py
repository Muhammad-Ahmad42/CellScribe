import pytest

from cellscribe.core.db.audit import append_only, refuse_if_rows, row_audit
from cellscribe.core.db.bootstrap import bootstrap_statements, password_statements
from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.rls import force_row_security, secure_tenant_table
from cellscribe.core.db.values import SEVERITIES, sql_list


def test_the_tenant_helper_forces_scopes_and_grants() -> None:
    statements = secure_tenant_table("analysis.issue", privileges=("SELECT", "INSERT"))
    assert statements[:2] == force_row_security("analysis.issue")
    assert "FORCE ROW LEVEL SECURITY" in statements[1]
    assert "TO cs_app USING (workspace_id = core.current_workspace())" in statements[2]
    assert "WITH CHECK (workspace_id = core.current_workspace())" in statements[2]
    assert statements[3] == "GRANT SELECT, INSERT ON analysis.issue TO cs_app"
    assert "TO cs_support" in statements[4]
    assert "core.support_active(workspace_id)" in statements[4]


def test_support_reading_can_be_left_out() -> None:
    statements = secure_tenant_table("core.invitation", support_read=False)
    assert not any("cs_support" in statement for statement in statements)


@pytest.mark.parametrize("table", ["issue", "Analysis.issue", "analysis.issue; DROP TABLE x", "a.b.c"])
def test_the_tenant_helper_refuses_odd_names(table: str) -> None:
    with pytest.raises(ValueError, match=r"schema\.table"):
        secure_tenant_table(table)


def test_the_tenant_helper_refuses_unknown_privileges() -> None:
    with pytest.raises(ValueError, match="privileges"):
        secure_tenant_table("analysis.issue", privileges=("SELECT", "TRUNCATE"))


def test_a_definer_function_is_closed_to_public_then_handed_over() -> None:
    statements = hand_to_definer("core.is_member(uuid)", ["cs_app"])
    assert statements == [
        "REVOKE ALL ON FUNCTION core.is_member(uuid) FROM PUBLIC",
        "GRANT EXECUTE ON FUNCTION core.is_member(uuid) TO cs_app",
        "ALTER FUNCTION core.is_member(uuid) OWNER TO cs_definer",
    ]
    with pytest.raises(ValueError, match="roles"):
        hand_to_definer("core.is_member(uuid)", ["postgres"])


def test_bootstrap_sends_quoted_scram_verifiers_only() -> None:
    [statement] = password_statements({"cs_app": "SCRAM-SHA-256$4096:it's"})
    assert statement.as_string(None) == "ALTER ROLE \"cs_app\" PASSWORD 'SCRAM-SHA-256$4096:it''s'"
    with pytest.raises(ValueError, match="login"):
        password_statements({"cs_owner": "SCRAM-SHA-256$x"})
    with pytest.raises(ValueError, match="verifier"):
        password_statements({"cs_app": "plain text"})


def test_bootstrap_makes_only_cs_definer_bypass_row_level_security() -> None:
    rendered = [statement.as_string(None) for statement in bootstrap_statements("cellscribe")]
    bypassing = [line for line in rendered if " BYPASSRLS" in line]
    assert len(bypassing) == 1
    assert '"cs_definer"' in bypassing[0]
    assert "GRANT cs_owner TO cs_migrator WITH INHERIT FALSE, SET TRUE" in rendered


def test_bootstrap_sets_both_timeouts_for_every_login() -> None:
    rendered = [statement.as_string(None) for statement in bootstrap_statements("cellscribe")]
    for login in ("cs_app", "cs_support", "cs_scheduler", "cs_operator", "cs_migrator"):
        for setting in ("idle_in_transaction_session_timeout", "transaction_timeout"):
            assert sum(f'ALTER ROLE "{login}" SET "{setting}" = ' in line for line in rendered) == 1
    assert 'ALTER ROLE "cs_app" SET "idle_in_transaction_session_timeout" = \'10s\'' in rendered


def test_value_lists_render_quoted_words_only() -> None:
    assert sql_list(SEVERITIES) == "'critical', 'major', 'minor'"
    for bad in ([], ["Note"], ["note'; DROP TABLE x"]):
        with pytest.raises(ValueError, match="lower-case words"):
            sql_list(bad)


def test_an_audit_table_is_chained_and_closed_to_change_for_its_owner() -> None:
    statements = append_only("audit.event", "workspace_id")
    assert "EXECUTE FUNCTION audit.chain('workspace_id')" in statements[0]
    assert "BEFORE UPDATE OR DELETE" in statements[1]
    assert "BEFORE TRUNCATE" in statements[2]
    assert statements[3] == "REVOKE UPDATE, DELETE, TRUNCATE ON audit.event FROM cs_owner"
    for bad in (("core.job", "workspace_id"), ("audit.event", "x'); DROP")):
        with pytest.raises(ValueError, match="audit table"):
            append_only(*bad)


def test_a_chain_downgrade_checks_rows_as_the_definer_and_row_audit_names_keys() -> None:
    first, check, last = refuse_if_rows(["audit.event"])
    assert (first, last) == ("SET ROLE cs_definer", "SET ROLE cs_owner")
    assert "audit-chain-not-empty: audit.event" in check
    [trigger] = row_audit("workflow.approver_group_member", ["group_id", "user_id"])
    assert "approver_group_member_row_audit AFTER INSERT OR UPDATE OR DELETE" in trigger
    assert trigger.endswith("audit.row_change('group_id,user_id')")
    with pytest.raises(ValueError, match="expected"):
        refuse_if_rows(["core.job"])
    with pytest.raises(ValueError, match="expected"):
        row_audit("x", ["id"])


# The SQL the helpers build: forced row-level security, definer hand-over and the bootstrap's roles.

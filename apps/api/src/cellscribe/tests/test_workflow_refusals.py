from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from cellscribe.core.authz.registry import workspace_capabilities
from cellscribe.core.authz.roles import Role
from cellscribe.modules.workflow.problems import WITHHELD
from cellscribe.modules.workflow.repository import ApprovalRow
from cellscribe.modules.workflow.rules import People, refusal, standing
from cellscribe.modules.workflow.subjects import NumberCheck, SubjectInfo

AUTHOR, MANAGER, CARE, NAMED_CARE, REVIEWER, ADMIN = (uuid4() for _ in range(6))
ROLES = {
    AUTHOR: Role.WORKSPACE_ADMIN,
    MANAGER: Role.MANAGER,
    CARE: Role.CARE_AGENT,
    NAMED_CARE: Role.CARE_AGENT,
    REVIEWER: Role.REVIEWER,
    ADMIN: Role.WORKSPACE_ADMIN,
}
INFO = SubjectInfo("Title", "Label", "sha256:x")


def row(kind: str, by: UUID | None = None) -> ApprovalRow:
    return ApprovalRow(
        uuid4(),
        kind,
        uuid4(),
        "pending",
        "sha256:x",
        by,
        datetime.now(UTC),
        None,
        None,
        None,
        None,
        None,
        None,
    )


def held_info() -> SubjectInfo:
    return SubjectInfo("Title", "Label", "sha256:x", number_check=NumberCheck(4, 5, 1))


def test_p33_the_author_of_a_recipient_list_change_cannot_approve_it() -> None:
    people = People(ROLES, {})
    item = row("recipient_list_change", AUTHOR)
    assert refusal(item, INFO, people, AUTHOR) == "author_cannot_approve"
    assert WITHHELD["author_cannot_approve"].uri == "/problems/author-cannot-approve"
    assert WITHHELD["author_cannot_approve"].status == 403
    assert refusal(item, INFO, people, ADMIN) is None


def test_p33_the_author_of_any_other_item_may_approve_it() -> None:
    people = People(ROLES, {})
    assert refusal(row("note", MANAGER), INFO, people, MANAGER) is None
    assert refusal(row("report", REVIEWER), INFO, people, REVIEWER) is None


def test_p40_a_named_care_agent_may_approve_a_complaint_reply_and_other_care_agents_may_not() -> None:
    people = People(ROLES, {"complaint_reply": frozenset({NAMED_CARE})})
    item = row("complaint_reply")
    assert refusal(item, INFO, people, NAMED_CARE) is None
    assert refusal(item, INFO, people, CARE) == "assigned_elsewhere"
    assert refusal(item, INFO, people, MANAGER) == "assigned_elsewhere"
    assert WITHHELD["assigned_elsewhere"].uri == "/problems/assigned-elsewhere"


def test_p40_with_nobody_named_only_managers_approve_a_complaint_reply() -> None:
    people = People(ROLES, {})
    item = row("complaint_reply")
    assert refusal(item, INFO, people, MANAGER) is None
    assert refusal(item, INFO, people, CARE) == "assigned_elsewhere"
    assert refusal(item, INFO, people, REVIEWER) == "assigned_elsewhere"


def test_p61_a_held_back_figure_withholds_approve_but_not_reject() -> None:
    people = People(ROLES, {})
    held = standing(row("note"), held_info(), people, MANAGER, workspace_capabilities(Role.MANAGER))
    assert held.allowed == ["reject"]
    assert [(each.action, each.code) for each in held.withheld] == [("approve", "figure_held")]
    clean = standing(row("note"), INFO, people, MANAGER, workspace_capabilities(Role.MANAGER))
    assert clean.allowed == ["approve", "reject"]
    assert WITHHELD["figure_held"].uri == "/problems/figure-held"


def test_a_decided_or_lapsed_item_offers_nothing() -> None:
    people = People(ROLES, {})
    lapsed = row("note")
    lapsed = ApprovalRow(**{**lapsed.__dict__, "expires_at": datetime.now(UTC) - timedelta(minutes=1)})
    assert standing(lapsed, INFO, people, MANAGER, workspace_capabilities(Role.MANAGER)).allowed == []


# P33, P40 and P61 as pure rules: the author refusal, the complaint pool and the held-back figure.

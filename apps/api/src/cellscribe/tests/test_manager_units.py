from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import cast
from uuid import UUID, uuid4

import pytest

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import ProblemError
from cellscribe.modules.delivery.manager_reads import delivery_of
from cellscribe.modules.manager.queue import decode_offset, encode_offset
from cellscribe.modules.manager.schemas_workload import WorkloadRow
from cellscribe.modules.manager.workload import reassign_actions, turnaround_by_person
from cellscribe.modules.manager.workload_rows import (
    OpenIssueFact,
    build_rows,
    median_minutes,
    totals_of,
)
from cellscribe.modules.manager.workload_sort import sort_rows
from cellscribe.modules.workflow.service import Decided, PendingItem

NOW = datetime(2026, 11, 18, 8, 40, tzinfo=UTC)
OMER, SARA, AZIZ = uuid4(), uuid4(), uuid4()
NAMES: dict[UUID, str] = {OMER: "Omer Farooq", SARA: "Sara Nasser", AZIZ: "Muhammad Aziz"}


@dataclass(frozen=True)
class Stub:
    capabilities: frozenset[Capability]


def wait_of(row: WorkloadRow) -> tuple[datetime, str] | None:
    return None if row.longest_wait is None else (row.longest_wait.since, row.longest_wait.kind)


def name_of(row: WorkloadRow) -> str | None:
    return None if row.person is None else row.person.name


def issues() -> list[OpenIssueFact]:
    return [
        OpenIssueFact(OMER, NOW - timedelta(days=2), True),
        OpenIssueFact(OMER, NOW - timedelta(hours=5), False),
        OpenIssueFact(SARA, NOW - timedelta(days=1), False),
        OpenIssueFact(None, NOW - timedelta(days=1), False),
    ]


def pending() -> list[PendingItem]:
    return [PendingItem("note", NOW - timedelta(hours=2), frozenset({AZIZ}))]


def test_the_rows_count_issues_notes_approvals_and_the_oldest_wait_of_each_person() -> None:
    rows = {
        each.person.id if each.person else None: each
        for each in build_rows(issues(), pending(), {SARA: 38}, NAMES)
    }
    omer, aziz, nobody = rows[OMER], rows[AZIZ], rows[None]
    assert (omer.open_issues, omer.notes_waiting, omer.approvals_waiting) == (2, 1, 0)
    assert wait_of(omer) == (NOW - timedelta(days=2), "issue")
    assert (aziz.open_issues, aziz.approvals_waiting) == (0, 1)
    assert wait_of(aziz) == (NOW - timedelta(hours=2), "approval")
    assert (rows[SARA].approval_turnaround_min, nobody.kind, nobody.open_issues) == (38, "not_assigned", 1)


def test_a_person_who_left_is_named_former_member_and_no_unassigned_row_without_issues() -> None:
    gone = [OpenIssueFact(uuid4(), NOW, False)]
    rows = build_rows(gone, [], {}, {})
    assert [(each.person.name if each.person else None) for each in rows] == ["Former member"]


def test_the_totals_and_the_median_never_turn_a_missing_value_into_zero() -> None:
    totals = totals_of(issues(), pending(), [30, 90, 60])
    assert (totals.open_issues, totals.unassigned_issues, totals.approvals_waiting) == (4, 1, 1)
    assert (totals.approval_turnaround_min, totals.oldest_approval_since) == (60, NOW - timedelta(hours=2))
    assert totals_of([], [], []).approval_turnaround_min is None
    assert median_minutes([]) is None


def test_each_person_gets_the_median_of_their_own_decided_approvals() -> None:
    found = turnaround_by_person([Decided(SARA, 30), Decided(SARA, 90), Decided(AZIZ, 60)])
    assert found == {SARA: 60, AZIZ: 60}


def test_the_default_sort_puts_the_longest_wait_first_and_not_assigned_last() -> None:
    rows = build_rows(issues(), pending(), {}, NAMES)
    ordered = sort_rows(rows, "-longest_wait")
    assert [each.person.name if each.person else None for each in ordered] == [
        "Omer Farooq",
        "Sara Nasser",
        "Muhammad Aziz",
        None,
    ]
    shortest = sort_rows(rows, "longest_wait")
    assert name_of(shortest[0]) == "Muhammad Aziz"
    assert shortest[-1].kind == "not_assigned"


def test_sorting_by_turnaround_puts_people_without_one_after_those_with_one() -> None:
    rows = build_rows(issues(), pending(), {SARA: 38}, NAMES)
    ordered = sort_rows(rows, "-turnaround")
    assert name_of(ordered[0]) == "Sara Nasser"
    by_name = sort_rows(rows, "person")
    assert [each.person.name for each in by_name if each.person] == [
        "Muhammad Aziz",
        "Omer Farooq",
        "Sara Nasser",
    ]


def test_a_late_report_is_one_sent_after_its_due_time_plus_the_grace() -> None:
    first, second, third = uuid4(), uuid4(), uuid4()
    rows = [
        (first, "On time", NOW, NOW + timedelta(minutes=5), "sent"),
        (second, "Late", NOW, NOW + timedelta(minutes=25), "sent"),
        (third, "Never", NOW, None, "failed"),
    ]
    found = delivery_of(rows, timedelta(minutes=15))
    assert (found.total, found.on_time, found.late, found.not_delivered) == (3, 1, 1, 1)
    assert [each.title for each in found.late_reports] == ["Late"]


def test_reassign_is_allowed_with_the_triage_capability_and_otherwise_withheld_with_the_roles() -> None:
    held = cast(WorkspaceContext, Stub(frozenset({Capability.ISSUES_TRIAGE})))
    assert reassign_actions(held) == (["reassign"], [])
    allowed, withheld = reassign_actions(cast(WorkspaceContext, Stub(frozenset())))
    assert allowed == []
    assert (withheld[0].action, withheld[0].code, withheld[0].required_roles) == (
        "reassign",
        "missing_capability",
        ["Engineer"],
    )


def test_the_queue_cursor_round_trips_and_a_bad_one_is_refused() -> None:
    assert decode_offset(None) == 0
    assert decode_offset(encode_offset(20)) == 20
    for bad in ("not-a-cursor", encode_offset(1) + "x" * 80, "W10"):
        with pytest.raises(ProblemError):
            decode_offset(bad)


# H2 and H3's pure rules: counting per person, the sorts, report timing, reassign and the queue cursor.

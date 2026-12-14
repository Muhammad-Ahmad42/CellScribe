from collections.abc import Mapping, Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import repository
from cellscribe.modules.workflow import service as workflow

SUBJECT = "report"
DECISION = "report_decision"


class ReportSubject:
    async def describe(
        self, session: AsyncSession, ids: Sequence[UUID]
    ) -> Mapping[UUID, workflow.SubjectInfo]:
        found: dict[UUID, workflow.SubjectInfo] = {}
        for report_id in ids:
            report = await repository.get_report(session, report_id)
            if report is None or report["content_hash"] is None:
                continue
            found[report_id] = workflow.SubjectInfo(
                title=str(report["title"]),
                label="Report",
                content_hash=str(report["content_hash"]),
                built_at=report["built_at"],
                sent_at=report["sent_at"],
                target_nav="reports.preview",
                target_params={"reportId": str(report_id)},
                superseded=report["status"] == "failed",
            )
        return found

    async def check(self, session: AsyncSession, subject_id: UUID, content_hash: str) -> workflow.Verdict:
        await repository.lock_report(session, subject_id)
        report = await repository.get_report(session, subject_id)
        if report is None:
            return workflow.Verdict(False, "not_found")
        if report["status"] != "waiting_for_approval":
            return workflow.Verdict(False, "not_waiting")
        if report["content_hash"] != content_hash:
            return workflow.Verdict(False, "content_changed")
        return workflow.Verdict(True)


def register() -> None:
    workflow.register_subject(SUBJECT, ReportSubject(), DECISION)


# The held report as an approval subject: described from its stored manifest and checked by its hash.

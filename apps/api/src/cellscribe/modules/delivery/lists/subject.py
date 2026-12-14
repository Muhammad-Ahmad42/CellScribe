from collections.abc import Mapping, Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery.lists import repository
from cellscribe.modules.delivery.lists.changes import DECISION, SUBJECT
from cellscribe.modules.workflow import service as workflow


class ChangeSubject:
    async def describe(
        self, session: AsyncSession, ids: Sequence[UUID]
    ) -> Mapping[UUID, workflow.SubjectInfo]:
        found: dict[UUID, workflow.SubjectInfo] = {}
        for change_id in ids:
            change = await repository.get_change(session, change_id)
            if change is None:
                continue
            body = change["change"]
            detail = f"Adds {len(body['adds'])}, removes {len(body['removes'])}"
            found[change_id] = workflow.SubjectInfo(
                title=f"Change to {change['list_name']}",
                label=str(change["list_name"]),
                content_hash=str(change["content_hash"]),
                detail=detail,
                built_at=change["requested_at"],
                target_nav="settings.recipientLists",
                target_params={"changeId": str(change_id)},
                editors=frozenset({change["proposed_by"]}),
                superseded=change["state"] == "withdrawn",
            )
        return found

    async def check(self, session: AsyncSession, subject_id: UUID, content_hash: str) -> workflow.Verdict:
        change = await repository.get_change(session, subject_id, lock=True)
        if change is None:
            return workflow.Verdict(False, "not_found")
        if change["state"] == "withdrawn":
            return workflow.Verdict(False, "superseded")
        if change["state"] != "pending" or change["content_hash"] != content_hash:
            return workflow.Verdict(False, "content_changed")
        return workflow.Verdict(True)


def register() -> None:
    workflow.register_subject(SUBJECT, ChangeSubject(), DECISION)


# The list change as an approval subject: described from its stored change and checked by its hash.

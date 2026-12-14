from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match, require_updated
from cellscribe.core.idempotency.service import Answer
from cellscribe.modules.intake.effective_rules import EffectiveRule, effective_rules, rule_set_version
from cellscribe.modules.intake.rules import file_rules_repository as repository
from cellscribe.modules.intake.rules.file_rules_schemas import (
    ArchiveLimits,
    FileRule,
    FileRules,
    FileRulesUpdate,
)
from cellscribe.modules.intake.rules.shared import WithheldAction, missing_capability, write_audit

LABELS = {
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ("Excel workbook", ".xlsx"),
    "text/csv": ("CSV file", ".csv"),
    "application/zip": ("Zip archive", ".zip"),
}
LIMITS = ArchiveLimits(max_depth=2, max_files=50, max_ratio=100)


def _withheld(context: WorkspaceContext) -> list[WithheldAction]:
    if Capability.AGENT_SETTINGS_MANAGE in context.capabilities:
        return []
    return [missing_capability("edit", Capability.AGENT_SETTINGS_MANAGE, "change the attachment rules")]


def rules_view(rules: tuple[EffectiveRule, ...], version: int, context: WorkspaceContext) -> FileRules:
    managing = Capability.AGENT_SETTINGS_MANAGE in context.capabilities
    rows = [
        FileRule.model_validate(
            {
                "media_type": rule.media_type,
                "label": LABELS[rule.media_type][0],
                "extension": LABELS[rule.media_type][1],
                "allowed": rule.allowed,
                "max_bytes": rule.max_bytes,
            }
        )
        for rule in rules
    ]
    return FileRules(
        rules=rows,
        archive_limits=LIMITS,
        version=version,
        allowed_actions=["edit"] if managing else [],
        withheld_actions=_withheld(context),
    )


async def read_rules(context: WorkspaceContext) -> FileRules:
    async with context.transaction() as session:
        rules = await effective_rules(session)
        version = await rule_set_version(session)
    return rules_view(rules, version, context)


def _changes(body: FileRulesUpdate, current: dict[str, EffectiveRule]) -> list[tuple[str, bool, int]]:
    wanted = [(change.media_type, change.allowed, change.max_bytes) for change in body.rules]
    return [item for item in wanted if (current[item[0]].allowed, current[item[0]].max_bytes) != item[1:]]


async def replace_rules(
    session: AsyncSession, context: WorkspaceContext, body: FileRulesUpdate, expected: IfMatch
) -> Answer:
    version = await rule_set_version(session)
    require_match(expected, version)
    before = {rule.media_type: rule for rule in await effective_rules(session)}
    changed = _changes(body, before)
    if changed:
        await repository.ensure_set(session)
        moved = await repository.bump_version(session, context.user_id, version)
        require_updated(0 if moved is None else 1)
        version = version + 1
        for media_type, allowed, max_bytes in changed:
            await repository.upsert_rule(session, media_type, allowed, max_bytes)
        old = {
            kind: {"allowed": before[kind].allowed, "max_bytes": before[kind].max_bytes}
            for kind, _, _ in changed
        }
        new = {kind: {"allowed": allowed, "max_bytes": size} for kind, allowed, size in changed}
        await write_audit(session, "file_rules.changed", "intake.file_rule_set", {"old": old, "new": new})
    view = rules_view(await effective_rules(session), version, context)
    return Answer(200, view, {"ETag": etag(version)})


# The file rules' logic: read the effective rules, replace under If-Match with one version for the set.

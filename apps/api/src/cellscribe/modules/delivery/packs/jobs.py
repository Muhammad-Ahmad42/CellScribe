from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.delivery.packs.build import compliance_pack
from cellscribe.modules.delivery.packs.decision import KINDS as DECISION_KINDS
from cellscribe.modules.delivery.packs.service import JOB

KINDS: tuple[JobKind, ...] = (
    JobKind(JOB, "workspace", compliance_pack, "Build a compliance pack", timeout_seconds=900),
    *DECISION_KINDS,
)


# The job kinds of compliance packs: the build and the decision.

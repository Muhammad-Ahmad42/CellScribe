from cellscribe.core.jobs.catalogue import core_registry
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.integrations.keycloak.jobs import KINDS as IDENTITY_KINDS
from cellscribe.modules.admin.settings.jobs import KINDS as ZONE_KINDS
from cellscribe.modules.agent.jobs import KINDS as AGENT_KINDS
from cellscribe.modules.ai.jobs import KINDS as AI_KINDS
from cellscribe.modules.analysis.jobs import KINDS as ANALYSIS_KINDS
from cellscribe.modules.changes.jobs import KINDS as CHANGE_KINDS
from cellscribe.modules.delivery.jobs import KINDS as DELIVERY_KINDS
from cellscribe.modules.delivery.sending.send_org import KINDS as SEND_ORG_KINDS
from cellscribe.modules.intake.gate.jobs import KINDS as GATE_KINDS
from cellscribe.modules.intake.jobs import KINDS as INTAKE_KINDS
from cellscribe.modules.intake.sweeps import KINDS as SWEEP_KINDS
from cellscribe.modules.knowledge.jobs import KINDS as KNOWLEDGE_KINDS
from cellscribe.modules.normalisation.baseline.jobs import KINDS as BASELINE_KINDS
from cellscribe.modules.normalisation.jobs import KINDS as LOAD_KINDS
from cellscribe.modules.normalisation.jobs_settings import KINDS as SETTINGS_KINDS
from cellscribe.modules.workflow.jobs import KINDS as WORKFLOW_KINDS

MODULE_KINDS = (
    *IDENTITY_KINDS,
    *INTAKE_KINDS,
    *GATE_KINDS,
    *SWEEP_KINDS,
    *LOAD_KINDS,
    *SETTINGS_KINDS,
    *BASELINE_KINDS,
    *ANALYSIS_KINDS,
    *DELIVERY_KINDS,
    *SEND_ORG_KINDS,
    *AI_KINDS,
    *AGENT_KINDS,
    *WORKFLOW_KINDS,
    *ZONE_KINDS,
    *CHANGE_KINDS,
    *KNOWLEDGE_KINDS,
)


def job_registry() -> JobRegistry:
    registry = core_registry()
    for kind in MODULE_KINDS:
        registry.register(kind)
    return registry


# Every job kind the app knows: core's platform kinds and each built module's kinds, steps and subjects.

from cellscribe.core.jobs import audit_kinds, upkeep_kinds
from cellscribe.core.jobs.registry import JobKind, JobRegistry

STEP_TEXT = {
    "prune_jobs": "Remove old jobs",
    "prune_idempotency": "Remove old request keys",
    "prune_rate_limits": "Remove old request counts",
    "prune_notifications": "Remove old notifications",
    "purge_model_call_text": "Clear old model text",
    "purge_rejects": "Remove old rejected rows",
    "purge_message_text": "Clear old email text",
    "purge_duplicates": "Remove old duplicate records",
    "purge_source_tests": "Remove old source tests",
    "purge_topology_rejects": "Remove old site-list rejects",
    "purge_load_rows": "Remove old load rows",
    "purge_agent_checkpoints": "Remove old agent checkpoints",
}
CORE_KINDS = (
    JobKind("job_sweep", "platform", upkeep_kinds.sweep, "Release stalled jobs", timeout_seconds=60),
    JobKind(
        "partition_upkeep", "platform", upkeep_kinds.partition_upkeep, "Keep partitions", timeout_seconds=600
    ),
    JobKind("prune", "platform", upkeep_kinds.prune, "Remove expired records", steps=STEP_TEXT),
    JobKind("purge", "platform", upkeep_kinds.purge, "Clear expired text", steps=STEP_TEXT),
    JobKind("audit_verify", "platform", audit_kinds.verify_chain, "Check an audit chain"),
    JobKind(
        "audit_digest", "platform", audit_kinds.write_digest, "Write the audit digest", timeout_seconds=300
    ),
)


def core_registry() -> JobRegistry:
    registry = JobRegistry()
    for kind in CORE_KINDS:
        registry.register(kind)
    return registry


# The registry with core's platform kinds; each module adds its own kinds when it is built.

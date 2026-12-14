# Batch 5.4 migration gate

Verdict: pass for `p54_01` to `p54_07` (chained on `p53_07`; `p54_07` is the revision 5.5 chains on).

| Revision | Change |
| --- | --- |
| p54_01 | `ai.note`: `state` (not null; waiting, approved, rejected, expired, none; none exactly when `none_reason` is set; approved needs `approved_version`), `approved_version` integer (FK to `ai.note_version`), `run_id` uuid (FK to `analysis.run`), index `note_by_run (workspace_id, run_id, state, created_at, id)`. Old rows: none or waiting |
| p54_02 | `ai.number_check.version` integer null, FK to `ai.note_version (note_id, version)`; `number_check_once` kept |
| p54_03 | `ai.facts_packet`: `owner_kind` (issue, report, reply, answer; tied by `facts_packet_owner` to `issue_id`, `report_id` or `owner_id`), `owner_id` uuid, no FK. `UPDATE` revoked from cs_app. Rows backfilled |
| p54_04 | `ai.fact (id text pk, workspace_id, packet_id, key, kind)`, id pattern and 64 characters checked, unique `(packet_id, key)`, forced RLS, cs_app SELECT and INSERT, cs_support SELECT |
| p54_05 | `ai.model_call`: `facts_packet_id` (FK), `attempt` smallint, `request_hash`, `output_hash`, `error_code`, `cache_hit` boolean default false; `purpose` limited to seven values; index `model_call_request (workspace_id, request_hash, created_at)` |
| p54_06 | `core.prune_model_calls()`: definer, cs_scheduler only, 13 months, skips held workspaces, batches of 10,000, one `retention.pruned` platform event; DELETE on `ai.model_call` to cs_definer |
| p54_07 | `ai.label.reason_code` text null, one of figure_wrong, cause_wrong, not_enough_evidence, not_a_real_issue, other |

Notes for builders:
- cs_app cannot UPDATE `ai.facts_packet` at all, so `removed_at` must be set by a definer (not built here).
- `core.prune_model_calls` is not yet in `PRUNES` of `core/jobs/upkeep_kinds.py` (part A).
- Downgrade of p54_03 fails cleanly (transaction rolls back) if reply or answer packets exist.
- Tests in `tests/integration/test_p54_migrations.py`; `samples.py` gained overrides for the new `ai.fact`, `ai.facts_packet` and `ai.note` columns.

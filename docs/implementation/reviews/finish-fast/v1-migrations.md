# Finish fast, wave 1 G2: migrations for 5.9's V1 tables

Chain `p59_03` to `p59_09`, on `p59_02`. Head: `p59_09`. Proven in `tests/integration/test_p59_v1_migrations.py`.

| Revision | Adds | Used by |
| --- | --- | --- |
| `p59_03` network_tables | `net.neighbour`, `net.config_change`, `net.alarm` | T2 (D6, D8 to D10), T1 (cell page D5: alarms and changes) |
| `p59_04` workflow_tables | `workflow.issue_state`, `workflow.change`, `workflow.verification`, `workflow.ticket_link` | T1 (D2 triage, D3), T2 (D9, D10), T6 (visits from changes) |
| `p59_05` forecast_knowledge | `analysis.forecast`, `ai.kb_document`, `ai.kb_chunk` (`vector(768)`, HNSW cosine), `ai.question` | T2 (D8 forecast), T3 (D11, D12) |
| `p59_06` field_tables | `field.test_plan`, `field.visit`, `field.session`, `field.sample`, `field.test_result` | T6 (J9, J16, K13, K14), F2 sync |
| `p59_07` platform_tables | `core.api_key` with definer `core.api_key_lookup(bytea)`, `core.integration`, `delivery.webhook`, `delivery.webhook_delivery` | T5 (J5, J15, J17) |
| `p59_08` commercial_tables | `commercial.plan` (global, read-only to `cs_app`), `commercial.subscription`, `commercial.licence`, `commercial.billing_event` (organisation level, forced RLS, no `cs_app` grant), `commercial.usage_day` (tenant); definers `commercial.workspace_subscription()` and `commercial.workspace_licence()` | T5 (J18, J19), T4 (usage) |
| `p59_09` report_kinds | `delivery.report.kind` also accepts `compliance_pack` and `verification` | T7 (G3, O6), T2 (D10 verification report) |

Every tenant table goes through `secure_tenant_table`; the definers are closed to PUBLIC, owned by `cs_definer`, with a fixed `search_path`.

## Guesses to confirm against the contract (G1)

- `ai.kb_chunk.embedding` is `vector(768)`: the embedding size is not fixed in a source.
- `field.sample` and `field.test_result` are plain tables, not monthly partitions: the partition allow-list function (`mvp2_07`) is not changed. A partition step can follow after release.
- Cases are not approved (P8/I5), so `case_id` columns are plain uuids with no foreign key.
- `workflow.issue_state` states: `new`, `acknowledged`, `in_progress`, `dismissed`, `resolved`; one row per issue.
- `workflow.change`: `kind` of `parameter`, `hardware`, `software`, `other`; `window_before` and `window_after` in days (1 to 60); `cell_ids integer[]`.
- `core.integration.kind`: `slack`, `teams`, `jira`, `servicenow`, `graph`, `gmail`, `sftp`; `secret_enc` is ciphertext, the key is not in the database.
- `delivery.webhook.url` must start with `https://`; `webhook_delivery` has no 30-day purge yet (T5 adds it with the job).
- `field.visit.origin`: `manual`, `case`, `complaint`, `change`.

## Not added

- Manager screens H1 to H3 read existing tables and `commercial.usage_day`; no table of their own.
- J17 SSO and deployment settings: no table (identity stays in Keycloak; the deployment is configuration).
- Down from `p59_09` fails when a report of the new kinds exists: the old constraint cannot hold them, and the failure leaves nothing behind.
- `workflow.approval` already accepts `compliance_pack`; `delivery.outbound` already accepts the `chat` and `ticket` channels.

## Wave 2 p59_10: corrections to the contract

Two revisions (a helper file cannot live in `versions/`): `p59_10` workflow_fixes and `p59_11` field_fixes. **Head: `p59_11`.** Tables were empty; downgrades map values back and keep data where they can.

`p59_10` (workflow):
- `issue_state.state`: `new`, `assigned`, `watching`, `dismissed`; `dismissal_reason` only `known_outage`, `planned_work`, `data_error`. `owner_id` is the assignee.
- `change`: dropped `applied_at`, `window_before`, `window_after`. Added `planned_at`, `done_at` (a `done` change needs `done_at`; `planned_at` is not enforced, the service checks it), `window_days` (1 to 30, default 3), `ticket_ref` (1 to 60), `target_kpi` (KPI code), `origin` (`workspace`, `email`), `email_id` (plain uuid). `status`: `planned`, `done`, `cancelled`, default `planned`. `kind` now defaults to `other` (the contract has no kind). `title` is the summary, at most 200. `rollback_plan` is the contract's `rollback`; `created_by` and `created_at` are the registrant and time. Index `change_registered`.
- `verification`: `verdict` `pass`, `fail`, `not_enough_data`; added `version` (default 1), `latest` (default true, one per change by a unique partial index), `accepted_by` and `accepted_at` (both set or both null). Confidence, KPIs, cells, series, field result and partial stay in `summary` jsonb (not columns).

`p59_11` (field):
- `visit`: `state` is `not_assigned` (default), `assigned`, `in_progress`, `done`. Added `due_at`, `kind` (`issue`, `complaint`, `change`, `site`, default `site`), `reason` (1 to 120), `test_plan_id` (FK to `field.test_plan`), `tests` text[] of the four test kinds, `where_kind` (`points`, `route`), `route` jsonb (`{length_m, path}`), `version`. Kept: `due_on` is the contract's `day`, `completed_at` is `finished_at`, `origin` is unused by the contract.
- `session`: added `expected_samples`, `expected_results`, `upload_state` (`receiving`, `complete`), `phone_model`, `os_version`, `app_version`, `server_name`, `battery_start_pct`, `battery_end_pct` (0 to 100), `nr_reporting` (`full`, `anchor_only`), `phase` (`before`, `after`). The old `state` stays.
- `sample`: added `point_id` (no FK, indexed), `accuracy_m`, `speed_mps`, `mode` (`sa`, `nsa`, `lte`, `unknown`), `cell_identity`, `band`, `arfcn`, `tac`, `csi_rsrp`, `csi_rsrq`, `csi_sinr`, `cqi` (0 to 15), `timing_advance`, `neighbours` jsonb (default `[]`); `pci` is limited to 0 to 1007. `tech` is the contract's `rat`; `rsrp`, `rsrq`, `sinr` are the `_dbm`/`_db` values.
- `test_result`: `kind` is `download`, `upload`, `latency`, `web`. Dropped `download_kbps`, `upload_kbps`, `latency_ms`. Added `point_id` (no FK), `cycle`, `ended_at`, `value`, `unit` (`Mbps`, `ms`, `s`), `jitter_ms`, `state` (`done`, `stopped`), `stop_reason` (five reasons), `server_id`, `lat`, `lon`, `replaced_by`. A stopped result must have a null value and a reason.
- New `field.point` through `secure_tenant_table`: `id` (row), `visit_id`, `session_id` (null for the plan's row), `point_id` (the contract's point ID), `kind` (`planned`, `marked`; a marked point needs a session), `number`, `label`, `lat`, `lon`, `radius_m`, `taken_at`, `accuracy_m`, `distance_m`. Unique on visit, point and session, so one planned point has a plan row and a row per session that reached it.

Proof: `tests/integration/test_p59_10.py`; the other migration tests and `test_isolation.py` moved to head `p59_11`, and `field.point` is in the V1 lists.

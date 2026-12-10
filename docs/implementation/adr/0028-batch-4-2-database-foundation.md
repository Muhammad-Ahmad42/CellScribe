# ADR 0028 · The database foundation of batch 4.2, part 1

- **Status:** accepted with "go" on 10 Dec 2026, decisions P280 to P288 as recommended (proposed with the batch 4.2 part 1 report, 9 Dec 2026). The four packages (SQLAlchemy, Alembic, psycopg with its binary build, Testcontainers with Ryuk off) were approved by the user on 9 Dec 2026.
- **Scope:** part 1 of 10b §1, batch 4.2: the packages, the database layer in `core/`, Alembic, the migration groups MVP-0 and MVP-1 of 07 §13, the forced row-level security helper and the test harness. Parts 2 (the other MVP tables and definer functions of 07b §3) and 3 (the audit chain and the whole-catalogue tests) follow.
- **Checked on 9 Dec 2026, 07:45 UTC:** versions, licences and upload times with `node scripts/versions/check-versions.mjs` and the PyPI JSON API; SQLAlchemy 2.1's asyncio notes and Alembic's async environment and `pyproject.toml` configuration with Context7; pgvector's control file in the pinned image.
- **Rule kept from ADR 0012:** a version published less than a day before the install is passed over.

## Packages (exact pins in `apps/api/pyproject.toml`, locked in `uv.lock`)

| Package | Pinned | Licence | Uploaded | Where | Note |
| --- | --- | --- | --- | --- | --- |
| sqlalchemy[asyncio] | 2.1.10 | MIT | 4 Dec 2026 | runtime | 2.1 no longer installs greenlet by default; the `asyncio` extra brings it |
| greenlet | 3.5.6 | MIT AND PSF-2.0 | 14 Sep 2026 | runtime, through the extra | Needed by SQLAlchemy's asyncio layer |
| alembic | 1.20.1 | MIT | 22 Oct 2026 | runtime | Brings Mako 1.4.3 (MIT) and MarkupSafe 3.0.4 (BSD-3-Clause) |
| psycopg[binary] | 3.3.9 | LGPL-3.0-only | 12 Nov 2026 | runtime | 3.3.10 was 21 hours old: passed over |
| psycopg-binary | 3.3.9 | LGPL-3.0-only | 12 Nov 2026 | runtime | Bundles libpq, since this machine has none; same driver and licence (backlog B12) |
| testcontainers | 4.15.0 | Apache-2.0 | 24 Jul 2026 | dev | No extra: its `postgres` extra adds nothing in 4.15, and nothing pulls psycopg2. Brings docker 7.2.0 (Apache-2.0), requests 2.34.2 (Apache-2.0), urllib3 2.8.0 (MIT), certifi 2026.11.20 (MPL-2.0), charset-normalizer 3.5.3 (MIT), python-dotenv 1.2.4 (BSD-3-Clause), wrapt 2.5.2 (BSD-2-Clause) |

`uv.lock` also names `pywin32` and `tzdata`, for Windows only; they are not installed here. No pgvector package, pydantic-settings, UUID package or psycopg2 was added.

## Decisions

1. **Bootstrap outside the migrations** (**inferred**). Roles are cluster-wide, a role without superuser cannot create a `BYPASSRLS` role, and pgvector 0.8.7 is not a trusted extension. So `python -m cellscribe.core.db.bootstrap`, run once per database by its owner (the compose superuser in development), creates the six roles of 07 §4 with their attributes, the `cs_migrator` login, the database grants, `CREATE` on `public` for `cs_owner` and the `vector` extension, and sets each login's password from `CELLSCRIBE_DATABASE_<LOGIN>_PASSWORD`. It is idempotent. MVP-0's first migration checks the roles and their attributes, its third checks the extension, and both fail with "run the database bootstrap first". No migration names a password, a login or `CREATE ROLE`; a unit test enforces it.
2. **The migration login** (**inferred**). `cs_migrator` is `LOGIN NOINHERIT` and holds `cs_owner` with `INHERIT FALSE, SET TRUE`; Alembic's environment runs `SET ROLE cs_owner` before anything else, so every object is owned by `cs_owner`. All migrations of one run share one transaction. The version table is `public.alembic_version`.
3. **`cs_owner` holds `cs_definer`** with `INHERIT TRUE, SET TRUE` (**inferred**): PostgreSQL requires it to hand a function to `cs_definer`, and to drop or replace that function later (downgrades, part 2). Attributes such as `BYPASSRLS` are never inherited, so `cs_owner` still cannot bypass row-level security. `cs_definer` has `CREATE` on the six schemas where 07b §3 puts definer functions.
4. **Default privileges:** `EXECUTE` on routines made by `cs_owner` or `cs_definer` is revoked from PUBLIC; each definer function also revokes it explicitly, grants it to the named roles, then changes owner (`core/db/definer.hand_to_definer`).
5. **Keys made inside definer functions** (**proposed**). `core.user_id_for_subject` and `core.provision_organisation` create rows with no key from the caller; they use PostgreSQL 18's built-in `uuidv7()`, the same time-ordered format as `core/ids.uuid7()`. Options: (a) `uuidv7()` in the database for these functions only; (b) add a key argument to each function. Recommendation: (a), since no application code is present at those moments and the sketch signatures in 07b have no key argument.
6. **`core.user_id_for_subject`** keeps the email and `email_verified` current at each sign-in and sets the display name only when it creates the user, so a name changed in CellScribe is not overwritten (**inferred**).
7. **Errors from definer functions** use their own SQLSTATE codes beside a message that matches the problem type: `CS400` incomplete input, `CS403` not an organisation admin, `CS404` invitation not valid, `CS409` invitation used, last workspace admin or support user, `CS410` invitation expired (**inferred**). The API maps them in 4.3.
8. **Invitations** (**inferred**). `organisation_id` is set for both kinds, with a composite foreign key to the workspace and its organisation. `cs_app` may select, insert and update under the tenant policy, and organisation-admin invitations under a second policy for that organisation's admins. `cs_support` has no read on the table (it holds token hashes). The first admin's invitation lasts 7 days (P45) and has no token until the `send` job makes one (ADR 0010, M1-Q2).
9. **The support mark** refuses a current membership and an organisation-admin row for a support user, and the mark for a user who holds either (**inferred** for the organisation-admin part). Triggers on both sides lock the user row, so the two cannot race.
10. **Support grants** check only that the end follows the start; the 7-day limit is the granting function's (`core.grant_support`, part 2), because a renewal moves the end (P32).
11. **Membership functions.** `core.change_membership(workspace, user, role)` ends the membership when `role` is NULL; only an organisation admin of the workspace's organisation may call it; it locks the workspace row and refuses to leave the workspace without a current admin. `core.assign_workspace_admin` calls it. Both raise the version.
12. **Not wired yet:** the engine is not opened by `create_app`, and the readiness check waits for the first route that needs the database (ADR 0027, decision 4).

## For the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | Keys in definer functions (decision 5) | (a) PostgreSQL's `uuidv7()`; (b) a key argument | (a) |
| 2 | `core.workspace` has the source's `data_region` and 07b's `region`; both are built | (a) Keep both; (b) one column, if they mean the same | Ask the spec owner of B3 and J6; keep both until then |
| 3 | `core.job` and `core.rate_limit` (part 2) have no row-level security in 07b, yet the isolation test requires it on every table with `workspace_id` | (a) Enable and force it on `core.job` with no `cs_app` policy or grant, which changes nothing for the definer functions; (b) an exemption list in the test | (a); `core.rate_limit` has no `workspace_id` column |
| 4 | PUBLIC keeps PostgreSQL's default `CONNECT` and `TEMPORARY` on the database | (a) Revoke them in the bootstrap now; (b) in batch 8.1 | (b), with the hardening review |

## Consequences

- Hooks for part 2 and part 3: `core.provision_organisation` (the organisation chain's first event), `core.accept_invitation`, `core.change_membership` and `core.assign_workspace_admin` write no audit event yet; part 3 replaces them with `CREATE OR REPLACE` once `audit.event` and `audit.org_event` exist. `core.deactivation` (ADR 0010) is not built.
- Every later tenant table calls `core.db.rls.secure_tenant_table` in its own migration, and every definer function `core.db.definer.hand_to_definer`.
- B92 is met: the application connects as `cs_app`, which is neither superuser nor owner and cannot bypass row-level security; the tests connect as `cs_app` for every isolation check.
- psycopg and psycopg-binary are LGPL-3.0-only and join the lawyer's list (B12).

## Part 2a · Platform, network, KPI, analysis and approval tables

- **Status:** proposed with the batch 4.2 part 2a report, 9 Dec 2026. No package was added.
- **Scope:** the migration groups MVP-2 (without `audit.`), MVP-3, MVP-5, MVP-6 and MVP-7 of 07 §13 and 04 §6, in 20 short migrations, `mvp2_01` to `mvp7_02`. The groups follow 04 §6 with 07 §13's additions, so MVP-3 also holds `net.cell`, `net.cell_group` and `net.group_member`, and MVP-6 also holds `analysis.model_version`, `run`, `episode`, `issue` and `cause`.

### What was built

| Group | Tables | Functions |
| --- | --- | --- |
| MVP-2 | `core.job` (forced RLS, no policy, no `cs_app` grant), `core.idempotency`, `core.rate_limit` (no `workspace_id`, no RLS), `core.feature_flag`, `core.event_outbox` (monthly partitions on `created_at`) | `core.enqueue_job`, `core.enqueue_platform_job`, `core.insert_job` (internal, no grant), `core.claim_job`, `core.heartbeat_job`, `core.finish_job`, `core.sweep_jobs`, `core.workspace_ids_for_platform`, `core.job_status`, `core.me_flags`; `core.create_partitions`, `core.drop_expired_partitions` and `core.partition_allow_list` (internal), owned by `cs_owner` |
| MVP-3 | `net.site` (the source's columns: P27's minimal form), `net.cell` (with `sector`), `net.cell_group`, `net.group_member`, `kpi.definition` (`availability`, `version`) | — |
| MVP-5 | `kpi.cell_day` (monthly partitions on `period_start`), `kpi.group_day` (not partitioned), `kpi.baseline` | — |
| MVP-6 | `analysis.model_version`, `analysis.run`, `analysis.fault_signature`, `analysis.episode_group`, `analysis.episode` (with `group_id`), `analysis.issue`, `analysis.cause` (with `signature_id`) | — |
| MVP-7 | `workflow.approval` (status, content hash, nine subject types, reason code), `workflow.approver_group`, `workflow.approver_group_member`, `workflow.approver_assignment`, `workflow.complaint_rota` | — |

Every tenant table calls `secure_tenant_table`; the partitioned ones on the parent only. The catalogue-driven isolation test now covers 27 tables. `core/db/values.py` holds the closed value lists the CHECK constraints share.

### Decisions taken for the user (proposed)

1. Keys made inside definer functions use PostgreSQL 18's `uuidv7()` (part 1's decision 5); no part 2a function makes a key. Lock tokens use `gen_random_uuid()`, being secrets rather than keys (**inferred**).
2. `core.workspace` keeps both `data_region` and `region`.
3. `core.job` has row-level security enabled and forced with no `cs_app` policy and no `cs_app` grant; the isolation test passes for it with no exemption list.
4. PUBLIC's `CONNECT` and `TEMP` on the database are revoked in batch 8.1, not now.

### Inferred choices

1. **Tenant links are composite foreign keys** on (`workspace_id`, id), with a `UNIQUE (workspace_id, id)` on each referenced table, so a row can never point at another workspace's row (foreign-key checks bypass row-level security). Facts and baselines keep the source's rule of no foreign keys.
2. **Platform jobs belong to `cs_scheduler`.** `claim_job`, `heartbeat_job` and `finish_job` are granted to `cs_app` and `cs_scheduler`; a claim by `cs_scheduler` takes only jobs with no workspace, a claim by any other role only workspace jobs.
3. **Job values:** `max_attempts` is 3 for `send` and 5 for every other kind; the lock is dead after 90 s; `finish_job` retries after 1, 5, then 30 minutes with ±10 % jitter; a NULL outcome counts as a failure; `last_error` keeps 2,000 characters; a duplicate enqueue returns the existing job's ID; `job_status` reports `waiting`, `running`, `failed` or `done`, plus `created_at` as `queued_at` and `locked_at` as `started_at`. `core.job` gains `created_at` for the 30-day prune.
4. **`core.workspace_ids_for_platform` lists every workspace**, since no column marks one inactive yet.
5. **`core.idempotency` is hidden from `cs_support`**: a stored answer may hold a secret shown once (an integration key in V1).
6. **`core.feature_flag`:** `cs_app` may only read workspace flags under the tenant policy; organisation flags reach the API through `core.me_flags`. No function writes flags yet.
7. **`core.rate_limit`:** `cs_app` holds SELECT, INSERT, UPDATE and DELETE; it has no RLS, as 07b says.
8. **`core.event_outbox`:** `cs_app` holds SELECT and INSERT only; `resource_id` is text, since cells have integer keys; no foreign keys, like the facts.
9. **`analysis.run`:** the source's `status` column is named `state`, as 07b, the contract and the screens name it, with the contract's seven values; ADR 0010's day-or-scoped `kind` is the column `scope_kind`, because the source's `kind` (`daily`, `ad_hoc`, `verification`) stays; `started_by_message` has no foreign key until the mail tables exist (part 2b may add it).
10. **`analysis.episode_group`** adds `run_id`, `name` and `severity` to 07b's sketch, which the contract's Episode needs; **`analysis.cause`** and **`analysis.model_version`** follow the catalogue lines and the contract.
11. **`workflow.approval`:** the pending index is unique on (`workspace_id`, `subject_type`, `subject_id`), so another workspace cannot learn of a subject through a conflict; a CHECK keeps status, decision, decider and time consistent, and `reason_code` only on a rejection; `cs_app` cannot delete approvals.

### Proposed, for the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | Which partitions exist ahead | (a) `kpi.cell_day` 3 months back to 2 ahead, `core.event_outbox` this month to 2 ahead; (b) a default partition; (c) more months back for history loads | (a): a load older than 3 months fails until its partition is made, which is reversible by widening the allow-list |
| 2 | Retention the drop function uses | (a) the longest of each range: 5 years for daily facts, 1 month for the outbox; (b) each workspace's own choice (U12, not stored yet) | (a); the outbox's month is inferred (the replay window is 5 minutes, webhook retries 24 hours) |
| 3 | `kpi.group_day` partitioned or not (DM9 c) | (a) not partitioned, purged by DELETE, as 04b and 07 §4 say; (b) monthly partitions, as the retention table says | (a) |
| 4 | MVP-4 (`intake.source`, `kpi.column_map`, `intake.file`, `intake.load`, `intake.reject`) is in neither part 2a nor part 2b's list | (a) add it to part 2b; (b) a part 2c | (a) |

### Left for part 2b and part 3

- **Part 3** replaces `core.drop_expired_partitions` with `CREATE OR REPLACE` to write one `audit.platform_event` per drop and honour any hold; no hold table exists yet. It also builds `core.retry_job` (counted and audited), `core.grant_support` and `core.set_deactivation`.
- **Batch 4.4** needs a function to set a job's `step`, the prune functions (jobs after 30 days, idempotency after 24 hours, rate counters), the outbox's `NOTIFY` and the filtered page variant of `core.job_status`.
- The approvers' aggregate `version` of the contract's Approvers has no row yet; the workflow module chooses its root when it is built.
- `analysis.run` may gain `load_id` and `report_id` foreign keys once MVP-4 and MVP-9 exist.

## Part 2b · Intake, mail, reports, notes, agent and outbound tables

- **Status:** proposed with the batch 4.2 part 2b report, 9 Dec 2026. No package was added.
- **Scope:** the migration groups MVP-4, MVP-8, MVP-9, MVP-10, MVP-11 and MVP-12, following 04 §6 with 07 §13's additions and the ADR 0010 tables of 07b §1 that belong to these groups, in 17 short migrations, `mvp4_01` to `mvp12_03`, chained after `mvp7_02`. No V1 or V2 table, no `audit.` table and no checkpoint table (0007 B6, after the spike).

### What was built

| Group | Tables | Functions and other changes |
| --- | --- | --- |
| MVP-4 | `intake.source` (kind, matching rules, usual arrival, `expected_daily`, last test, pause, `version`), `kpi.column_map` (one row per source and version), `intake.file` (unique SHA-256 per workspace), `intake.load` (period, counts, health, column-map version, superseding load), `intake.reject` (row, column, reason code; identity key), `intake.source_health` | — |
| MVP-8 | `intake.mailbox` (display name rule of M6-Q7, state; hidden from `cs_support`), `intake.mail_thread` (no `case_id`, P8), `intake.mail_message` (nullable gate verdict, loop-guard headers), `intake.attachment`, `intake.hold`, `intake.sender_allowlist`, `intake.file_rule` | `source.mailbox_id` and `analysis.run.started_by_message` foreign keys; `intake.resolve_mailbox(text)` for `cs_app` |
| MVP-9 | `delivery.recipient_list`, `recipient_list_member`, `recipient_list_change` (one pending per list), `delivery.schedule`, `delivery.alert_rule`, `delivery.branding`, `delivery.report` (one status with failure stage, structure built once), `delivery.report_run` | — |
| MVP-10 | `ai.facts_packet` (issue or report), `ai.note` and `ai.note_version`, `ai.number_check`, `ai.label` (append-only), `ai.model_call` (hidden from `cs_support`), `ai.action` (versioned; `cs_app` may only retire) | — |
| MVP-11 | `agent.agent_run` (states of 07 §10, `waiting_on`, attempt unique with the message, parent and analysis runs, assignee), `agent.tool_call`, `agent.draft` (append-only, hidden from `cs_support`), `agent.setting`, `agent.release_rule` | — |
| MVP-12 | `delivery.outbound` (one row per address, typed links, organisation rows with no workspace), `delivery.suppression`, `delivery.notification` (each person reads and marks only their own), `delivery.notification_preference` | `delivery.record_org_outbound(uuid, text, text, text, uuid)` for `cs_scheduler`; `UNIQUE (organisation_id, id)` on `core.invitation` and `UNIQUE (workspace_id, id)` on `workflow.approval`, added so outbound links are composite |

The catalogue-driven isolation test now covers 64 tables. `core/db/values.py` gains the email types, autonomy levels, agent states and tools, draft kinds, hold reasons, report kinds and statuses, and notification kinds.

### Decisions taken for the user (proposed)

1. Partitions: `kpi.cell_day` from 3 months back to 2 ahead, `core.event_outbox` from this month to 2 ahead (part 2a's proposal 1, unchanged; no part 2b table is partitioned).
2. The drop function uses the longest retention of each range (part 2a's proposal 2, unchanged).
3. `kpi.group_day` is not partitioned (part 2a's proposal 3, unchanged).
4. Part 1's four decisions stand: `uuidv7()` inside definer functions (`delivery.record_org_outbound` uses it), both region columns, `core.job` with forced RLS and no `cs_app` grant, PUBLIC's `CONNECT` and `TEMP` revoked in 8.1.

### Inferred choices

1. **Groups are the union** of 04 §6 and 07 §13, as part 2a did: MVP-9 also holds `delivery.report`, MVP-10 also holds the facts packet, note, number check, label and model call. The ADR 0010 tables `intake.source_health`, `intake.hold`, `delivery.report_run` and `delivery.suppression` join their groups.
2. **DM9, source and column map:** the map points at its source, one row per version; the source has no back-link, since "the current map" is its latest version.
3. **`intake.mail_message.gate` is nullable** until the gate job sets it, so the hook can store a message before the gate runs; the source's DDL has it NOT NULL. `gated_at` and a `headers` object for the loop guard (M6-Q6) are added.
4. **Mailbox addresses are unique across workspaces** (on `lower(address)`), since an address must resolve to one workspace; `intake.resolve_mailbox` ignores a disconnected mailbox and accepts only `routing` mailboxes.
5. **A hold keeps every reason** (`reason_codes text[]`), as F7's contract lists several; 07b sketches one code.
6. **File rules keep the archive limits per row** with CellScribe's fixed defaults (2 levels, 50 files, ratio 100); `max_bytes` is at most 50 MB.
7. **Notes:** `ai.note` is the stable note, one per issue, with its current `version`; each written version (model, fallback or person) is a row of `ai.note_version` with its hash and the action versions it names (07b §2 left this open). A note row with no facts packet carries `none_reason`.
8. **`ai.action`** is keyed by (`id`, `version`); `cs_app` holds `SELECT, INSERT` and `UPDATE` on `retired_at` and `retired_by` only, so an edit must write a new version.
9. **`agent.agent_run.autonomy`** takes the contract's three levels; the source's `act` is left out. `ai.model_call.agent_run_id` has no foreign key, since ai sits left of agent in the module order.
10. **`delivery.outbound.organisation_id` is always set**, so the invitation link is checked on (`organisation_id`, `invitation_id`) and a workspace row's organisation must match its workspace. Organisation rows (no workspace) are readable by that organisation's admins through a second `SELECT` policy; only `delivery.record_org_outbound` writes them. One send per (agent run, address) and per (report, address).
11. **Notifications:** two restrictive policies keep `SELECT` and `UPDATE` to `user_id = core.current_user_id()`; `cs_support` has no read. Preferences stay workspace-scoped only, because the notify job reads them with no user.
12. **Hidden from `cs_support`:** `intake.mailbox` (credential reference), `ai.model_call` (prompt and output text), `agent.draft` (reply text to customers) and `delivery.notification` (personal).
13. **Write rights:** append-only for `cs_app` on `kpi.column_map`, `ai.note_version`, `ai.number_check`, `ai.label`, `agent.draft`, `delivery.report_run` and `delivery.suppression`; no `DELETE` on any table whose rows are history (sources, files, loads, messages, holds, reports, notes, runs, outbound, notifications); `intake.reject` keeps `DELETE` for its 90-day prune.
14. **`agent.setting`** defaults: confidence floor 70 (P79), budgets of 07 §10; `agent.release_rule` points at the setting row, so a workspace has rules only once it has settings.

### Proposed, for the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | The brief's list for MVP-9 and MVP-10 omitted `delivery.report` and four ai tables that 04 §6 names | (a) build the union, as done; (b) drop them to a later part | (a): `ai.facts_packet` and `agent.draft` need them, and part 2a read the groups the same way |
| 2 | Notes as stable row plus versions (inferred 7) | (a) `ai.note` + `ai.note_version`, as built; (b) one row per version in `ai.note` | (a): the contract's note keeps one ID across edits |
| 3 | Sending state of an organisation's email: the `send` job for it is a platform job, and `cs_scheduler` has no table grant | (a) a second platform function to mark it sent or failed, with the send job (batch 4.4 or the delivery module); (b) run that job as `cs_app` with an organisation-admin context | (a) |
| 4 | Pruning notifications after 30 days: the restrictive policy stops a worker with no user from deleting | (a) a platform prune function in batch 4.4, beside the job prune; (b) drop the restrictive policies | (a) |

### Left for part 3 and later

- **Part 3:** no part 2b function writes an audit event, and none in 07b §3 for these tables requires one. Every service write to the part 2b tables must be audited (07 §9) once `audit.event` exists, in particular the state changes of `intake.hold`, `intake.sender_allowlist`, `intake.file_rule`, `intake.source` pauses, `delivery.recipient_list_change`, `delivery.schedule` and `delivery.alert_rule` pauses, `delivery.branding`, `ai.action` versions and retirements, `ai.model_call` (each model call), `agent.agent_run` states, `agent.tool_call` (each tool call), `agent.draft`, `agent.setting` and `agent.release_rule` (J10 changes) and `delivery.outbound`.
- **Batch 4.4:** the organisation outbound state function and the notification prune (proposals 3 and 4), the purge of `ai.model_call` text after 90 days and of `intake.reject` after 90 days.
- `analysis.run` still has no `load_id` or `report_id` column; the report points at its run instead (`delivery.report.run_id`, `delivery.report_run`).

## Part 3 · The audit chain, the waiting functions and the whole-catalogue checks

- **Status:** proposed with the batch 4.2 part 3 report, 9 Dec 2026. No package was added.
- **Scope:** the audit items of MVP-2 (07 §9, §13; 0007 B4; 0009 C7; ADR 0010 R18), the 07b §3 functions part 2b left unbuilt, the audited replacements of part 1's and part 2a's hooks, and the catalogue, tamper and dry-run tests. Thirteen short migrations, `p3_01` to `p3_13`, chained after `mvp12_03`.

### What was built

| Migration | Adds |
| --- | --- |
| `p3_01` | `audit.link_hash` (one hash for all three chains), the shared trigger `audit.chain(scope column)`, `audit.refuse_change` |
| `p3_02` | `audit.event` (the source's columns, key (`workspace_id`, `seq`), not partitioned); `cs_app` SELECT and INSERT under the tenant policy, `cs_support` reads under a grant |
| `p3_03` | `audit.org_event` (with `ref_workspace_id`, `ref_seq`; read and written by the organisation's admins) and `audit.platform_event` (forced row-level security, no policy, no login grant) |
| `p3_04` | Internal appenders `audit.append_event`, `append_org_event`, `append_platform_event`; `audit.record` for `cs_support` |
| `p3_05` | `audit.verify_chain` (current workspace, `cs_app`), `audit.verify_org_chain` (organisation admins), `audit.verify_platform_chain` (`cs_scheduler`), each from an anchor (`after_seq`, `after_hash`), reporting rows read, the last position, the first break and its kind (`missing`, `link`, `hash`) |
| `p3_06` | `core.job.retries`; `core.retry_job` |
| `p3_07` | `core.grant_support`, `core.support_directory`, `core.audit_actor_names`; internal `core.is_workspace_admin` |
| `p3_08` | `core.deactivation`; `core.set_deactivation`; internal `core.active_elsewhere` |
| `p3_09` | `core.org_memberships` (with an optional workspace filter) and `core.org_memberships_counts` |
| `p3_10` | `core.invitation_preview`, `core.inviter_name` |
| `p3_11` | `CREATE OR REPLACE` of `core.provision_organisation` (the organisation chain's first event) and `core.accept_invitation` |
| `p3_12` | Internal `core.apply_membership`; `core.change_membership` and `core.assign_workspace_admin` replaced to call it |
| `p3_13` | Internal `core.held_workspaces`; `core.drop_expired_partitions` and `delivery.record_org_outbound` replaced |

Downgrades restore the earlier bodies from their own migrations (`core/db/history.earlier_function`). `core/db/audit.append_only` builds each chain table's triggers and grants. The database now holds 73 tables (65 with `workspace_id`) and 54 functions in the CellScribe schemas, 49 of them definers.

### Decisions taken for the user (proposed)

Part 2a's and part 2b's proposals stand unchanged: the partition horizons, the longest-retention drop, `kpi.group_day` not partitioned, `uuidv7()` inside definer functions, both region columns, forced row-level security on `core.job` with no `cs_app` policy, PUBLIC's `CONNECT` and `TEMP` revoked in 8.1, notes as a stable row plus versions, and the organisation-email state function and notification prune in 4.4.

### Inferred choices

1. **Append-only for every login** (corrected after the security review, M6). Beside the source's grant, each audit table has row triggers that refuse UPDATE and DELETE, a statement trigger that refuses TRUNCATE, and the owner's own UPDATE, DELETE and TRUNCATE are revoked, so no login and no routine migration can change a row. The owner is not held back: `cs_owner` can disable the triggers, grant itself the privileges back or drop the tables, and since it inherits `cs_definer` it could rewrite a chain and re-hash it. Only the external anchor and the daily digest of batch 4.4 defend against the owner and the superuser; they are a release requirement.
2. **The trigger sets `at`, `seq`, `prev_hash` and `hash`**, whatever the caller sends; it is a definer, so the chain does not depend on what `cs_app`'s read policy shows. The chain is serialised by a row lock on its `audit.chain_head` row (replaced the advisory lock after the security review, M2).
3. **`audit.record`** needs an active grant for the workspace in the setting, adds the grant's ID to the detail and moves `last_used_at` at most once a minute.
4. **Cross-scope events** (membership changes, admin assignments, support grants, member invitations accepted) go on the workspace chain with a reference row on the organisation chain naming (`workspace`, `seq`); organisation-admin invitations, provisioning, deactivation and organisation email go on the organisation chain alone. The reference has a composite foreign key to the workspace and none to the event, so an archived segment can leave.
5. **Support grants:** only a current workspace admin of the workspace in the setting grants; a new grant needs a reason (1 to 500 characters) and a grantee marked as support; NULL reason with an end extends (later end only), NULL end ends it; at most 7 days from now; a second active grant for the same person is `CS409`.
6. **Deactivation:** organisation admins only, never themselves; the person must belong to the organisation; `disabled_account` is set when no other active organisation remains; the `identity_sync` platform job is queued only when the account switch is needed. Phones are not revoked yet (no `field.device` until V1); enforcing the mark at sign-in and in the membership step is the API's, in 4.3.
7. **Retention hold:** a workspace with `settings.retention_hold = true` keeps every partition holding its rows; each drop records the partition, its parent, its row count and the workspaces whose rows it removed (meeting 0009 C8's wording on the platform chain).
8. **The platform chain** is read only through `audit.verify_platform_chain`, run by `cs_scheduler`.
9. **Retries are counted** in `core.job.retries`; the cleared `last_error` moves into the event's detail (500 characters).

### Proposed, for the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | The source hashes `concat_ws('\|', …)` of the fields, so a `\|` moved between `actor`, `action`, `target` and `detail` gives the same hash | (a) hash a JSON array of the same fields, as built; (b) the source's formula verbatim | (a): same fields, same SHA-256 chaining, no ambiguity; reversible while no chain exists |
| 2 | Audit of the part 2b writes (holds, allowlist, file rules, pauses, list changes, branding, actions, model calls, agent runs and tool calls, drafts, agent settings, outbound) | (a) the service writes its event in the same transaction, as 07 §9 says, and the database guarantees only writes with no service (definer functions, the organisation email); (b) row triggers on each table | (a): the smallest the sources allow; Phase 5's module reviews check each write |
| 3 | `audit.event` partitioning | (a) none until 50 million rows, as the source says; (b) yearly partitions now | (a) |
| 4 | Truncating a chain's tail cannot be seen from the chain alone | (a) the daily digest hash to the workspace admin (07 §9) and the last verified position kept by the verify job; (b) nothing more | (a), with the verify job in 4.4 |

### Catalogue comparison

Every MVP table of 04b and of 07b §1 exists, except: the V1 and V2 tables; the agent checkpoint tables (after the spike, 0007 B6); `workflow.case_item`, `case_issue`, `case_event` (P8, not created); and **`core.workspace_zone`** (07b §1, MVP · ADR 0010), which no part's list named. `ai.agent_run` and `ai.tool_call` are `agent.agent_run` and `agent.tool_call` (P22); `ai.note_version`, `intake.source_health`, `intake.hold`, `delivery.report_run` and `delivery.suppression` join the source's 41.

### Left for later

- `core.workspace_zone` and its history (J6), proposed for 4.3 beside the workspace settings.
- The `audit_verify` job, the chain summary with its anchor, the daily digest, and the archive of old segments (4.4 and later).
- The API maps `CS400`, `CS403`, `CS404`, `CS409` and `CS410` from the new functions; `42501` is the append-only refusal.

## Security review fixes

- **Status:** proposed with the fix report of the 4.2 security review (`reviews/4.2/security.md`), 9 Dec 2026. Ten migrations, `p3_14` to `p3_23`, chained after `p3_13`; `p3_02` and `p3_03` were edited in place for their downgrades only. No package was added.

| Finding | What changed |
| --- | --- |
| H1 | `core.is_deactivated` (internal). `is_member`, `is_workspace_admin`, `is_org_admin`, `is_in_organisation` and `shares_org_with` refuse a caller with an open mark in that organisation; `shares_org_with` still shows a marked person to the organisation's admins, who reactivate them. `core.set_deactivation` refuses an organisation admin (`CS409`), any self-change (`CS400`) and a person who is a workspace's last admin (`CS409 last-workspace-admin`, proposed; see below); it locks the organisation's workspaces then the user row, ends every current membership in the organisation through `core.end_org_memberships` (one `membership.ended` per workspace chain) and writes `person.deactivated` once on the organisation chain with the workspaces left. Reactivation restores no membership. `accept_invitation` refuses a marked person (`CS403`); `apply_membership` refuses a marked target (`CS409`) |
| H2 | `core.apply_membership` adds or changes a role only for a person with a current membership or an admin row in the same organisation (`CS404`), and never reopens an ended membership (`CS409 membership-ended`): a person returns only through a new invitation |
| M1 | `cs_app` keeps only a column-level SELECT on `core.invitation` without `token_hash`, and no INSERT or UPDATE. New definers `core.create_invitation(organisation, workspace, role, email) → (invitation_id, token)`, `core.withdraw_invitation(id)` and `core.reissue_invitation_token(id) → token`, for an organisation admin or a workspace admin of the workspace in the setting (internal `can_manage_invitation`, `open_invitation`, `audit_invitation`, `new_invitation_token`). They set `invited_by` to the session's user and `expires_at` to 7 days (P45), never write `accepted_*`, return the raw token once and store only its SHA-256. Withdrawal clears the hash. Events `invitation.created`, `.reissued`, `.withdrawn` go on the workspace chain with an organisation reference, or on the organisation chain alone for an organisation-admin invitation. `core.accept_invitation(text)` and `core.invitation_preview(text)` replace the `bytea` versions and hash the raw token inside: `sha256(convert_to(token, 'UTF8'))`. The token is 64 hex characters from two `gen_random_uuid()` (244 random bits; no pgcrypto) |
| M2 | `audit.chain_head (kind, scope, seq, hash, at)`, forced row-level security with no policy, written only by `cs_definer` (the owner keeps INSERT and UPDATE through `cs_definer`; DELETE and TRUNCATE revoked). The chain trigger creates the head on first use (`ON CONFLICT DO NOTHING`), locks it `FOR UPDATE`, reads the previous position and hash from it and moves it. `core.grant_support` locks the workspace row in place of its advisory lock; `set_deactivation` locks rows as above. No login holds UPDATE on any locked row, so none can block them. The partition functions keep their advisory lock (only `cs_scheduler` and `cs_owner` run them) |
| M3 | `invitation_preview` returns `inviter_name`; `core.inviter_name(id)` answers only for the workspace in the setting or the organisation's admins |
| M4 | `core.set_support_user` writes `support.marked` or `support.unmarked` on the platform chain and returns false when nothing changes |
| M5 | `audit.check_link` (internal), called by the chain trigger on all three chains: the actor must be the session's user, `system` when none is set, or `agent:<uuid>` (`42501`); an organisation row's `ref_seq` must exist on the referenced workspace chain (`23503`). `audit.append_platform_event` now uses the session's user too. `core.audit_actor_names` resolves only members (current or past) of the workspace, grantees of a support grant there, and the organisation's admins |
| M6 | The downgrades of `p3_02`, `p3_03` and `p3_14` raise `55000 audit-chain-not-empty: <table>` when a chain holds rows (checked as `cs_definer`, which bypasses row-level security); `p3_14`'s upgrade also refuses existing rows, since the hash form changed. Inferred choice 1 of part 3 is corrected above |
| L1 | Hash form version 1, below. `at` is stamped after the head lock, as `greatest(clock_timestamp(), head.at)`, so it never goes backwards along a chain. The verify functions also compare the head with the last row read and report `head` when the tail was cut |
| L2 | `cs_app` holds INSERT on every column but the identity key of `net.cell`, `intake.reject` and `core.event_outbox` (and UPDATE likewise on `net.cell`), so `OVERRIDING SYSTEM VALUE` is refused; these are the only tenant tables with identity keys `cs_app` could write (`core.job` has no grant). A catalogue test fails if any tenant table's identity column becomes writable. `core.user_id_for_subject` turns a taken email into a generic `CS409 account-conflict` |
| L3 | A unit test fails on `SET [LOCAL] app.` anywhere in the package; the pool reset stays in 4.3 |
| L4 | The bootstrap sends a SCRAM-SHA-256 verifier made by libpq (`pgconn.encrypt_password`) as a quoted literal and refuses anything else |

**Canonical hash form, version 1.** `hash = sha256(prev_hash || utf8(t))`, where `t` is PostgreSQL's `jsonb` text of the array `[1, kind, scope, seq, at, actor, action, target, detail, ref]`: `kind` is `event`, `org_event` or `platform_event`; `scope` is the workspace or organisation UUID in lower-case text, or `platform`; `at` is UTC as `YYYY-MM-DDTHH:MI:SS.ffffff` with no zone; `ref` is `<workspace uuid>#<seq>` or null. The first `prev_hash` is the single byte `00`. The `jsonb` text form is: `, ` between items and `: ` after keys; object keys ordered by byte length, then bytes, last duplicate wins; strings escape `"`, `\`, `\b`, `\f`, `\n`, `\r`, `\t` and other characters below U+0020 as `\u00xx` (lower-case hex), all else raw UTF-8; numbers as PostgreSQL's `numeric` text in plain notation (`1.50` stays `1.50`, `1e2` becomes `100`). A fixed text layout would still have to serialise `detail`, so the `jsonb` form was kept; `tests/integration/audit_hash.py` reproduces it in Python and matches every row of a generated chain.

**Row audit of security and configuration tables** (`audit.row_change`, `core/db/audit.ROW_AUDITED`, the reviewer's condition on part 3's proposal 2). An AFTER row trigger writes `<schema.table>.insert|update|delete` on the workspace chain, target `<schema.table>:<key>` and detail `{"columns": [changed column names]}`, as the session's actor: `intake.sender_allowlist`, `intake.file_rule`, `intake.mailbox`, `intake.source`, `agent.setting`, `agent.release_rule`, `delivery.recipient_list`, `delivery.recipient_list_member` (keyed by list, the address being personal), `delivery.recipient_list_change`, `delivery.branding`, `delivery.schedule`, `delivery.alert_rule`, `workflow.approval`, `workflow.approver_group`, `workflow.approver_group_member`, `workflow.approver_assignment`, `workflow.complaint_rota`. The services still write their own, richer events; the trigger closes the gap a missed call would leave. A later table joins through a new migration and the list.

**Proposed, for the user**

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | Deactivating a workspace's last admin (J3, I2-Q4) | (a) refuse with `CS409 last-workspace-admin`, as built; (b) end the membership and leave the workspace with no admin until an organisation admin assigns one | (a), consistent with the membership rule |
| 2 | Who issues the first admin's token: the `send` job has no user and `reissue_invitation_token` needs an admin | (a) a platform function for `cs_scheduler`, only for an organisation-admin invitation with no token yet, built with the send job in 4.4; (b) provisioning makes the token and hands it to the operator, who sends it | (a) |
| 3 | `set_support_user` now returns false when the mark does not change | (a) keep; (b) return true for any existing user | (a) |

## Also in batch 4.2 · CI and the contract

- **CI job `api` (P276, accepted 8 Dec 2026).** `.github/workflows/ci.yml` gains a job that installs uv 0.13.13 through `astral-sh/setup-uv` v10.4.2 (published 3 Dec 2026, pinned to commit `36300bab3f61b84e19f32b6bd26b7897f3c7e951`, MIT), then runs `uv sync --locked`, ruff, mypy, `pytest` (database tests included, on the runner's Docker) and a compose file check with dummy values. It has not run yet: its first run is the first push. The database tests pull the pinned PostgreSQL image from Docker Hub, which may meet pull limits on shared runners.
- **Contract (P279, accepted 8 Dec 2026).** `internal` ("Something went wrong", 500) joined the shared `ServerError` response in `packages/contracts`; the health path stays outside. Follow-ups B97 and B98.

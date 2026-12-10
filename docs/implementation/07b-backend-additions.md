# Backend additions

Step 1B · 19 Nov 2026 · part 2 of 2. What the build adds to the source's schema and rules: the inferred tables, the changes to source tables, the definer functions, the capability registry and, from ADR 0010, retention entries. Part 1 is [07-backend-architecture.md](07-backend-architecture.md); "07 · 17" below is its section 17.

- Source keys and labels as in part 1. Every table in section 1 is **inferred**: an MVP screen or an accepted decision needs it, and the source's catalogue lacks it [04 · 9.3; P28]. "Inferred, ADR 0009" marks what ADR 0009 implies.
- Columns are sketches; each module's migration fixes them [U8]. Unless a row says otherwise, a table carries `workspace_id`, a UUIDv7 key made by the application, forced row-level security and the tenant policy [DID · Schemas and keys; Tenant isolation].
- `version` is the integer column behind `If-Match` [0007 · B8].
- **ADR 0010** (accepted 20 Nov 2026) adds the rows and changes marked "(ADR 0010)", each with the memo ID that names it; section 5 holds its retention entries.

## 1. Inferred tables

Small tables in the owning modules for anything with rows or history; plain options stay in `core.workspace.settings` [P28].

| Table | Owner, and why | Holds | Key columns (sketch) | Scope | Release | Needed by |
| --- | --- | --- | --- | --- | --- | --- |
| `core.support_grant` | `core/`: B4 places it in `core`, and the support policies read it | Time-limited, read-only support access | `id`, `workspace_id`, `grantee_id`, `granted_by`, `reason`, `starts_at`, `ends_at` (24 hours by default, 7 days at most, renewable by the admin: P32), `revoked_at`, `revoked_by`; `last_used_at`, written at most once a minute; a renewal moves `ends_at` and is audited with both ends (ADR 0010; J21-Q6) | Tenant; `cs_support` reads it only through `core.support_active` | MVP · inferred | J21 [0007 · B4; INV · J21] |
| `core.event_outbox` | `core/`: `/events` belongs to `core/` [0007 · B10] | One row per change, for the stream, replay and webhooks | `id` bigint identity, `workspace_id` NOT NULL, `created_at`, `xact_id xid8 DEFAULT pg_current_xact_id()`, `type`, `resource_type`, `resource_id`, `version`; key (`id`, `created_at`); monthly partitions; a nullable `user_id` for per-user events such as `notification.read` (inferred, ADR 0010; O3-Q5) | Tenant | MVP · inferred | E5, O3 and every live view [0007 · B7] |
| `core.invitation` | `core/`: it ends as a `core.membership` row for a `core.app_user` [P24] | An invitation and its state | `id`, `workspace_id`, `email`, `role`, `invited_by`, `token_hash`, `created_at` (when it was sent, B6; 1C), `expires_at`, `accepted_at`, `accepted_user_id`, `revoked_at`. `kind` (member or organisation admin), with `workspace_id` and `role` nullable by kind; acceptance is audited on the organisation chain; the `send` job makes a fresh token and keeps only its hash (ADR 0010; M1-Q2, M1-Q3) | Tenant; an organisation-admin invitation is organisation-level (ADR 0010) | MVP · inferred | A2, B6, J3, O12, M1 [04 · 9.3; 0007 · B9] |
| `core.rate_limit` | `core/`: the request pipeline counts for every route | Request counters per window | `bucket` (`user:<id>`, `key:<id>`, `sender:<hash>`, `workspace:<id>`), `window_start`, `count`; key (`bucket`, `window_start`) | Not tenant-scoped: counts only, no content, so no row-level security; pruned hourly | MVP · inferred | 429 answers; mail limits per sender and per workspace [DID · Stores; Conventions; ARCH · Email threats] |
| `audit.org_event` | `core/`: it owns the `audit` schema [P24]; named by [0009 · C7] | The organisation-level audit chain, one per organisation | `organisation_id`, `seq`, `at`, `actor`, `action`, `target`, `detail jsonb`, `workspace_ref` (the workspace event a cross-scope action points at), `prev_hash`, `hash`; key (`organisation_id`, `seq`); a chain trigger per organisation, like `audit.chain()` | Organisation-level: the organisation's admins read it; `cs_app` selects and inserts, never updates or deletes | MVP · inferred, ADR 0009 | B2, B3, I1, I2, J3; provisioning writes its first event [0009 · C7] |
| `intake.sender_allowlist` | intake: it runs the email gate [ARCH · Modules inside the codebase] | Allowed senders, by address or domain | `id`, `workspace_id`, `pattern`, `added_by`, `added_at`, `note` | Tenant | MVP · inferred | J10; F7 "add the sender to the allowlist" [INV · J10, F7] |
| `intake.file_rule` | intake: as above | Allowed attachment types and their limits | `workspace_id`, `media_type`, `max_bytes`, `max_zip_depth`, `max_files`, `max_ratio`; key (`workspace_id`, `media_type`); `version`, for J10's own form (ADR 0010; J10-Q4) | Tenant | MVP · inferred | J10 [INV · J10; ARCH · Email threats] |
| `analysis.fault_signature` | analysis: fault signatures are an analysis function [PLAN · Functionality map] | The multi-KPI rules | `id`, `workspace_id`, `family` (capacity, interference, coverage, mobility, accessibility, retainability, transport, power), `code`, `name`, `rule jsonb` (KPI slots read, conditions), `retired_at`, `version` | Tenant | MVP · inferred; the real list waits for backlog B14 [N15] | D7, D4 [INV · D4, D7] |
| `analysis.episode_group` | analysis: it owns episodes [ARCH · Modules inside the codebase] | A network-wide drop: cell episodes folded into one | `id`, `workspace_id`, `started_on`, `ended_on`, `cell_count`, `impact`, `cause_code`; episodes point at it | Tenant | MVP · inferred | E6 and the reply's "network-wide episodes"; D3 in V1 [DM4; PLAN · Reply format] |
| `ai.action` | ai: the plan puts the approved action library in the AI module [PLAN · Functionality map] | Approved actions per cause, with parameter hints | `id`, `workspace_id`, `cause_code`, `title`, `owner` and `reference` (D4's "Transport team · procedure TR-07"; 1C), `hints jsonb`, `written_by`, `retired_at`, `version`. Versioned, never edited in place: an edit writes a new version, and a note keeps the version it named (ADR 0010; J13-Q4) | Tenant | MVP · inferred | J13, D4 and the reply's "Action" [INV · J13; PLAN · Reply format] |
| `workflow.approver_assignment` | workflow: it owns approvals [03 · 3] | Named approvers per item type | `id`, `workspace_id`, `subject_type`, `user_id`, `position`; unique (`workspace_id`, `subject_type`, `user_id`). Adds `group_id` → `workflow.approver_group`, with exactly one of `user_id` and `group_id` set; a type's approvers form a pool, and with nobody named M8 goes to the fallback approvers (ADR 0010; E7-Q3, J10-Q5) | Tenant | MVP · inferred | J10, E7, M8 [N3] |
| `delivery.recipient_list_member` | delivery: it owns recipient lists [ARCH · Modules inside the codebase] | The addresses on a list | `list_id`, `workspace_id`, `address`, `name`, `added_at`; key (`list_id`, `address`); a change raises the list's `version` [0007 · B8] | Tenant | MVP · inferred | J11, O10 [INV · J11] |
| `delivery.recipient_list_change` | delivery: as above | A proposed change to a list, waiting for another admin | `id`, `workspace_id`, `list_id`, `proposed_by`, `base_version`, `change jsonb` (adds, removes, rename), `content_hash`, `state` (pending, applied, rejected, expired, withdrawn: the author may withdraw a waiting change, P80) | Tenant | MVP · inferred | J11; the subject of `recipient_list_change` [0007 · B5; N12] |
| `delivery.schedule` | delivery: it owns reports, schedules and alerts [03 · 3] | Report schedules | `id`, `workspace_id`, `name`, `cadence` (daily, weekly, monthly), `at_local`, `weekday`, `month_day`, `scope jsonb` (groups, KPI slots), `recipient_list_id`, `formats` (xlsx, pdf), `paused_at`, `paused_by`, `pdf_theme` (J12; 1C), `next_due_at`, `version`; `waits_for` (the source IDs it waits for) and `wait_minutes`, 90 by default, 0 to 360 (ADR 0010; E4-Q3) | Tenant | MVP · inferred | J12, O10, M4 [INV · J12; ARCH · Runtime services] |
| `delivery.alert_rule` | delivery: as above | Alerts when a group crosses a limit | `id`, `workspace_id`, `group_id`, `slot`, `operator`, `threshold`, `recipient_list_id`, `paused_at`, `paused_by` (J12; 1C), `last_fired_at`, `version`; `state` (`inside` or `past`), so it fires only on a crossing and a day with no figure changes nothing; a group has no figure when fewer than 50 % of its cells report (ADR 0010; M5-Q3, M5-Q5) | Tenant | MVP · inferred | J12, M5 [INV · J12; DM6] |
| `delivery.notification` | delivery: it owns outbound messages and channels [ARCH · Modules inside the codebase] | In-app notifications per person | `id`, `workspace_id`, `user_id`, `kind`, `resource_type`, `resource_id`, `created_at`, `read_at`. Written by `notify`, an opt-out included, and composed at read time through each owner's read check; kept 30 days (ADR 0010; O3-Q4, O3-Q6) | Tenant; reads also need `user_id = core.current_user_id()` (inferred) | MVP · inferred | O3 [INV · O3] |
| `delivery.notification_preference` | delivery: as above | Which events reach a person, and how | `workspace_id`, `user_id`, `event_kind`, `channel` (email; chat in V1), `enabled`; key on the first four | Tenant, per workspace, picked on J2 with a Select (ADR 0010; J2-Q1) | MVP · inferred | J2 [INV · J2] |
| `delivery.branding` | delivery: MVP branding appears on the reports and emails delivery builds [INV · J20] | The operator's name and logo | `workspace_id` (key), `display_name`, `logo_key` (the re-encoded master, at most 512 px high), `logo_mail_key` (an inline PNG, 80 px high, at most 20 KB) (ADR 0010; J20-Q5, E-A3), `version`; V2 adds colours, sender name and domain [DID · White-label; I11] | Tenant | MVP · inferred | J20, G2, M4 [INV · J20] |
| `agent.setting` | agent: it owns release rules and autonomy [03 · 3; MP · 5] | One row per workspace; the root of the J10 aggregate | `workspace_id` (key), `confidence_floor`, `autonomy` (observe or advise in the MVP), `max_tool_calls` 12, `max_tokens_in` 30,000, `max_tokens_out` 4,000, `max_seconds` 600, `link_allowlist`, `inside_domains` (J10's domain list: an address is inside only when its domain is on it, and an empty list means outside) (ADR 0010; M6-Q8), `version` | Tenant | MVP · inferred | J10, M7 [INV · J10; ARCH · Agent design] |
| `agent.release_rule` | agent: as above | The release rule per email type | `workspace_id`, `email_type` (the seven), `rule` (send, approve, hand_over, quarantine), `reviewer_first`, `recipient_list_id` (the daily reply's approved internal list, N1; J10, 1C); key (`workspace_id`, `email_type`); a change raises `agent.setting.version` | Tenant | MVP · inferred | J10, F5 [S4; N1] |
| `agent.draft` | agent: named by [0007 · B5] | A typed, versioned draft of a reply, ticket or change | `id`, `workspace_id`, `run_id`, `draft_version`, `kind` (reply, complaint_reply, external_reply; ticket in V1; change_draft in V2), `recipient_list_ids`, `subject`, `body jsonb`, `facts_packet_id`, `content_hash`, `written_by` (the agent or a user), `created_at`; unique (`run_id`, `draft_version`) | Tenant | MVP · inferred | F5, F8, E7; O6 in V1 [0007 · B5] |
| Checkpoint tables | agent: named by [0007 · B6] | The graph's checkpoints, provisional until the spike | The pinned library version's own tables (today `checkpoints`, `checkpoint_blobs`, `checkpoint_writes` and a migrations table, to confirm in backlog B17), each with `workspace_id NOT NULL DEFAULT core.current_workspace()` | Tenant; deleted a set number of days after the run ends | MVP · inferred | Resumable runs and approval pauses [ARCH · Key decisions 8; 0007 · B6] |
| `core.workspace_zone` (ADR 0010) | `core/`: it owns the workspace | The workspace's time zone history | `workspace_id`, `time_zone`, `effective_on` (the next local midnight after a change), `set_by`, `set_at`; key (`workspace_id`, `effective_on`) | Tenant | MVP · ADR 0010 | J6; loads stamp each day in the zone then in force and never recompute it; the transition day is partial and left out of baselines [0010 · J6-Q6] |
| `core.deactivation` (ADR 0010) | `core/`: it owns users and memberships | The authority for a person's deactivation in an organisation | `organisation_id`, `user_id`, `deactivated_at`, `deactivated_by`, `disabled_account` (whether this mark turned the Keycloak account off), `reactivated_at`; key (`organisation_id`, `user_id`) | Organisation-level: written only through `core.set_deactivation` | MVP · ADR 0010 | J3 "Deactivate" and "Reactivate"; the Keycloak switch follows as a retried job [0010 · R9; J3-Q5] |
| `audit.platform_event` (ADR 0010) | `core/`: it owns the `audit` schema | The platform chain, for events of no single workspace or organisation | `seq`, `at`, `actor`, `action`, `target`, `detail jsonb`, `prev_hash`, `hash`; key (`seq`); a chain trigger like `audit.chain()` | Platform: no grant to `cs_app`; written only by the partition functions (inferred) | MVP · ADR 0010 | Partition drops, one event each [0010 · R18; 07 §17 item 3] |
| `intake.hold` (ADR 0010) | intake: it runs the gate and quarantine | A held email, at the gate or after sorting | `id`, `workspace_id`, `message_id`, `stage` (`gate`, `sorting`), `reason_code`, `held_at`, `released_by`, `released_at`, `deleted_by`, `deleted_at` | Tenant | MVP · ADR 0010 | F7, M9; the hold's stage is a detail, the message's states stay fixed [0010 · R13; F7-Q5] |
| `intake.source_health` (ADR 0010) | intake: E4's loads and health are intake's | The stored data-health row per source and day | `workspace_id`, `source_id`, `day`, `score`, `parts jsonb`, `computed_at`; key (`workspace_id`, `source_id`, `day`); recomputed when a load finishes | Tenant | MVP · ADR 0010 | E4, J21; a run records the score it used [0010 · E4-Q2; R12] |
| `workflow.approver_group`, `workflow.approver_group_member` (ADR 0010) | workflow: it owns approvals | A named approver group, a team, and its members | Group: `id`, `workspace_id`, `name`, `version`. Member: `group_id`, `workspace_id`, `user_id`; key (`group_id`, `user_id`) | Tenant | MVP · ADR 0010 | J10, E7 ("Waiting for" names the group), M8 [0010 · E7-Q3] |
| `workflow.complaint_rota` (ADR 0010) | workflow: it owns approvals and the complaint turn | The care agents who take complaints in turn | `workspace_id`, `user_id`, `position`, `last_assigned_at`; key (`workspace_id`, `user_id`) | Tenant | MVP · ADR 0010 | J10, F8; P67's turn sets `agent.agent_run.assignee_id` [0010 · J10-Q4] |
| `delivery.report_run` (ADR 0010) | delivery: it owns reports | The analysis runs a report read, for reports other than the daily one | `workspace_id`, `report_id`, `run_id`; key (`report_id`, `run_id`) | Tenant | MVP · ADR 0010 (proposed in the memo) | G1, G2 [0010 · G1-Q1] |
| `delivery.suppression` (ADR 0010) | delivery: it owns outbound mail | Addresses that bounced hard, per workspace | `workspace_id`, `address`, `reason`, `outbound_id`, `added_at`; key (`workspace_id`, `address`) | Tenant: bounce suppression is workspace-scoped | MVP · ADR 0010 | M1, M4 to M10 [0010 · R25; E-A4] |
| `field.enrolment_code` (ADR 0010) | field: it owns devices | A one-time code issued on J16 for a named field engineer | `id`, `workspace_id`, `user_id`, `code_hash` (a code of at least 40 bits), `issued_by`, `issued_at`, `expires_at`, `used_at` | Tenant; read before a workspace is set only through `field.enrolment_code_lookup` | V1 · inferred, ADR 0010 | J16, K1 [0010 · FA-17] |
| `field.test_point` (ADR 0010) | field: it owns visits and their plans | Where a visit's tests are run | `id`, `workspace_id`, `site_id`, `sector`, `latitude`, `longitude`, `label`, `position`; one point per sector at 200 m plus one at the site, at most 12; a result matches a point within 50 m | Tenant | V1 · ADR 0010 | K13, K3, K5, K7; the distances wait for the pilot's radio team (B38) [0010 · K13-Q7; G8] |

## 2. Changes to source tables

| Table | Change | Source |
| --- | --- | --- |
| `core.app_user` | Add `issuer`; `UNIQUE (issuer, subject)` replaces the unique `idp_subject`, which keeps the `sub` claim. Keep `email_verified` from the token at each sign-in, so `core.accept_invitation` can check it (inferred) | [0007 · B9; 0009 · C4] |
| `core.app_user` (support) | Add the support mark, `is_support boolean NOT NULL DEFAULT false`, set only by `cs_operator` through a provisioning function. The database refuses a membership for a support user, and the mark for a user who holds a membership (inferred, ADR 0009) | [0009 · C11, C17b] |
| `core.membership` | Add `ended_at`: memberships are ended, never deleted, so names stay in approvals, the audit log and history; an ended membership grants nothing. `cs_app` only reads it; writes go through definer functions (inferred, ADR 0009). Add `version`, for I2's role change with `If-Match` (inferred, 1C) | [0009 · C1b, C5; 0007 · B8] |
| `core.organisation` | Add `kind` (operator or MSP) and `country`, which B2 collects, and `version`, for B2's `If-Match` (1C) | Inferred [INV · B2; 01 · 5.2; 0007 · B8] |
| `core.workspace` | Add `version`, for workspace settings changed with `If-Match`; `operator_name` and `region`, which B3 writes and J6 shows; the data-health threshold and the stale limit sit in `settings` [P28] (inferred, 1C). The zone keeps a history in `core.workspace_zone` (section 1); a change takes effect at the next local midnight (ADR 0010; J6-Q6) | [0007 · B8; INV · B3, J6; 0010 · J6-Q6] |
| `core.job` | No row-level security and no grant to `cs_app`. Add `lock_token uuid` and `step text` (the step F4 and E5 show); the heartbeat moves `locked_at`, every 30 s, and a job silent for 90 s is dead (ADR 0010, Values); `attempts` allows 3 for sends and 5 for internal jobs. `dedupe_key` starts with the workspace ID, or with `platform` | [0007 · B1; DM9; INV · F4, E5] |
| `core.idempotency` (no DDL) | Sketch: `workspace_id`, `key`, `user_id`, `request_hash`, `status`, `body`, `created_at`; key (`workspace_id`, `key`); kept 24 hours | Inferred [DID · Conventions; U8] |
| `core.feature_flag` (no DDL) | Sketch: `scope` (organisation or workspace), `organisation_id`, `workspace_id`, `name`, `enabled`, `set_by`, `set_at`. A CHECK that exactly one of the two IDs is set, the one `scope` names (inferred, ADR 0009); unique (`organisation_id`, `name`) and (`workspace_id`, `name`); no row means the release tier's default | Inferred [0007 · F4; 0009 · C12; U8] |
| `kpi.definition` | `agg` gains `availability`; `min` stays, as the DDL has it; add `version` | [U9; DM9; 0007 · B8] |
| `analysis.episode` | Add `group_id` → `analysis.episode_group` | Inferred [DM4] |
| `analysis.cause` (no DDL) | Carries `signature_id` → `analysis.fault_signature`, so D4 shows the rule that fired and D7 counts it | Inferred [INV · D4, D7] |
| `ai.note` (no DDL) | Carries `version`; whether each edit is its own row or a child row is fixed with its migration. Keeps each named action with its version (ADR 0010; J13-Q4) | [0007 · B8; DID · Rules the model enforces; U8] |
| `workflow.approval` | Add `status` (pending, decided, expired), with a partial unique index on (`subject_type`, `subject_id`) while pending; add `content_hash`, `requested_by`, `expires_at`. `subject_type` becomes `note`, `reply`, `complaint_reply`, `external_reply`, `report`, `compliance_pack`, `ticket`, `change_draft`, `recipient_list_change`; `decision` keeps `approved`, `edited`, `rejected`. A rejection also keeps `reason_code` beside the source's `comment`, checked against the subject's catalogue; `reason_label` is returned from the code (ADR 0010; O7-Q3) | [0007 · B5; N12; 0010 · O7-Q3] |
| `ai.agent_run`, `ai.tool_call` | Move to schema `agent` as `agent.agent_run` and `agent.tool_call`. The run adds `assignee_id`, for complaints assigned to a care agent, set from `workflow.complaint_rota` (ADR 0010; J10-Q4). It also adds `attempt`, unique with the message, `analysis_run_id` (nullable) and `parent_run_id`, for the answer to M7 (ADR 0010; F3-Q2, F3-Q3, M7-Q5) | [P22]; the assignee is inferred [INV · F8] |
| `agent.agent_run` (states) | `state` starts at `classifying`: received and gating stay on `intake.mail_message`, whose gate verdict the source already has. `awaiting_approval` becomes `waiting`, with `waiting_on` (`approval` or `jobs`); add `failed` and `needs_attention`, where a failed or timed-out child job moves the run (inferred, ADR 0009). `waiting_on` also names the care agent's turn on a complaint (ADR 0010; F8-Q6) | [0009 · C10; D1; 0010 · R13] |
| `intake.mail_thread` | Drop `case_id` | [P8] |
| `intake.mail_message` | The gate verdict stays as written; a release or deletion from quarantine is recorded on `intake.hold` (section 1), which replaces the `released_by` and `released_at` proposed here in 1C (ADR 0010; F7-Q5) | Inferred [INV · F7; 0010 · F7-Q5] |
| `intake.source` (no DDL) | Carries the usual arrival time, for the 30-minute-late alert. Adds `mailbox_id` → `intake.mailbox` (`GET /sources` embeds the address and status, never a credential), `expected_daily`, and the saved map's last test result (ADR 0010; J7-Q5, E4-Q3, J7-Q6) | Inferred [ARCH · Operations; INV · J21; 0010 · J7-Q5] |
| `delivery.recipient_list` (no DDL) | Carries `kind` (internal or external) and `version`, the root of the list aggregate | [INV · J11; 0007 · B8] |
| `delivery.report` (no DDL) | Carries its own `kind` (daily, weekly, monthly, on demand; compliance pack and verification in V1) and its period. Adds one `status` (`generating`, `built`, `waiting_for_approval`, `sent`, `failed`) with `failure { stage, at, reason }`, `run_id` for a daily report, and the structured report built once, immutable and schema-versioned, which every rendering reads (ADR 0010; G1-Q1, G2-Q5) | [N16; INV · G1; 0010 · R12] |
| `workflow.change`, `field.visit` (V1) | Drop the case links: a change is registered on its own, and a visit links to a change only | [P8] |
| `workflow.case_item`, `case_issue`, `case_event` | Not created | [P8] |
| `net.site` | Created in the MVP in a minimal form; the same upload carries group membership | [P27; N5] |
| `net.cell` | Add `sector`, which P27's upload carries and D4 shows ("site 0412, sector 2"). From V1, optional `eci` (LTE) or `nci` (NR) and `arfcn` from the site upload, with `pci`, already in the DDL, filled by it too; the phone matches cells offline, and samples keep raw identities (ADR 0010; P127) | Inferred, 1C [INV · D4; P27; 0010 · K4-Q3] |
| `kpi.cell_hour` | Created in V1 | [DM2] |
| `analysis.run` (ADR 0010) | Adds `kind` (`day` or `scoped`): only a `day` run supersedes, and one issue counts per day, cell and KPI, the latest finished run winning; a request makes one run per day, at most 31. Adds `started_by`, the starting message's ID and the data-health score it used. `state` gains `stopping` and `cancelled`, and `failed` names its step; the read's `steps[]` comes from the run's jobs | [0010 · E2-Q1, E2-Q2, E1-Q2, E5-Q1, E4-Q2] |
| `kpi.column_map` (no DDL; ADR 0010) | One map per source, pointing at it, versioned; a change makes a new version from the next load, and `map_recompute` recomputes that KPI's rollups and baselines from stored inputs, while finished runs, issues, notes and sent reports never change | [0010 · J8-Q5, J8-Q7; DM9] |
| `intake.mailbox` (ADR 0010) | Adds `display_name`: at most 64 characters, with no control characters, quotes, angle brackets or address-like text. Its address on the hosted domain carries a random part | [0010 · M6-Q7; 07 §17 item 8] |
| `delivery.outbound` (no DDL; ADR 0010) | One row per address. Adds `template`, `address` and typed nullable links, `invitation_id`, `alert_rule_id` and `approval_id`, beside the report and agent run links. `workspace_id` may be null when `organisation_id` is set, for an organisation's email, written through `delivery.record_org_outbound` and visible to that organisation's admins | [0010 · R14, R25; E-A2, E-A4, E-A5] |
| `ai.label` (no DDL; ADR 0010) | Labels are added, never edited; the latest per person counts. A verdict of "Not sure yet" is its own value, left out of retraining with any item people disagree on (P122); `note`, at most 500 characters, never enters training | [0010 · O8-Q4] |
| `workflow.change` (V1; ADR 0010) | Adds `planned_at` and `status` (`planned`, `done`, `cancelled`); `done_at` becomes nullable and is set exactly when done. Deviation D9 (P128) | [0010 · K7-Q3; P128] |
| `field.device` (V1; ADR 0010) | Adds a nullable `public_key`, reserved; the token lives 180 days from enrolment and 30 days idle, measured by `last_used_at`, with no rotation; re-enrolment after expiry reuses the row | [0010 · FA-8] |
| `field.session` (V1; ADR 0010) | Carries `visit_id` and a `phase`; an arriving session is `receiving`, then `complete` when its counts match | [0010 · K14-Q5, K13-Q9; R22] |
| `field.test_result`, `workflow.verification` (V1; ADR 0010) | A result matches a test point within 50 m; retests append, and the latest valid result per point and phase counts. A verdict records the result IDs it used | [0010 · K13-Q7, K14-Q5] |

## 3. Definer functions

Each function below is owned by `cs_definer`, except the two partition functions, which `cs_owner` owns [0009 · C8]. Each sets `search_path`, has EXECUTE revoked from PUBLIC and granted only to the roles named, and is a security-review item [0007 · X1; Consequences; 0009 · Consequences]. The pattern:

```sql
CREATE FUNCTION core.is_member(p_workspace uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core
AS $$ SELECT EXISTS (SELECT 1 FROM core.membership m
       WHERE m.workspace_id = p_workspace AND m.user_id = core.current_user_id()
         AND m.ended_at IS NULL) $$;
ALTER FUNCTION core.is_member(uuid) OWNER TO cs_definer;
REVOKE EXECUTE ON FUNCTION core.is_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.is_member(uuid) TO cs_app;
```

Policy helpers are STABLE [0007 · B3]. A role needs EXECUTE on every helper its policies call (a PostgreSQL rule; inferred). Platform functions are for `cs_scheduler` only and provisioning functions for `cs_operator` only; `cs_app` holds neither [0009 · C2, C17b].

| Function | Purpose | Signature (sketch) | EXECUTE | Status |
| --- | --- | --- | --- | --- |
| `core.enqueue_job` | Enqueue for the current workspace; drop a duplicate | `(kind text, payload jsonb, dedupe_key text, run_after timestamptz) → bigint` | `cs_app` | Decided [0007 · B1] |
| `core.enqueue_platform_job` | Enqueue work with no workspace | The same arguments `→ bigint` | `cs_scheduler` | Decided [0007 · B1]; a platform function [0009 · C2; 0010 · 07 §17 item 2] |
| `core.claim_job` | Claim the next ready job of the given kinds, in its own transaction | `(kinds text[], worker text) → (id bigint, kind text, payload jsonb, workspace_id uuid, lock_token uuid)` | `cs_app` | Decided [0007 · B1] |
| `core.finish_job` | Mark done, retry or dead-letter, if the caller still holds the lock | `(id bigint, worker text, lock_token uuid, ok boolean, error text) → boolean` | `cs_app` | Decided [0007 · B1] |
| `core.user_id_for_subject` | Map a verified token to a user; create the user on first sign-in; keep `email_verified` (inferred, for `core.accept_invitation`) | `(issuer text, subject text, email text, email_verified boolean, display_name text) → uuid` | `cs_app` | Decided [0007 · B2, B9] |
| `core.is_member` | Policy helper: the current user holds a current membership of the workspace | `(workspace_id uuid) → boolean` | `cs_app` | Decided [0007 · B3]; current only (inferred, [0009 · C5]) |
| `core.is_org_admin` | Policy helper: the current user administers the organisation | `(organisation_id uuid) → boolean` | `cs_app` | Decided [0007 · B3] |
| `core.shares_org_with` | Policy helper: the current user administers an organisation the other user belongs to | `(user_id uuid) → boolean` | `cs_app` | Decided [0007 · B3] |
| `core.provision_organisation` | Create an organisation and invite its first admin, with no user present; write the organisation chain's first event | `(name text, first_admin_email text) → uuid` | `cs_operator` | Decided [0007 · B3; 0009 · C7, C17b]; run by the CellScribe team with a command-line tool through `cs_operator`, and by the install script when self-hosted (P30) |
| `audit.record` | Write an audit event for a caller with no INSERT right | `(action text, target text, detail jsonb) → bigint` | `cs_support` | Decided [0007 · B4] |
| `core.job_status` | Jobs of the current workspace, for the job link and F4's list, which `core/` serves; status columns only | `(ids bigint[], or a page of filters) → (id, kind, step, state, attempts, run_after)` | `cs_app` | Decided [0009 · C1c]; F4 [main thread · 1B] |
| `core.workspace_ids_for_platform` | The IDs of active workspaces only, for platform fan-out | `() → setof uuid` | `cs_scheduler` | Decided [0009 · C2] |
| `core.create_partitions` | Create the next partitions of the tables on a fixed allow-list; owned by `cs_owner` | `() → integer`; takes no table name | `cs_scheduler` | Decided [0009 · C8]; the name is a sketch |
| `core.drop_expired_partitions` | Drop partitions past the longest retention, from the same allow-list; skip audit tables unless the source gives them a retention, honour any hold, drop only when every workspace's retention has passed, log each drop as one event on `audit.platform_event` (ADR 0010; rule 18); owned by `cs_owner` | `() → integer`; takes no table name or cutoff | `cs_scheduler` | Decided [0009 · C8]; the name is a sketch |
| `intake.resolve_mailbox` | The workspace and mailbox of a receiving address, once the hook's signature is verified | `(address text) → (workspace_id uuid, mailbox_id uuid)` | `cs_app` | Decided [0009 · C3] |
| `core.api_key_lookup` (V1) | A key's workspace and scopes, by its hash only, once the secret is verified | `(key_hash bytea) → (workspace_id uuid, key_id uuid, scopes text[])` | `cs_app` | Decided [0009 · C3] |
| `field.device_lookup` (V1) | A device token's workspace, user and device, by its hash only; it checks revocation first, then the 180-day and 30-day limits, and moves `last_used_at` (ADR 0010; FA-8, FA-9) | `(token_hash bytea) → (workspace_id uuid, user_id uuid, device_id uuid)` | `cs_app` | Decided [0009 · C3] |
| `core.accept_invitation` | Check, inside the function, that the caller's email is verified and matches the invited address, and that the token is unused and unexpired; consume it and create the membership in one step | `(token_hash bytea) → uuid` | `cs_app` | Decided [0009 · C4] |
| `core.assign_workspace_admin` | An organisation admin makes a user, themselves included, a workspace's admin without reading its data, so no workspace is left without one; audited on the workspace chain, with a reference from the organisation chain. It also makes a new workspace's creator its admin member (inferred) | `(workspace_id uuid, user_id uuid) → boolean` | `cs_app` | Decided [0009 · C4, C7]; the name is a sketch |
| `core.change_membership` | An organisation admin adds a member, changes a role or ends a membership (I2). It answers 409 for the last workspace admin, checked inside with a lock on the workspace row, and an ended membership revokes the person's phones in that workspace in the same transaction (ADR 0010; I2-Q4, FA-10) | `(workspace_id uuid, user_id uuid, role text) → boolean` | `cs_app` | Implied by [0009 · C1b]: I2's writes [N13] |
| `core.member_names` | `user_id` and display name of the current workspace's current and past members; no email, which stays behind member administration | `() → (user_id uuid, display_name text)` | `cs_app` | Decided [0009 · C5] |
| `core.me_flags` | Flag overrides for the caller's own memberships and their organisations, for `/v1/me` | `() → (organisation_id uuid, workspace_id uuid, name text, enabled boolean)` | `cs_app` | Decided [0009 · C6, C12]; the name is a sketch |
| The licence's capability input (V1) | What the licence allows in each of the caller's own workspaces, for capabilities in `/v1/me` | Written with the commercial module | `cs_app` | Implied by [0009 · C6, C9, C12] |
| `core.set_support_user` | Set or clear the support mark; refuse a user who holds a membership | `(user_id uuid, is_support boolean) → boolean` | `cs_operator` | Implied by [0009 · C11, C17b] |
| `core.heartbeat_job` | Extend a long job's lock: called every 30 s, the job dead after 90 s without one (ADR 0010, Values, which replace ADR 0007 B1's 15-minute lock) | `(id bigint, worker text, lock_token uuid) → boolean` | `cs_app` | Implied: B1 asks for a heartbeat and gives `cs_app` no grant on `core.job` |
| `core.support_active` | Policy helper: an active, unrevoked grant for the workspace and the current support person | `(workspace_id uuid) → boolean` | `cs_support` | Needed by [0007 · B4]: a policy that read `core.support_grant` under its own policy would recurse |
| `core.retry_job` | Put a dead-lettered job of the current workspace back in the queue: from `failed` only, resetting `attempts`, counted and audited (ADR 0010; F4-Q4) | `(id bigint) → boolean` | `cs_app` | Needed by F4 [INV · F4] |
| `core.sweep_jobs` | Dead-letter jobs whose last attempt's lock expired | `() → integer` | `cs_scheduler` | Needed by the source's sweeper [DID · Job queue]; a platform function [0009 · C2; 0010 · 07 §17 item 2] |
| `commercial.record_billing_event`, `commercial.install_licence` (V1) | Writes with no user present: billing webhooks and licence renewal | Written with the commercial module | `cs_app` | Named in kind by [0007 · B3] |
| `core.org_memberships` and its counts variant (ADR 0010) | An organisation's workspaces and their members for I1 and I2, checking the organisation role first; a non-admin gets an error, not zero rows. The counts variant returns every workspace's counts in one aggregate call, never a fan-out | `(organisation_id uuid, cursor text) → (workspace_id, user_id, display_name, role)`; `…_counts(organisation_id uuid) → (workspace_id, members integer)`; 50 to a page | `cs_app` | ADR 0010 [I2-Q3, I1-Q5; rule 7]; the names are sketches |
| `core.audit_actor_names` (ADR 0010) | The actor resolver: names for the actors in the current workspace's own audit rows, support staff tagged as CellScribe support; names only | `(user_ids uuid[]) → (user_id uuid, display_name text, is_support boolean)` | `cs_app` | ADR 0010 [J14-Q5]; the name is a sketch |
| `core.support_directory` (ADR 0010) | Support staff names, for callers who may grant support; names only | `() → (user_id uuid, display_name text)` | `cs_app` | ADR 0010 [J14-Q5]; the name is a sketch |
| `core.grant_support` (ADR 0010) | Grant, renew or end support access, writing both chain entries, the workspace's and the organisation's reference, whoever grants it | `(workspace_id uuid, grantee_id uuid, ends_at timestamptz, reason text) → uuid` | `cs_app` | ADR 0010 [J21-Q6; 07 §17 item 3]; the name is a sketch |
| `core.invitation_preview` and `core.inviter_name` (ADR 0010) | The invitation preview by token hash before sign-in: it tells valid, expired, used and not valid apart for the token holder and returns the names, the role and the address only. The inviter's name comes from the second, narrow function, which M1 shares. Rate-limited before the lookup, 10 a minute per address of origin; answered `no-store`, with no referrer | `(token_hash bytea) → (state text, organisation_name, workspace_name, role, email)`; `(invitation_id uuid) → text` | `cs_app` | ADR 0010 [rule 8; 07 §17 item 7]; the names are sketches |
| `core.is_in_organisation` (ADR 0010) | Organisation-level check: the current user holds a current membership in one of the organisation's workspaces, or administers it. It carries J4's `roles.read`, with no new capability | `(organisation_id uuid) → boolean` | `cs_app` | ADR 0010 [J3-Q6]; `core.shares_org_with` counts current members and organisation admins only |
| `core.set_deactivation` (ADR 0010) | Deactivate or reactivate a person in an organisation: writes `core.deactivation`, revokes their phones in the organisation in the same transaction, and enqueues the retried Keycloak switch; "Reactivate" restores only what the mark turned off | `(organisation_id uuid, user_id uuid, active boolean) → boolean` | `cs_app` | ADR 0010 [J3-Q5, FA-10; rule 9]; the name is a sketch |
| `field.enrolment_code_lookup` (V1, ADR 0010) | A code's workspace and person by the code's hash, before any workspace is set; one problem type for every failure; 5 tries per person per 15 minutes and 10 per address of origin, counted before the lookup | `(code_hash bytea) → (workspace_id uuid, code_id uuid, user_id uuid)` | `cs_app` | ADR 0010 [FA-17; rule 8]; beside `field.device_lookup` |
| `delivery.record_org_outbound` (ADR 0010) | Write an organisation's `delivery.outbound` row with a null workspace and its `organisation_id` | `(organisation_id uuid, template text, address text, …) → uuid` | `cs_scheduler` | ADR 0010 [E-A5]: a platform function; the name is a sketch |

`core.current_workspace()` and `core.current_user_id()` are not definer functions: plain STABLE SQL, with EXECUTE for `cs_app` and `cs_support` [0007 · X3; DID · Roles, schemas and the workspace setting].

## 4. Capability registry (proposed)

- **Form.** `<resource>.<verb>`, with an optional `.<qualifier>`; lowercase; snake_case words; resources plural, as in the API areas [the 1B scheme shared with 06].
- **Where it lives.** Each module declares its actions in `core.authz`; `GET /v1/me` reads it; the contract publishes the strings as an enum, so the web types are generated [0007 · B10 rule 2, F3].
- **From roles.** A role from `core.membership`, or organisation admin from `core.org_admin`, maps to capabilities in the registry, in code, on every request [0007 · B9, B10].
- **Per item.** Where the answer depends on the item, responses carry `allowed_actions` with the same strings, such as a care agent's assigned complaints [0007 · F3; ARCH · Security, Roles]. MCP tools (V1) pass the same checks as HTTP [0007 · B10 rule 2].
- **Roles.** OA organisation admin, WA workspace admin, MG manager, RV reviewer, EN engineer, FE field engineer, CA care agent, VW viewer. **Readers** means WA, MG, RV, EN and VW: the viewer reads everything, while the field engineer and the care agent see only what is assigned to them [ARCH · Security, Roles; INV · Roles].
- **Verbs.** `read`; `manage` (create, change and remove); a named verb for each other action.
- **Notes** use `notes.approve`. Integration key scopes (V1) are a separate list, and the source's `mcp:read` uses another form [DID · MCP server].

**Organisation level**, in `organisations[].capabilities` [ARCH · Security, Roles; N13; 0007 · B3]

| Capability | Allows | Roles | Release |
| --- | --- | --- | --- |
| `organisations.manage` | Organisation details (B2) | OA | MVP |
| `workspaces.read` | The list of workspaces (I1) | OA | MVP |
| `workspaces.manage` | Create a workspace (B3) and change its time zone (J6) (P72) | OA | MVP |
| `users.manage` | Invite, resend, deactivate (J3, O12, B6) | OA | MVP |
| `members.manage` | Add a person to a workspace, change a role, remove access (I2) | OA | MVP |
| `roles.read` | Roles and permissions (J4), read only | Everyone in the organisation (P76), through `core.is_in_organisation`, with no new capability; the settings menu shows what the caller's capabilities allow (ADR 0010; J3-Q6) | MVP |
| `sso.manage` | Single sign-on and group mapping (J5) | OA | V1 |
| `usage.read` | Plans and metering (J18) | OA | V1 |
| `billing.manage` | Change the plan, download invoices (J18) | OA | V1 |
| `licence.read` | The licence (J19) | OA | V1 |
| `licence.manage` | Upload a licence (J19) | OA | V1 |
| `deployments.read` | Deployment and model (J17) | OA | V1 |

**Workspace level**, in `workspaces[].capabilities`, by declaring module

| Module | Capability | Allows | Roles | Release |
| --- | --- | --- | --- | --- |
| core | `jobs.read` | The processing queue (F4) | Readers | MVP |
| core | `jobs.retry` | Retry a failed job (F4); E5's retry is `analyses.run` (1C) | WA, EN | MVP |
| intake | `sources.read` | Data sources, mappings and their state; mailbox state (F1, J7, J8, J21) | Readers [DID · Endpoints] | MVP |
| intake | `sources.manage` | Connect, test, pause a source or a mailbox; map columns (J7, J8, B3, B5) | WA [ARCH · Security, Roles] | MVP |
| intake | `files.upload` | Upload files (E3) | WA, EN | MVP |
| intake | `loads.read` | Loads and data health (E4) | Readers | MVP |
| intake | `threads.read` | Emails and threads (F1, F2) | Readers | MVP |
| intake | `quarantine.read` | Held emails (F7) | Readers | MVP |
| intake | `quarantine.release` | Release for processing (F7) | WA [INV · Roles] | MVP |
| intake | `quarantine.delete` | Delete after confirming (F7) | WA | MVP |
| normalisation | `kpis.read` | The KPI catalogue and series (J6, D4) | Readers | MVP |
| normalisation | `kpis.manage` | Thresholds (J6) | WA [DID · Endpoints] | MVP |
| normalisation | `groups.read` | Groups for a scope (E2, O10) | Readers | MVP |
| normalisation | `cells.manage` | The minimal site and group upload [P27] | WA | MVP |
| normalisation | `cells.read` | Cell pages (D5); a field engineer sees assigned cells only | Readers, FE | V1 |
| normalisation | `cells.locate` | Cells near a place, kept for a V1 lookup (ADR 0010; G11) | Readers, CA [DID · Endpoints] | V1 |
| analysis | `issues.read` | Issues, causes and episodes (D4, E6) | Readers | MVP |
| analysis | `analyses.read` | Runs (E1, E5) | Readers | MVP |
| analysis | `analyses.run` | Start, cancel or retry a run (E2, E5) | EN, WA [ARCH · Security, Roles] | MVP |
| analysis | `fault_signatures.read` | Fault signatures (D7) | Readers | MVP |
| analysis | `forecasts.read` | Forecasts | Readers | V1 |
| analysis | `energy_savings.read` | Energy-saving advisor (D13) | Readers | V2 |
| ai | `notes.read` | Notes and their number checks | Readers | MVP |
| ai | `notes.edit` | Edit a note (D4) | EN, RV, MG [P3] | MVP |
| ai | `notes.approve` | Approve or reject a note (D4, E7) | RV, MG [P3] | MVP |
| ai | `issues.label` | Cause feedback (O8) | EN, RV, MG [P3; P60] | MVP |
| ai | `library_actions.read` | The action library | Readers | MVP |
| ai | `library_actions.manage` | Add, edit, retire actions (J13) | WA [ARCH · Security, Roles] | MVP |
| ai | `questions.ask` | Ask CellScribe (D11) | EN, MG [DID · Endpoints] | V1 |
| ai | `knowledge.read` | The knowledge base (D12) | Readers | V1 |
| ai | `knowledge.manage` | Add a document (D12) | WA | V1 |
| workflow | `approvals.read` | The approvals queue (E7); a care agent sees their assigned complaints only, by the module's query (ADR 0010; E7-Q4) | Readers, CA | MVP |
| workflow | `approvals.decide.reply` | A held internal reply (F5) | RV, MG [ARCH · Data flows; N1] | MVP |
| workflow | `approvals.decide.complaint_reply` | A complaint reply (F8) | CA when named in J10, RV, MG; MG when nobody is named (P40) [N3] | MVP |
| workflow | `approvals.decide.report` | A held report | RV, MG | MVP |
| workflow | `approvals.decide.recipient_list_change` | Another admin's list change (J11) | WA, never the author [INV · J11]; every approval records who edited and who approved (P33) | MVP |
| workflow | `approvals.decide.external_reply` | An external reply (F5, O6) | MG [ARCH · Security, Roles] | V1 |
| workflow | `approvals.decide.compliance_pack` | A compliance pack (G3) | MG [ARCH · Security, Roles] | V1 |
| workflow | `approvals.decide.ticket` | A P1 ticket | RV [ARCH · Security, Roles] | V1 |
| workflow | `approvals.decide.change_draft` | A change proposal (D14) | RV [ARCH · Security, Roles] | V2 |
| workflow | `approvers.manage` | Approvers per item type (J10) | WA [N3] | MVP |
| workflow | `issues.triage` | Assign, watch, dismiss (D2) | EN [ARCH · Security, Roles; DM8] | V1 |
| workflow | `changes.read` | Changes and verifications (D9, D10) | Readers | V1 |
| workflow | `changes.register` | Register a change (D9) | EN | V1 |
| workflow | `verifications.run` | Accept or rerun a verdict (D10) | EN | V1 |
| workflow | `change_proposals.read` | Change proposals (D14) | Readers | V2 |
| workflow | `change_proposals.create` | Send a change proposal for approval (D13) | EN | V2 |
| delivery | `reports.read` | Reports, previews and downloads (G1, G2, O9) | Readers | MVP |
| delivery | `reports.create` | A new report (O10); its schedule part also needs `schedules.manage` | EN, MG, WA (P103) | MVP |
| delivery | `compliance_packs.read` | Compliance packs (G3) | Readers | V1 |
| delivery | `compliance_packs.edit` | Edit a compliance pack (G3) | EN, MG | V1 |
| delivery | `recipient_lists.read` | Lists and members (J11) | Readers | MVP |
| delivery | `recipient_lists.manage` | Propose a list change (J11) | WA [ARCH · Security, Roles] | MVP |
| delivery | `schedules.read` | Schedules and alert rules (J12) | Readers | MVP |
| delivery | `schedules.manage` | Create, edit, pause schedules and alert rules (J12) | WA | MVP |
| delivery | `branding.read` | The name and logo (J20) | Readers | MVP |
| delivery | `branding.manage` | The name and logo (J20) | WA | MVP |
| agent | `agent_runs.read` | Runs, tools and checks (F3) | Readers [DID · Endpoints] | MVP |
| agent | `agent_runs.rerun` | Run again (F3) | WA, EN | MVP |
| agent | `agent_settings.read` | Email agent settings (J10) | Readers | MVP |
| agent | `agent_settings.manage` | Allowlist, file rules, confidence, release rules, autonomy (J10); intake checks it for its two tables | WA [INV · J10] | MVP |
| agent | `replies.read` | Sent replies (F5, F6); a care agent sees the replies of their assigned complaints only (ADR 0010; E7-Q4) | Readers, CA | MVP |
| agent | `replies.edit` | Edit a draft reply (F5) | RV, MG | MVP |
| agent | `complaints.read` | Complaints (F8); a care agent sees assigned ones only | Readers, CA [ARCH · Security, Roles] | MVP |
| agent | `complaints.reply` | Edit a complaint reply and send it for approval (F8) | CA [INV · F8] | MVP |
| field | `visits.read` | Visits; a field engineer sees assigned ones only (K2, K13) | Readers, FE | V1 |
| field | `visits.plan` | Plan and assign visits (K13) | EN | V1 |
| field | `field_sessions.read` | Field sessions (K14); a field engineer sees their own sessions and those of visits assigned to them, as a query scope below row-level security (ADR 0010; 02b §4; rule 10) | Readers, FE | V1 |
| field | `field_sessions.record` | Sessions, samples and results (K4 to K7) | FE [DID · Endpoints] | V1 |
| field | `field_sessions.export` | Export a field session (K14) | EN | V1 |
| field | `devices.enroll` | Enrol a phone (K1) | FE | V1 |
| field | `devices.read` | Enrolled devices (J16) | Readers | V1 |
| field | `devices.manage` | Issue codes, revoke devices (J16) | WA | V1 |
| admin | `members.read` | Who holds which role in the workspace; named for J16's owner choices and K13's field engineers, names only (ADR 0010; G11) | WA; EN for K13 (inferred) | MVP |
| admin | `settings.read` | Workspace settings (J6) | Readers | MVP |
| admin | `settings.manage` | Change workspace settings (J6): the name, operator, region, data-health threshold and stale limit (P72, P73) | WA | MVP |
| admin | `audit.read` | The audit log and its export (J14) | WA, MG, VW: the role table lets the manager and the viewer see everything in the workspace [03 · 7; ARCH · Security, Roles] | MVP |
| admin | `audit.verify` | Check the chain | WA [DID · Endpoints] | MVP |
| admin | `service_health.read` | Service health (J21) | WA [INV · J21] | MVP |
| admin | `support_grants.manage` | Grant or end support access (J21); 24 hours by default, 7 days at most, renewable by the admin (P32) | WA [ARCH · Operations] | MVP |
| admin | `diagnostics.download` | The diagnostic bundle (J21) | WA | V1 |
| admin | `integrations.read` | Ticketing and chat connections (J15) | Readers | V1 |
| admin | `integrations.manage` | Ticketing and chat connections (J15) | WA [DID · Endpoints] | V1 |
| admin | `api_keys.manage` | Integration keys (J15) | WA [DID · Endpoints] | V1 |
| admin | `manager_views.read` | Manager overview, team workload, operations (H1 to H3) | MG, VW | V1 |

## 5. Retention entries (ADR 0010)

The retention table is 04 §8; these rows join it, and that file takes them with its next edit.

| Data | Default | Removed by | Source |
| --- | --- | --- | --- |
| Facts packets | Follow their owner: a note's or a report's retention | The owner's purge. The 90-day rule covers prompt and response text only; a removed packet answers 200 with `removed_at`, then 410 | [0010 · O5-Q4] |
| Notifications (`delivery.notification`) | 30 days | `prune`, as jobs are | [0010 · O3-Q6] |
| Audit events | 7 years, 3 to 10 [DID · Retention] | A workspace may shorten it within the source's 3 to 10 years; P124's 12 months is the absolute floor below that range, so it changes nothing today. Rows leave only as an archived oldest segment with an anchor; partition drops go on `audit.platform_event` [ADR 0010] |
| Agent checkpoints | 14 days after the run ends | The checkpoint purge | [0010 · Values] |

- 06 Q25's draft key (user, scope and form) lives in the browser's draft store [06 §5]: no table carries it, so nothing here changes, although the memo calls it a DDL amendment.

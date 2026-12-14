# Phase 5 briefs checked as a set · 11 Dec 2026

The eight briefs (`docs/implementation/briefs/5.1.md` to `5.8.md`) were read together and checked against the contract (`packages/contracts/openapi/`), the migrations as built (`apps/api/src/cellscribe/migrations/versions/`), the code of 5.1, 07 §7's job kinds and the backlog. Paths are from the repository root. API paths not starting with `apps/`, `packages/`, `infra/` or `docs/` are under `apps/api/src/cellscribe/`. Each item ends with a recommendation for the refresh of the brief it names.

## 1. Gaps

### 1a. Hand-overs that no later brief picks up

| Gap | What | Where | Recommendation |
| --- | --- | --- | --- |
| 1 | `rollup` and `map_recompute` have no handler. 5.2 enqueues both and hands them to 5.3. 5.3 registers only `analyse` and `baseline`, and expects `map_recompute` from 5.2. Nothing writes `kpi.group_day` (`mvp5_02`), which 5.6 needs for alerts and for group figures in reports | 5.2 §3; 5.3 §3; 5.6 §7; 07 §7 puts all three kinds in normalisation | 5.2 builds both. `rollup` writes `kpi.group_day` for a loaded load's days. `map_recompute` recomputes the KPI's group days and enqueues 5.3's `baseline {slot}` as a plain kind |
| 2 | `alert_check` has no enqueuer. 5.6 says 5.2 enqueues `alert_check {day}` once a day's facts exist. 5.2's hand-over table has no such line | 5.6 §3, §7; 5.2 §3 | 5.2 adds it to a loaded load's settle transaction, with 5.6's key `alert_check:<day>` |
| 3 | The `run` field of load reads (`Load.run`, `LoadSummary.run`, `LoadDayPage.run`) stays null in 5.2 "until 5.3". 5.3 never fills it | 5.2 §1; 5.3 §4 | 5.3 Part E adds it as a composed part from `analysis.run_load`, since normalisation may not import analysis |
| 4 | `Run.report_id` and E6's report card are left to 5.6. 5.6 does not pick them up | 5.3 §1; 5.6 §7 | 5.6 adds a delivery read (the report for a run or a day) and one composed call in analysis's run read |
| 5 | Notes steps on the run. 5.3 keeps steps in `analysis.run_step` and marks `write_notes` and `check_numbers` as `not_run`. 5.4's `notes` job reports on the job only | 5.3 §3; 5.4 §3 | 5.4 writes both steps and bumps the run's version through analysis's service |
| 6 | Duplicates of mailed files. 5.2 leaves their record in `intake.duplicate` to 5.7. 5.7's intake call starts the load but records no duplicate | 5.2 §1; 5.7 §3 | 5.7's `modules/intake/for_agent.py` entry calls 5.2's duplicate record |
| 7 | Agent tools in analysis. 5.7 needs `rank_worst_cells`, `explain_cell`, `kpi_trend`, `cells_near`, `outage_status` and "get or start the day's run" from 5.3. 5.3 does not list them | 5.7 §3; 5.3 §2 | 5.3's refresh adds their signatures to analysis's service. 5.7 Part C may fill the bodies as a named edit |
| 8 | getFact's reply and report branches. 5.4 leaves the reply branch to 5.7 and report packets to 5.6. Neither brief mentions them | 5.4 §1, §11 | 5.7 adds the reply branch (`owner_kind` reply). For reports, G2's figures link to the notes' issue packets, so no report packet is needed in the MVP; the report branch answers 404 until one exists |
| 9 | createWorkspace's other set-ups. 5.3 says 5.8 calls `ensure_catalogue`; 5.7 says 5.8 calls `ensure_settings`. 5.8 calls only the mailbox entry and `ensure_sources` | 5.3 §4; 5.7 §2; 5.8 §4 | 5.8 calls all four in the one transaction. Its Part A then depends on 5.3 and 5.7 too |
| 10 | Zone changes and schedules. 5.6 offers `reschedule_all()` for 5.8's `zone_switch`. 5.8's `zone_switch` only runs `core.apply_zone` | 5.6 §7; 5.8 §3 | `zone_switch` calls delivery's `reschedule_all()` after `apply_zone` |
| 11 | P230, the logo in reports. 5.8 leaves "the report builder writes `logo_url` with the branding version it used" to 5.6. 5.6 does not mention it | 5.8 §1; 5.6 §4 | 5.6 stores `delivery.branding.version` in the report's manifest and builds `logo_url` with `?version=N`. 5.8 serves it |
| 12 | J3's "Couldn't send" for M1's third failure. 5.6 decision 8 leaves it to 5.8's run 0. 5.8's contract items do not include it | 5.6 §9; 5.8 §6 | Add it to 5.8's run 0 with M1-Q8 |
| 13 | The command that sets `ai_daily_budget`. 5.4 sends it to 5.8. 5.8's operator command has four commands, none for the budget | 5.4 §10, §11; 5.8 §4 | 5.8 adds `set-ai-budget` to `operator_cli` |
| 14 | J14's retention values. 5.5 reads `retention_years`, `prompt_retention_days` and `archived_years` through a port that 5.8 (J6) fills. `WorkspaceSettings` has no such fields and 5.8 does not mention them | 5.5 §1, §4; 5.8 §1 | Keep 5.5's constants (7, 90, none). Add a backlog line beside 5.4's prompt-retention item, target 8.x |
| 15 | The care-agent scope port and the autonomy port of `core/approvals/`. 5.5 leaves both to 5.7. 5.7 does not mention them | 5.5 §1, §4; 5.7 §3 | 5.7 Part A fills both at start-up |
| 16 | Subjects for reports and list changes. 5.5's registry needs `describe`, `current_hash`, `editors` and `check` for each subject type. 5.6 registers only its two decision kinds. A type without them cannot be decided and lists leave it out | 5.5 §4; 5.6 §1, §7 | 5.6 registers `report` and `recipient_list_change` as subjects too |
| 17 | Workflow calls that 5.6 makes. 5.6 calls `close_expired(approval_id)` (a withdrawn change, P235) and `approvers(subject)` (M8, O3). 5.5's published signatures do not include them | 5.6 §7; 5.5 §7 Part A | 5.5 Part A publishes both |
| 18 | Notices for `hand_over` and `reply_send_failed`. 5.6 leaves their resolvers to 5.7; 5.7 expects them from 5.6 | 5.6 §1, §7; 5.7 §3 | 5.7 registers both in `core/notifications.py`, as 5.6 Part E says |
| 19 | Delivery calls that 5.7 makes: sending M7, the approved internal lists for J10, and a run's send outcome. 5.6's published service names only `queue_reply` | 5.7 §3; 5.6 §7 | 5.6 adds an M7 entry, `approved_internal_lists()` and the reply's send state |
| 20 | The 3-year purge of runs, issues, causes, episodes, notes and reports. 5.3 and 5.4 propose 5.8 or 8.x; 5.6 sends report chunks to 8.x. 5.8 does not take it | 5.3 §10; 5.4 §10; 5.6 §10 | One backlog line, target 8.x with B119. No data reaches 3 years before then |
| 21 | P83's alert to the CellScribe team. 5.5 leaves it to 5.6; 5.6 sends it to 8.x | 5.5 §1, §10; 5.6 §4 | 5.5's refresh says 8.x |
| 22 | `retrain`. 5.5 lists "the weekly `retrain`" as a need from 5.3, while 5.3 and 5.5 both recommend that 5.5 builds it | 5.5 §1; 5.3 §9 decision 7; 5.5 §9 decision 8 | Follow the user's answer (section 4). Fix 5.5's needs line |

### 1b. Names and payloads that do not agree

| Gap | Mismatch | Recommendation |
| --- | --- | --- |
| 23 | The `notify` vocabulary. 5.6 §3 fixes payloads and keys, and says the other briefs follow. They do not yet. 5.2 plans `{alert, source_id or load_id, day, raised_at}` with keys `notify:late:<source>:<day>`, `notify:health:<day>` and `notify:failed:<load_id>`; 5.6 has `{source_id, day, event}` or `{load_id, …, event}` with `notify:report_late:…`, `notify:data_health_low:<day>` and `notify:parse_failed:<load>`. 5.4 puts spend figures in the payload; 5.6 reads them at send time from `{day, event}`. 5.5 keys `approval_requested:<id>` and `approval_reminder:<id>`; 5.6 keys `notify:approval:<approval>` and `notify:reminder:<approval>:<n>`, and names `approval_expiry` where 5.5 uses `approval_sweep`. 5.1's built gate already matches (`notify:hold:<hold>`, `{hold_id}`) | 5.6's table wins. The orchestrator copies it into 5.2, 5.4 and 5.5 before 5.2's run 0 |
| 24 | 5.3's `finish_run` enqueues `notify` (`analysis_finished`) and `agent_resume` "once their kinds exist", so no batch owns the later line | 5.3 enqueues `notify` now as a plain kind, as 5.2 does. For `agent_resume`, see double 4 |
| 25 | M1's kind names. 5.8 says provisioning, `invite_org_admin` and invitations enqueue "a platform `send`". 5.6 uses `send_org` for organisation-admin invitations and `queue_invitation` for member invitations; a platform kind cannot share the name `send` | 5.8 uses `send_org` and `queue_invitation` |
| 26 | Delivery's read of agent settings. 5.6 decision 6 builds the view `agent.delivery_policy` (`p56_06`) and rejects a core registry. 5.7 expects "the empty core registries that 5.6 creates and 5.7 fills" | One answer, at 5.6 decision 6 (section 4). 5.7 follows the view |
| 27 | The note-rejection label. 5.4's `note_decision` writes it "with the comment"; 5.5 decision 4 keeps its `note` null | 5.4's refresh drops the comment |
| 28 | Reply packets. 5.7 says 5.4 lets a packet have "no issue or report". 5.4's `p54_03` uses `owner_kind` reply with the agent run as `owner_id` | 5.7 follows `p54_03` |

### 1c. Screen operations

Every MVP screen's operations have an owner. 150 of the contract's 155 operations outside V1 and V2 sit in a brief's scope. The other five were built in Phase 4 (section 3). The V1 parts of MVP screens (D1's Key KPIs, O5's hourly kinds, O6, J9) stay with 5.9.

## 2. Double ownership

| Double | Item | Claimed by | Recommendation |
| --- | --- | --- | --- |
| 1 | `core/zones.py` | 5.2 wiring and 5.5 wiring both write it; 5.3 reads the zone "as intake does" | 5.2 writes it. 5.3 and 5.5 reuse it |
| 2 | The rule in `tests/test_job_rules.py` that SCHEDULE equals `CORE_KINDS` | 5.5 Part A owns the change, but 5.2's `file_sweep` line breaks the test first | 5.2's wiring changes it to compare SCHEDULE with the registry's platform kinds |
| 3 | `core/jobs/schedule.py`, `core/jobs/upkeep_kinds.py`, `core/jobs/catalogue.py` | 5.2, 5.4, 5.5, 5.6, 5.7 and 5.8 each add lines; none is on ADR 0034's add-a-line list | Add them to that list (order note 6) |
| 4 | Enqueuing `agent_resume` when a mailed day's analysis ends | 5.3 (`finish_run`) and 5.4 (`notes`), both with the analysis run's ID. 5.7's payloads are `{approval_id}` or `{run_id, wait}` for the agent run, and its decision 5 (a) wakes runs by polling | Neither enqueues it under 5.7's (a). Under (b), only `finish_run` does, with 5.7's payload |
| 5 | Starting the report after notes | 5.4 decision 6 (a) has `notes` enqueue 5.6's report kind. 5.6 starts `report` only from O10 and `schedule_due`, which make the report row first | 5.4 takes option (b). 5.6's `schedule_due` waits for the day's analysis |
| 6 | The definer that issues a member invitation's token | 5.6's `p56_04` (`core.member_invitation_for_send`, for cs_app) and 5.8's `p58_03` (a cs_scheduler function) | 5.6 owns it. 5.8 drops its item |
| 7 | `core.provision_organisation` | 5.6's `p56_05` adds the `send_org` line; 5.8's `p58_03` writes version 2 with "a platform `send`" | 5.6 adds `send_org`. 5.8's version 2 keeps that line under that name |
| 8 | Pillow 13.0.0 | 5.6 (for ReportLab) and 5.8 (the logo) | One approval. The first batch to land adds it |
| 9 | getMe and `modules/admin/{schemas,service}.py` | 5.7 Part D adds P218's marker; 5.8 Part B adds the ETag, `support_grants` and updateMe | Safe in order: 5.7 adds the marker, 5.8 builds on it |
| 10 | listCauses | 5.3's scope; 5.5 Part B builds it "only if 5.3 leaves it" | 5.3 owns it. 5.5 drops the fallback |
| 11 | The impact fields on `kpi.definition` (`p53_05`) | 5.3 lists the migration but says 5.2 should add it; 5.2 decision 15 says 5.3 | 5.3 owns it |
| 12 | `modules/intake/masking.py` | 5.4 Part B turns it into re-exports of `core/text/`; 5.7 Part B adds name heuristics there | Safe in order. 5.7 adds the heuristics to intake's storage-time mask; `core/text/` keeps the patterns only |
| 13 | Conditional fallbacks | `core/jobs/decisions.py` and `note_decision` (5.4, else 5.5); `core/text/` (5.4, else 5.5); `ai.label.reason_code` (`p54_07`, else `p55_03`); `run_after` (5.6, else 5.7); B81 (5.6, else 5.5 or 5.7) | Each refresh removes its fallback once the earlier batch lands |

No operation sits in two scopes apart from doubles 9 and 10. No migration file name is shared.

## 3. Operations no brief covers

Five operations outside V1 and V2 are in no Phase 5 scope. All five were built in Phase 4, so none needs a Phase 5 owner.

| Operation | State | Owner |
| --- | --- | --- |
| `streamEvents` (GET `/events`) | built in 4.4; named by no brief | none needed; each batch adds its event types in `core/events/registry.py` |
| `retryJob` (POST `/jobs/{jobId}/retry`) | built in 4.4; named by no brief | none needed; 5.3's `retryRun` reuses `core.retry_job` |
| `listJobs`, `getJobsSummary` | built in 4.4; named in 5.1 and 5.7 | none needed; each batch adds its kinds' resolvers (B121) |
| `getMe` | built in 4.3; changed by 5.7 and 5.8 (double 9) | as double 9 |

`getApprovalOutgoing` (O6, flag `external_sends`) and `enrolDevice` (flag `field`) are V1 and stay with 5.9.

## 4. What needs the user

### Packages

| Item | Batch | Recommendation |
| --- | --- | --- |
| openpyxl 3.1.5 with et-xmlfile 2.0.0 and defusedxml 0.7.1 (MIT, MIT, PSF-2.0), and types-openpyxl (dev). Nothing reads XLSX today | 5.2 | Approve. python-calamine 0.10.0 only if the load test shows openpyxl is too slow |
| Hypothesis 6.171.0 and sortedcontainers 2.4.0, development only (MPL-2.0, Apache-2.0) | 5.4 | Approve; never shipped. Otherwise table-driven tests |
| Jinja2 3.1.6 (BSD-3-Clause; MarkupSafe is already locked) | 5.6 | Approve. E-A1 needs its sandbox |
| ReportLab 5.1.3, with Pillow 13.0.0 and charset-normalizer 3.5.3 at run time | 5.6 (Pillow also 5.8) | Approve ReportLab after reading its `license.txt`. One Pillow approval serves both batches. Add every notice to B12 |
| XlsxWriter 3.3.5 (BSD-2-Clause) | 5.6 | Not needed if openpyxl's write-only mode passes 5.6's 50,000-row timing. Ask only if it fails |
| LangGraph 1.3.2 and langgraph-checkpoint-postgres 3.3.0, with psycopg-pool 3.3.4 (LGPL-3.0-only) and meteorjson (MPL-2.0 and others) | 5.7 | Approve for the B17 spike. Fall back to the hand-written state machine if the saver cannot run under forced row-level security. Add the two licences to B12 |

### Accounts, secrets, downloads and data

| Item | Batch | Recommendation |
| --- | --- | --- |
| A Google Cloud project with billing, on paid terms, with Vertex AI in the contracted region | 5.4 | Create it before 5.4's recordings. Build both adapters; use Vertex AI for staging and production and a Gemini key for synthetic recordings (5.4 decision 1) |
| A test key for synthetic recordings, later the production credential | 5.4 | The test key before 5.4 Part D; the production credential with 8.4. The user puts both in `.env` |
| `CELLSCRIBE_KEYCLOAK_SYNC_CLIENT_SECRET` for the `cellscribe-identity-sync` client (`manage-users` only) | 5.8 | The user sets it in `.env` before Part B's live test. Unit tests use a mock transport |
| A mail provider (B15, paid), SMTP credentials and DNS (B30) | 5.6 | Mailpit now; choose the provider with 8.x (5.6 decision 2 (b)) |
| Cloudflare, the domain and R2 for the hosted mailbox | 5.1 | With deployment, 8.x |
| The Inter static TTF (OFL-1.1); ReportLab cannot read woff2 | 5.6 | Approve the download with ReportLab |
| The real sample KPI workbook and an RF engineer's cause list (B14, N15) | 5.2, 5.3 | Send them before 5.2 starts. Otherwise 5.2 builds a provisional `huawei_nr_daily` pack and 5.3 uses the fixtures' causes |
| Gemma 4 or Qwen3 weights and a runtime image (large) | 5.9, 8.4 | Not needed in Phase 5 |

### Decisions

Merged where two briefs ask the same question. Items marked "touches" touch an approved P-number or an accepted ADR.

| Decision | Briefs | Recommendation |
| --- | --- | --- |
| Data-health formula and outage rule (B14) | 5.2 d1 | The provisional formula, storing its parts and the alarm level used |
| Cells missing from the site list | 5.2 d2 | Create them on first sight, with the RAT from the vendor pack |
| Where source test results live (J7-Q6, J8-Q6) | 5.2 d5 | `intake.source_test`, kept 30 days, with the saved map's copy in `last_test` |
| Meaning of `partial` on a source's last file | 5.2 d7 | Loaded with some columns not mapped |
| Retention of new rows | 5.2 d9 | Duplicates 90 days, test results 30, site-list rejects 90, `kpi.load_row` as long as its facts |
| Load lists (touches P191) | 5.2 d10 | Keep both `/loads` and `/load-days` |
| Load test (B16) | 5.2 d12 | Run the 30-day hourly test at 5,000 cells now, on a table the test makes |
| Weekday baselines (N6, B13) | 5.3 d1 | One baseline |
| Baseline window (D4-Q3) | 5.3 d2 | 28 days |
| Fewest days for a baseline | 5.3 d3 | 14, with `alarm_at` as the only trigger below it |
| Causes and fault signatures (N15) | 5.3 d4, 5.4 | The fixtures' list as editable catalogue rows until an RF engineer answers |
| A "Radio" cause family (O8-Q8) | 5.3 d5, 5.5 d6 | Keep the eight families |
| Thresholds, weights and confidence cut-offs (I9) | 5.3 d6 | The fixtures' values |
| `retrain` and the Naive Bayes model | 5.3 d7, 5.5 d8 | Rules only in 5.3; both in 5.5 beside the labels |
| Composed reads, and runs made up front | 5.3 d9, d10 | 07 §3 rule 3; runs made up front |
| P193's `grain` (touches P193, P288) | 5.3 d8 | Flag only; nothing changes |
| AI budget value (touches P85) | 5.4 d2 | USD 5 a day per workspace, one currency for prices and budget |
| Who writes the figures in notes (touches P61) | 5.4 d3 | Code writes each figure from the fact key the model names |
| Held notes and the daily report (touches P126) | 5.4 d7 | Held work waits for the budget reset |
| On-demand chain check (touches ADR 0031 Q2) | 5.5 d2 | A workspace job with live progress; the nightly check stays |
| Complaint replies with nobody named (touches P40) | 5.5 flag | Keep P40: Managers only |
| PDF engine | 5.6 d1 | ReportLab, with a 200-page timing test |
| Audit digest email (N19, B125) | 5.6 d3 | Storage only now; signing and Object Lock in 8.x |
| Name of the failed stage (touches ADR 0010 E-A4) | 5.6 d4 | Keep `delivery` |
| Delivery's read of agent settings (touches P123; gap 26) | 5.6 d6, 5.7 d2 | The view `agent.delivery_policy`; 5.7 follows it |
| When a report fails at delivery (touches E-A4) | 5.6 d7 | Failed only when no address accepted it |
| Who is told after M1's third failure | 5.6 d8 | Record the row state; 5.8's run 0 adds J3's "Couldn't send" (gap 12) |
| A security read of 5.6's definers | 5.6 d9 | Yes, a short read; the board says QA only |
| J10's inside-domain list (R26, M6-Q8) | 5.7 d2 | Add it to J10's Agent tab: contract, spec and web |
| Names in complaints (touches P67) | 5.7 d3 | Heuristics at storage, with the limit recorded |
| F3's body (touches F5-Q5) | 5.7 d4 | The stored masked text; HTML later |
| Reviewer first and the daily reply (touches P79, P123) | 5.7 d6 | The switch holds the daily reply as a `reply` approval |
| A paused mailbox and the 6 h cap (touches P78) | 5.7 d7 | The run waits while the mailbox is paused |
| Level of a new workspace | 5.7 d8 | Observe until an admin chooses |
| A rejected complaint reply with nobody named | 5.7 d9 | Close as handed over and tell the admins |
| Accounts for invited people (B111; touches A2) | 5.8 d1 | The worker-side client now; Keycloak's own page with 6.1 |
| Adding back an ended membership (touches ADR 0028 H2) | 5.8 d2 | Reopen it for a person still active in the organisation |
| `admin_assigned` notification kind (I1-Q4) | 5.8 d9 | Add it: in-app only, always on |
| People with no membership on J3 (J3-Q6a); no `workspace.updated` event (J6-Q8) | 5.8 d6, d7 | List them with no memberships; no new event |
| Old logo versions | 5.8 d10 | Keep them for the workspace's life |
| Proposed limits and values | 5.8 d11 | As proposed |

## 5. Order notes

- **Order note 1 · The order holds.** 5.2 → 5.3 → 5.4 → 5.5 → 5.6 → 5.7 → 5.8 stays. Each batch needs the services, jobs and data of the one before it. Nothing found moves a whole batch.
- **Order note 2 · Settle the shared names before 5.2's run 0.** 5.2 is the first batch to enqueue other batches' kinds. Fix gaps 1, 2 and 23 and doubles 4 and 5 first, so its hand-over lines never need a second edit.
- **Order note 3 · Move the schedule test change into 5.2** (double 2). Without it, 5.2's integration fails on `test_every_scheduled_kind_is_a_registered_platform_kind`.
- **Order note 4 · Keep 5.2's sweep.** 5.6 adds attempt counts to `ClaimedJob` and `last_attempt` to `JobContext`. Pulling them into 5.2 would not remove `file_sweep`, which also covers time-outs and lost workers. No change.
- **Order note 5 · Parts that can overlap safely.** Each touches no file of the running batch and needs none of its data.
  - 5.4 Part B1 (the gateway, `core/text/`) and Part C (the checker, the golden set) during 5.2 or 5.3. They import core only. `core/text/` waits for 5.1 to close, since it edits intake's `masking.py` and `untrusted.py`.
  - 5.6 Part B (`integrations/mail`, the email parts, the `packages/emails` export) at any time after Jinja2's yes.
  - 5.5 Part C (the audit read, `audit_check`, `p55_04`) and the approvers endpoints (`p55_02`) during 5.4. They need no ai or analysis data.
  - 5.8 Part B (the support path, `identity_sync`, the operator command, `/v1/me`) and the organisation, membership, user and role routes of Part A during 5.6 or 5.7. `identity_sync` jobs have waited since 4.2. Invitations, createWorkspace, setup, health, branding and the zone switch wait for 5.6 and 5.7 (gaps 9, 10, 11 and 25).
  - 5.7's B17 spike once LangGraph is approved, so 5.7 decision 1 is settled before 5.7 starts.
- **Order note 6 · Rules for any overlap.**
  - Migrations form one chain. Run one migration gate at a time. The later gate reads the head at that moment for its first `down_revision`. An early part's migrations get their own small gate.
  - Add to ADR 0034's add-a-line list: `core/jobs/schedule.py`, `core/jobs/upkeep_kinds.py`, `core/jobs/catalogue.py`, `core/db/values.py`, `core/db/audit.py`, `worker.py`, `tests/integration/test_isolation.py` and `tests/integration/samples.py`.
  - The seed has one writer at a time. `infra/seed/cellscribe-seed.json` is made by `pnpm run seed:export` from `apps/web/src/dev/seed/`, so two batches never export together.
- **Order note 7 · Ask the user now.** The inputs in section 4 gate parts of every batch: the workbook before 5.2, B13 before 5.3, the Google Cloud project and test key before 5.4 Part D, Jinja2, ReportLab and Inter before 5.6, LangGraph before 5.7, Pillow and the Keycloak secret before 5.8. Asking once now keeps any batch from waiting.
- **Order note 8 · 5.6's review.** If the user agrees to 5.6 decision 9, the board gives 5.6 a short security read beside its QA check. `p56_06`'s view also joins 5.7's security review.

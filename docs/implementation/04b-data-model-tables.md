# Data model: table catalogue by module

Step 1A · 19 Nov 2026 · part 2 of the data model mapping. Part 1 is [04-data-model.md](04-data-model.md): stores and keys, schemas and modules, endpoints by area, row-level security, the migration order, the KPI fact model, retention and the open points. "04 · 9" below means section 9 of part 1; DM and U numbers are points listed there.

All 72 tables of the source are listed here, once each. Nothing is added: no table, column or endpoint below is new.

## How to read the tables

- **Source keys.** DID = Database and Interface Design. ARCH = System Architecture. PLAN = Product Functionality Plan and Email-Triggered Agent. INV = Screen Inventory and Page Map ("J14 [INV]" is the row for screen J14). MP = master prompt. LEAD = the lead architect's direction for step 1A. P, I and S numbers are decisions in `02-conflicts-and-decisions.md`; the inventory's decisions are written "decision I1", because I1 and I2 are also screens.
- **Holds** and **Links to** come from [DID · Table catalogue]. "FK" marks a foreign key in the source's DDL [DID · Schema definitions]. Every other link is the catalogue's "Links to" entry; the source does not say whether it is a foreign key (04 · 9.4, U8).
- **DDL** says whether the source gives the table's DDL. It does for 24 tables; `kpi.cell_day` is described as "the same columns" as `kpi.cell_hour`; 47 have none [DID · Schema definitions].
- **Scope.** "Tenant" means the table carries `workspace_id` and gets forced row-level security. "Organisation" means it does not [DID · Table catalogue; Tenant isolation].
- **Partitions.** Three tables are partitioned by month, and `audit.event` by year once it passes 50 million rows [DID · Table catalogue]. The Scope column says so; every other table is not partitioned.
- **First release.** No source gives a release for a table. The release here is that of the function the table serves, with a label:
  - **confirmed**: a source names the function this table stores, and its release;
  - **inferred**: no source names it, but a function of that release cannot work without it;
  - **decision**: the release hangs on an open decision.
- **Endpoints** come from [DID · Endpoints]. That table names no tables, so each endpoint-to-table link is inferred from the endpoint's stated purpose, except where marked confirmed. Paths sit under `/v1/workspaces/{ws}` unless they start with `/v1`.

## Counts

| Module | Schemas | MVP | V1 | V2 | Decision | Total |
| --- | --- | --- | --- | --- | --- | --- |
| `core/` package | `core`, `audit` | 9 | 1 | 0 | 0 | 10 |
| intake | `intake` | 8 | 0 | 0 | 0 | 8 |
| normalisation | `net`, `kpi` | 8 | 4 | 0 | 1 | 13 |
| analysis | `analysis` | 5 | 1 | 1 | 0 | 7 |
| ai (two tables open: P22) | `ai` | 7 | 2 | 0 | 0 | 9 |
| workflow | `workflow` | 1 | 4 | 0 | 3 | 8 |
| delivery | `delivery` | 3 | 2 | 0 | 0 | 5 |
| field | `field` | 0 | 6 | 1 | 0 | 7 |
| commercial | `commercial` | 0 | 5 | 0 | 0 | 5 |
| **Total** | 11 | **41** | **25** | **2** | **4** | **72** |

- Of the 41 MVP tables, 27 are confirmed and 14 inferred. Of the 25 V1 tables, 20 are confirmed and 5 inferred. Both V2 tables are confirmed.
- The four decision tables are `net.site` (P27) and the three case tables (P8/I5).
- Seven tables are organisation-level, `core.workspace` is the tenant root, and 64 are tenant-scoped [DID · Table catalogue].
- Four of the firm releases carry an open point: `kpi.cell_hour` (DM2), `workflow.issue_state` (DM8), and `net.cell_group` with `net.group_member` (DM6).

## `core/` package: schemas `core` and `audit` (10 tables)

The `core/` package owns both schemas; the `admin` module is the HTTP and service layer over them [LEAD; P24].

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `core.organisation` | The customer that signs the contract | Organisation | — | Yes | **MVP** · inferred. `core.workspace.organisation_id` is `NOT NULL` and references it [DID · Tenancy]; B2 [INV] | None in the endpoints table (04 · 9.3) |
| `core.workspace` | One operator network or business unit; every tenant row points here | Tenant root: keyed by its own `id`, with no `workspace_id` column; not in the source's organisation-level list (04 · U3) | organisation (FK) | Yes | **MVP** · confirmed. Workspaces and roles [PLAN · Functionality map]; B3, I1 [INV] | `GET /v1/me` lists the caller's workspaces. No endpoint creates or changes one (04 · 9.3) |
| `core.app_user` | A person; identity comes from Keycloak | Organisation | — | Yes | **MVP** · confirmed. Workspaces and roles [PLAN · Functionality map]; J3 [INV] | `GET /v1/me`; `GET POST PATCH /members` |
| `core.membership` | A user's role in a workspace; seven role values [DID · Tenancy] | Tenant | workspace (FK); user (FK) | Yes | **MVP** · confirmed. Workspaces and roles [PLAN · Functionality map]; I2 [INV] | `GET POST PATCH /members`; `GET /v1/me` |
| `core.org_admin` | Organisation admins | Organisation | organisation; user | No | **MVP** · inferred. The eighth role is not a value of `core.membership.role` [DID · Tenancy], and I1, I2 and J3 are MVP [INV] | None named; `GET /v1/me` returns roles |
| `core.api_key` | Integration keys, stored hashed, with scopes and expiry | Tenant | workspace | No | **V1** · confirmed. API and MCP server [PLAN · Functionality map]; J15 [INV] | `GET POST DELETE /api-keys`. A key with the `mcp:read` scope opens `/v1/mcp` [DID · MCP server] |
| `core.job` | The work queue, with attempts and the dead-letter state; pruned after 30 days | Tenant by the catalogue's rule; in the DDL `workspace_id` may be empty and has no foreign key (04 · U1) | workspace | Yes | **MVP** · confirmed. "Job queue" in the MVP build order, weeks 3–4 [PLAN · Roadmap]. Its shape hangs on P21 | The job link of a `202` answer [DID · Conventions]; progress on `GET /events`. No job endpoint (04 · 9.3) |
| `core.idempotency` | Stored responses for repeated POST requests; kept 24 hours | Tenant | workspace | No | **MVP** · inferred. Every POST that creates or sends carries `Idempotency-Key` [DID · Conventions] | No endpoint of its own; used by every such POST |
| `core.feature_flag` | Per-workspace switches for gradual rollout | Tenant | workspace | No | **MVP** · inferred. Features open per workspace behind flags [ARCH · Release pipeline]; releases become flags [MP · 2, conflict 3] | None in the endpoints table. LEAD places flags under `admin` |
| `audit.event` | Append-only, hash-chained log of every action | Tenant · by year once it passes 50 million rows | workspace (no foreign key in the DDL) | Yes, with the chain trigger and the grant | **MVP** · confirmed. Audit trail [PLAN · Functionality map]; J14 [INV] | `GET /audit`, `POST /audit/verify` |

## intake: schema `intake` (8 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `intake.source` | A feed (mailbox, SFTP, upload or API) with its matching rules | Tenant | workspace; column map (`kpi.column_map`, which links back: 04 · DM9) | No | **MVP** · confirmed. Hands-off intake [PLAN · Functionality map]; J7 [INV]. Which feed kinds are live in the MVP hangs on decision I8 | `GET POST PATCH /sources`, `POST /sources/{id}/test` |
| `intake.mailbox` | A connected mailbox, its subscription expiry and sync cursor | Tenant | source, in the catalogue. The DDL has `workspace_id` (FK to `core.workspace`) and no source column (04 · DM9) | Yes | **MVP** · confirmed. Hosted mailbox [ARCH · Integrations]; B3 [INV] | `GET POST /mailboxes` |
| `intake.mail_thread` | A conversation, its email type and linked case | Tenant | mailbox (FK); case (FK to `workflow.case_item`, may be empty; P8/I5) | Yes | **MVP** · confirmed. Email agent [PLAN · Functionality map]; F2 [INV] | `GET /threads`, `GET /threads/{id}` |
| `intake.mail_message` | One email: authentication results, gate verdict, raw message key | Tenant | thread (FK); mailbox (FK) | Yes | **MVP** · confirmed. Email agent; the code gate and quarantine [PLAN · Step by step]; F3, F7 [INV] | `GET /threads/{id}`. Written through `POST /v1/hooks/mail-routing` (MVP), `/graph` and `/gmail` (V1) |
| `intake.attachment` | A file on an email, its hash and scan result | Tenant | message; file | No | **MVP** · inferred. The KPI report arrives as an attachment [PLAN · What it handles] | `GET /threads/{id}` |
| `intake.file` | Any received file, keyed by SHA-256 | Tenant | source | No | **MVP** · confirmed. Hands-off intake: "never processes the same file twice" [PLAN · Functionality map]; E3 [INV] | `POST /files` |
| `intake.load` | One parse of a file: counts, health score, period covered, superseding load | Tenant | file. Fact rows carry its ID without a foreign key [DID · Network and KPI facts] | No | **MVP** · confirmed. Data health gate [PLAN · Functionality map]; E4 [INV] | `GET /loads`, `GET /loads/{id}` |
| `intake.reject` | Rows that failed checks, with reasons; kept 90 days | Tenant | load | No | **MVP** · inferred. When a file will not parse, the admin gets "the reason and the row numbers" [ARCH · When things go wrong] | `GET /loads/{id}` ("load status with rejected rows") |

## normalisation: schemas `net` and `kpi` (13 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `net.site` | A physical site with coordinates | Tenant | workspace (FK) | Yes | **Decision P27.** V1 by Site and topology layer [PLAN · Functionality map] and J9 [INV]; MVP by the Site database row [ARCH · Integrations]. `net.cell.site_id` references it | `GET /cells`, `GET /cells/{id}`, `GET /cells/near`, `POST /topology-imports` |
| `net.cell` | A radio cell with technology, band, PCI and azimuth; integer key for fact rows | Tenant | workspace (FK); site (FK, may be empty) | Yes | **MVP** · inferred. Every fact row and every issue is keyed by `cell_id` [DID · Network and KPI facts; Analysis] | `GET /cells`, `GET /cells/{id}`, `GET /cells/near`, `GET /cells/{id}/series`, `POST /topology-imports` |
| `net.cell_group` | Regions, clusters, vendors and custom groups | Tenant | workspace (FK) | Yes | **MVP** · inferred. An alert fires "when a cluster crosses a limit" [PLAN · Functionality map, Schedules and alert rules]; M5, J12 [INV]. The cell-to-cluster mapping itself is V1 (04 · DM6) | `GET /groups/{id}/series`. No endpoint lists or edits groups (04 · 9.3) |
| `net.group_member` | Which cells belong to which groups | Tenant | group (FK); cell (FK) | Yes | **MVP** · inferred. As `net.cell_group` | Read by `GET /groups/{id}/series` and `POST /kpi-queries` |
| `net.neighbour` | Neighbour relations between cells | Tenant | cell; cell | No | **V1** · confirmed. Neighbour and handover analysis; Site and topology layer [PLAN · Functionality map] | None named. Tool `neighbour_check` [ARCH · Tool catalogue] |
| `net.config_change` | Parameter and hardware changes seen in configuration exports | Tenant | cell | No | **V1** · confirmed. Alarms, configuration and tickets; "What changed?" [PLAN · Functionality map]; OSS configuration exports [ARCH · Integrations] | `GET /cells/{id}` ("changes"). Tool `what_changed` |
| `net.alarm` | Alarms with raise and clear times | Tenant | cell | No | **V1** · confirmed. Alarms, configuration and tickets [PLAN · Functionality map]; OSS alarms [ARCH · Integrations] | `GET /cells/{id}` ("alarms"). Tools `outage_status`, `what_changed` |
| `kpi.column_map` | Vendor headers mapped to KPI slots, versioned | Tenant | source (`intake.source`, which links back: 04 · DM9) | No | **MVP** · inferred. A file cannot load without its column mapping, and J8 is MVP [INV]. Mapping for more vendors is V1 [PLAN · Functionality map, Vendor KPI mapping] | `GET POST PATCH /sources` ("feeds and mapping"), `POST /sources/{id}/test` |
| `kpi.definition` | The KPI catalogue: slot, unit, direction, aggregation rule, thresholds | Tenant | workspace (FK) | Yes | **MVP** · confirmed. "KPI dictionary" in the MVP build order, weeks 1–2 [PLAN · Roadmap] | `GET /kpis`, `PATCH /kpis/{slot}` |
| `kpi.cell_hour` | Hourly facts: one row per cell and hour holding every KPI | Tenant · monthly partitions on `period_start` | cell; load (keys, no foreign keys) | Yes | **V1** · inferred. Hourly and 15-minute data [PLAN · Functionality map]; the MVP data is the daily workbook [PLAN · Roadmap, diagram]. Open: 04 · DM2 | `GET /cells/{id}/series`, `GET /groups/{id}/series`, `POST /kpi-queries` |
| `kpi.cell_day` | Daily facts, same shape | Tenant · monthly partitions | cell; load (keys, no foreign keys) | "The same columns, keyed by the start of the local day" | **MVP** · confirmed. The MVP data is the "Daily Huawei NR workbook" [PLAN · Roadmap, diagram] | As `kpi.cell_hour` |
| `kpi.group_day` | Daily rollups per group, by ratio of sums | Tenant; not in the partitioned list (04 · DM9) | group | No | **MVP** · inferred. A group alert needs a group KPI: M5, J12 [INV] | `GET /groups/{id}/series` |
| `kpi.baseline` | Each cell's normal range per KPI over 28 days, with an hour-of-day profile | Tenant | cell; KPI (keys, no foreign keys in the DDL) | Yes [DID · Rollups and baselines] | **MVP** · confirmed. Per-cell baselines [PLAN · Functionality map]. Its shape is open: 04 · DM3 | `GET /cells/{id}/series` ("time series with the normal band") |

## analysis: schema `analysis` (7 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `analysis.run` | One analysis pass and the model versions it used | Tenant | workspace (FK) | Yes | **MVP** · inferred. Every issue belongs to a run [DID · Analysis]; E1, E5 [INV] | `POST /runs`, `GET /runs/{id}`. No endpoint lists runs (04 · 9.3) |
| `analysis.issue` | A ranked problem: one cell, one KPI, one day, with impact and severity | Tenant | run (FK); cell (FK); KPI (FK on workspace and slot); episode (FK) | Yes | **MVP** · confirmed. Impact-ranked worklist [PLAN · Functionality map]; E6, D4 [INV] | `GET /issues`, `GET /issues/{id}`. Confirmed: "The worklist reads analysis.issue" [DID · Indexes and queries] |
| `analysis.episode` | A continuous stretch of degradation | Tenant | cell (FK); KPI (slot, no foreign key) | Yes | **MVP** · confirmed. The MVP ranking "folds network-wide drops into one episode" [PLAN · Functionality map]; E6 [INV]. Its grain is open: 04 · DM4 | `GET /issues` (the `episode` field [DID · Examples]) |
| `analysis.cause` | Likely causes with probabilities and evidence | Tenant | issue | No | **MVP** · confirmed. Likely cause with confidence [PLAN · Functionality map]; D4 [INV] | `GET /issues`, `GET /issues/{id}` |
| `analysis.forecast` | Congestion risk per cell for the coming days; kept 90 days | Tenant | cell | No | **V1** · confirmed. Capacity forecast [PLAN · Functionality map]; D8 [INV] | None in the endpoints table (04 · 9.3) |
| `analysis.anomaly` | Unusual patterns from the anomaly model | Tenant | cell | No | **V2** · confirmed. Anomaly detection [PLAN · Functionality map] | None in the endpoints table |
| `analysis.model_version` | Trained models with metrics and status | Tenant | workspace | No | **MVP** · inferred. `analysis.run.model_versions` is `NOT NULL` [DID · Analysis]; the MVP cause model is trained and retrained [PLAN · Functionality map, Likely cause with confidence] | None in the endpoints table |

## ai: schema `ai` (9 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `ai.facts_packet` | The exact numbers given to the model, with their hash | Tenant | issue or report (`analysis.issue` or `delivery.report`) | No | **MVP** · confirmed. Grounded notes [PLAN · Functionality map] | `GET /reports/{id}` (the draft beside its facts). `POST /questions` in V1 |
| `ai.note` | Generated text: the draft, each edit and the approved version | Tenant | facts packet | No | **MVP** · confirmed. Grounded notes; Approval and feedback [PLAN · Functionality map]; D4 [INV] | `PATCH /notes/{id}`; `GET /reports/{id}` |
| `ai.number_check` | The checker's result for each attempt | Tenant | note | No | **MVP** · confirmed. Grounded notes: "every number checked" [PLAN · Functionality map] | `GET /reports`, `GET /reports/{id}` ("drafts with their number-check results") |
| `ai.model_call` | Model, version, tokens, latency and cost; prompts kept 90 days | Tenant | workspace | No | **MVP** · inferred. The audit trail logs model version, prompt and output [PLAN · Functionality map, Audit trail]; J21 shows AI spend [INV] | None in the endpoints table |
| `ai.label` | Engineers' verdicts on causes and notes, used for retraining | Tenant | issue (`analysis.issue`); note | No | **MVP** · confirmed. Approval and feedback [PLAN · Functionality map]; O7, O8 [INV] | `POST /issues/{id}/labels` |
| `ai.kb_document` | Runbooks, vendor guides and past reports | Tenant | workspace | No | **V1** · confirmed. Knowledge base [PLAN · Functionality map]; D12 [INV] | None in the endpoints table (04 · 9.3) |
| `ai.kb_chunk` | Retrieval chunks with embeddings (pgvector) | Tenant | document | No | **V1** · confirmed. Knowledge base [PLAN · Functionality map] | None named; read by `POST /questions` |

### The two agent tables (schema `agent`, P22)

Both sit in schema `ai` in the source [DID · Table catalogue; Mail and the agent]. P22 (b), accepted, moves them to a new `agent` schema that the agent module owns; the names below are the source's [02 · P22; 07b] (1C).

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `ai.agent_run` | One run per inbound email: state, autonomy level, budgets used | Tenant | message (unique FK to `intake.mail_message`) | Yes | **MVP** · confirmed. Email agent [PLAN · Functionality map]; F3 [INV] | `GET /agent-runs/{id}` |
| `ai.tool_call` | One tool use inside a run, with redacted inputs and outputs | Tenant | run | No | **MVP** · confirmed. F3 lists the tools run [INV] | `GET /agent-runs/{id}` ("each run's steps and tool calls") |

## workflow: schema `workflow` (8 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `workflow.issue_state` | Triage state of each issue, with the dismissal reason | Tenant | issue (`analysis.issue`) | No | **V1** · inferred. Triage belongs to the Worklist page, D2 [INV]; MVP if decision I1 brings the page forward. See 04 · DM8 | `PATCH /issues/{id}`; the `state` field of `GET /issues` |
| `workflow.case_item` | A case: tracked work from issues, emails, complaints or by hand | Tenant | owner (FK to `core.app_user`) | Yes | **Decision P8/I5.** Referenced by `intake.mail_thread` (MVP) and `workflow.change` (V1) | `GET POST /cases`, `GET PATCH /cases/{id}` |
| `workflow.case_issue` | Issues linked to a case | Tenant | case; issue | No | **Decision P8/I5** | `GET /cases/{id}`; the `case_id` field of `GET /issues` |
| `workflow.case_event` | The case timeline: comments, state changes, links | Tenant | case | No | **Decision P8/I5** | `GET /cases/{id}` |
| `workflow.change` | A registered change: cells, time, judging window, rollback | Tenant | case (FK, may be empty) | Yes | **V1** · confirmed. Fix verification [PLAN · Functionality map]; D9 [INV] | `POST /cases/{id}/changes` only (04 · 9.1, P8/I5) |
| `workflow.verification` | The before-and-after verdict for a change, from OSS and field data | Tenant | change (FK) | Yes | **V1** · confirmed. Fix verification [PLAN · Functionality map]; D10 [INV] | `GET /verifications/{id}` |
| `workflow.approval` | Approvals asked and decided: replies, P1 tickets, compliance packs, change drafts | Tenant | its subject, by type and ID (no foreign key); decider (FK to `core.app_user`) | Yes | **MVP** · confirmed. Approval and feedback [PLAN · Functionality map]; E7 [INV] | `GET /approvals`, `POST /approvals/{id}/decision` |
| `workflow.ticket_link` | Links to client tickets and their sync state | Tenant | case (P8/I5) | No | **V1** · confirmed. Ticketing integration [PLAN · Functionality map] | None in the endpoints table |

## delivery: schema `delivery` (5 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `delivery.recipient_list` | Named lists the agent may send to | Tenant | workspace | No | **MVP** · confirmed. J11 [INV]; replies go "to the approved internal list" [PLAN · What it handles] | None in the endpoints table (04 · 9.3) |
| `delivery.report` | Compiled outputs: daily reply, compliance pack, verification report | Tenant | run (`analysis.run`) | No | **MVP** · confirmed. Reports [PLAN · Functionality map]; G1, G2 [INV] | `GET /reports`, `GET /reports/{id}`, `GET /reports/{id}/file` |
| `delivery.outbound` | Every email, chat post and ticket update sent | Tenant | report or agent run | No | **MVP** · confirmed. F6, M4, M6 [INV] | None in the endpoints table (04 · 9.3) |
| `delivery.webhook` | Client webhook endpoints and their secrets | Tenant | workspace | No | **V1** · inferred. The Integrations area arrives with J15 [INV]; API and MCP server [PLAN · Functionality map] | `GET POST /webhooks` |
| `delivery.webhook_delivery` | Delivery attempts and responses; kept 30 days | Tenant | webhook | No | **V1** · inferred. As `delivery.webhook` | None in the endpoints table |

## field: schema `field` (7 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `field.device` | An enrolled phone: model, OS, app version | Tenant | user (`core.app_user`) | No | **V1** · confirmed. J16, K1 [INV]; Field app [ARCH · Integrations] | `POST /devices` |
| `field.test_plan` | A reusable test script | Tenant | workspace | No | **V1** · confirmed. Live radio view and tests run "a saved script" [PLAN · What it does] | None named. Plans download with visits [DID · Offline and sync] |
| `field.visit` | A trip to cells or a site, from a case, a complaint or a change | Tenant | case (P8/I5); change (`workflow.change`) | No | **V1** · confirmed. K2, K3, K13 [INV] | `GET /visits` |
| `field.session` | One recording run on a phone during a visit | Tenant | visit; device; plan | No | **V1** · confirmed. K5, K14 [INV] | `POST /sessions` |
| `field.sample` | Radio readings with place and time | Tenant · monthly partitions | session | No | **V1** · confirmed. K4 [INV]; Live radio view and tests [PLAN · Functionality map] | `POST /sessions/{id}/samples` (idempotent by sample ID) |
| `field.test_result` | Speed, latency and web test results | Tenant | session | No | **V1** · confirmed. K5, K6 [INV] | `POST /sessions/{id}/results` |
| `field.photo` | Photos and notes with time and place | Tenant | visit | No | **V2** · confirmed. Investigation kit [PLAN · Functionality map]; K11 and correction 4 [INV]. See 04 · DM12 | `POST /visits/{id}/photos` |

## commercial: schema `commercial` (5 tables)

| Table | Holds | Scope | Links to | DDL | First release · basis | Endpoints |
| --- | --- | --- | --- | --- | --- | --- |
| `commercial.plan` | Tiers with their limits and features | Organisation | — | No | **V1** · confirmed. Plans and metering [PLAN · Functionality map]; J18 [INV]. See 04 · DM11 | None in the endpoints table (04 · 9.3) |
| `commercial.subscription` | An organisation's plan, term and billing reference | Organisation | organisation; plan | No | **V1** · confirmed. Plans and metering [PLAN · Functionality map] | None named; kept current through `POST /v1/hooks/billing` |
| `commercial.licence` | Signed licence files issued for self-hosted installs | Organisation | organisation | No | **V1** · confirmed. Licence keys [PLAN · Functionality map]; J19 [INV] | `GET /licence` |
| `commercial.usage_day` | Active cells, reports and model tokens per workspace per day | Tenant | workspace | No | **V1** · inferred. Cell-count metering is part of Plans and metering [PLAN · Functionality map] | `GET /usage` |
| `commercial.billing_event` | Webhooks received from the billing provider | Organisation | organisation | No | **V1** · confirmed. Billing provider [ARCH · Integrations] | `POST /v1/hooks/billing` |

## Values inside MVP tables that wait for a later release

A table that ships in the MVP can hold values that no MVP function uses yet. The DDL lists them all [DID · Schema definitions]; the releases come from the other sources.

| Table · column | Used in the MVP | Later | Source of the release |
| --- | --- | --- | --- |
| `intake.mailbox.kind` | `routing` (the hosted mailbox) | `graph`, `gmail`, `imap` in V1 | [ARCH · Integrations] |
| `intake.source` feed kind (no DDL) | Upload and mailbox | SFTP and scheduled pulls: decision I8 | [INV · Release scope check; Decisions 8] |
| `workflow.approval.subject_type` | `reply`, `report` | `ticket` and `compliance_pack` in V1; `change_draft` in V2 | [INV · E7] |
| `analysis.run.kind` | `daily`, `ad_hoc` | `verification` in V1 | [PLAN · Functionality map, Fix verification] |
| `ai.agent_run.autonomy` | `observe`, `advise` | `act_with_approval` in V1 and V2; `act` later | [PLAN · Autonomy, step by step] |
| `delivery.report` kinds (no DDL) | Daily, weekly, monthly and on demand [INV · G1; 02 · N16] (1C) | Compliance pack and verification report in V1 | [PLAN · Functionality map, QoS compliance pack; Fix verification] |
| `delivery.outbound` channels (no DDL) | Email | Chat posts and ticket updates in V1 | [PLAN · Functionality map, Chat channels; Ticketing integration] |
| `core.membership.role` | Seven values; `field_engineer` has no MVP screen | The field app is V1 | [DID · Tenancy; INV · K] |

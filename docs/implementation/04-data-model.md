# Data model mapping

Step 1A · 19 Nov 2026 · part 1 of 2. Tables → modules → endpoints, row-level security and the migration order, written for the backend architecture (1B), the specs (1C) and the Phase 4 migrations. Part 2 is the table catalogue: [04b-data-model-tables.md](04b-data-model-tables.md).

This document maps; it does not design. Every statement names its source and heading in brackets. No table, column or endpoint is added to the sources. Where sources disagree, both statements are listed in section 9 and nothing is resolved here.

- **Source keys.** DID = Database and Interface Design. ARCH = System Architecture. PLAN = Product Functionality Plan and Email-Triggered Agent. INV = Screen Inventory and Page Map ("J14 [INV]" is the row for screen J14). MP = master prompt. LEAD = the lead architect's direction for step 1A. P, I and S numbers are decisions in `02-conflicts-and-decisions.md`; the inventory's decisions are written "decision I1", because I1 and I2 are also screens.
- **Labels.** **confirmed**: named in a source. **inferred**: not named, but a confirmed function cannot work without it. **decision**: needs the user.
- **Releases.** No source tags a table or an endpoint with a release. Each release below is that of the function served, as the catalogue explains.

## 1. Stores and keys

| Store | Holds | Notes |
| --- | --- | --- |
| PostgreSQL | Tenants, topology, KPI facts, analysis results, cases, mail metadata, agent runs, the job queue and the audit chain | The system of record. A job commits in the same transaction as the data that caused it [DID · Stores] |
| pgvector, inside PostgreSQL | Embeddings of runbooks, vendor guides and past reports | Shares the database's backups and isolation [DID · Stores]. First needed by `ai.kb_chunk`, a V1 table (catalogue) |
| Object storage | Raw files and emails, attachments, reports, photos, backups | Keys start with the workspace ID; links are signed for 10 minutes [DID · Stores]. One storage interface over R2, the client's S3, local disk or SeaweedFS [ARCH · Runtime services] |
| ClickHouse, optional | KPI facts for very large networks | Fed from the same loads [DID · Stores]; see section 7 |
| SQLite on each phone | Assigned visits, test plans, unsent samples and photos | Seven days of field work without signal [DID · Stores]. The field app is V1 [PLAN · Functionality map] |

- There is no Redis. The queue, locks and rate-limit counters live in PostgreSQL (SKIP LOCKED and advisory locks); caches live in process memory [DID · Stores].
- Rows hold keys to objects, not the objects: `intake.mail_message.raw_key` points at the raw message. Connector credentials are envelope-encrypted and stored apart; a row holds a reference only (`intake.mailbox.secret_ref`) [DID · Mail and the agent; ARCH · Security, Secrets].

**Key types**

- Primary keys are UUIDv7, made by the application: time-ordered, and safe to create offline on a phone [DID · Schemas and keys]. Samples, results and photos get theirs on the phone, so uploads are idempotent [DID · Offline and sync].
- Fact tables use compact keys instead: an integer `cell_id` and a small-integer KPI slot [DID · Schemas and keys].
- Keys in the DDL that are not a single UUID: `net.cell.id` (integer identity), `core.job.id` (bigint identity), `audit.event` (`workspace_id`, `seq`), `core.membership` (`workspace_id`, `user_id`), `kpi.definition` (`workspace_id`, `slot`), `net.group_member` (`group_id`, `cell_id`), the fact tables (`workspace_id`, `cell_id`, `period_start`) and `kpi.baseline` (`workspace_id`, `cell_id`, `slot`) [DID · Tenancy; Network and KPI facts; Job queue; Audit chain; Rollups and baselines].
- `net.cell.id` comes from one sequence for all workspaces, and it appears in paths and answers (`/cells/{id}`, `"id": 4182`) [DID · Network and KPI facts; Endpoints; Examples].

**Natural keys.** They stay unique per workspace [DID · Schemas and keys].

| Natural key | Constraint in the DDL | Source |
| --- | --- | --- |
| Cell name; site code; group name per kind; KPI code | `UNIQUE (workspace_id, name)` on `net.cell`; `(workspace_id, code)` on `net.site`; `(workspace_id, kind, name)` on `net.cell_group`; `(workspace_id, code)` on `kpi.definition` | [DID · Network and KPI facts] |
| File SHA-256 per workspace | Stated; `intake.file` has no DDL | [DID · Schemas and keys] |
| Message-ID per mailbox; thread key per mailbox; one agent run per inbound email | `UNIQUE (mailbox_id, internet_message_id)` on `intake.mail_message`; `(mailbox_id, thread_key)` on `intake.mail_thread`; `message_id … UNIQUE` on `ai.agent_run` | [DID · Mail and the agent] |
| One issue per run, cell and KPI | `UNIQUE (run_id, cell_id, slot)` on `analysis.issue` | [DID · Analysis] |
| Identity subject; email | `idp_subject … UNIQUE` and a unique index on `lower(email)` on `core.app_user` | [DID · Tenancy] |
| Job dedupe key | `dedupe_key text UNIQUE` on `core.job`, for example `'ingest:'` and the file's SHA-256 (DM9) | [DID · Job queue] |

## 2. Schemas and owning modules

| Schema | Tables | Owner in this build | Holds | Scope |
| --- | --- | --- | --- | --- |
| `core` | 9 | The `core/` package; the `admin` module is the HTTP and service layer over it | Organisations, workspaces, users, memberships, organisation admins, keys, jobs, idempotency records, flags | `organisation`, `app_user` and `org_admin` are organisation-level; `workspace` is the tenant root; the other five are tenant-scoped |
| `audit` | 1 | The `core/` package, read through `admin` | The audit chain | Tenant |
| `intake` | 8 | intake | Sources, mailboxes, threads, messages, attachments, files, loads, rejected rows | Tenant |
| `net` | 7 | normalisation | Sites, cells, groups, neighbours, configuration changes, alarms | Tenant |
| `kpi` | 6 | normalisation | Column maps, the KPI catalogue, hourly and daily facts, group rollups, baselines | Tenant |
| `analysis` | 7 | analysis | Runs, issues, episodes, causes, forecasts, anomalies, model versions | Tenant |
| `ai` | 9 | ai; two tables are open (P22, below) | Facts packets, notes, number checks, model calls, labels, the knowledge base, agent runs, tool calls | Tenant |
| `workflow` | 8 | workflow | Issue states, cases, changes, verifications, approvals, ticket links | Tenant |
| `delivery` | 5 | delivery | Recipient lists, reports, outbound messages, webhooks and their deliveries | Tenant |
| `field` | 7 | field | Devices, test plans, visits, sessions, samples, test results, photos | Tenant |
| `commercial` | 5 | commercial | Plans, subscriptions, licences, usage, billing events | `usage_day` is tenant-scoped; the other four are organisation-level |

Sources: schemas and counts [DID · Schemas and keys; Table catalogue]; owners [LEAD; ARCH · Modules inside the codebase]; scope [DID · Table catalogue].

- The source has eight modules and a shared platform module that owns `core` and `audit` [ARCH · Modules inside the codebase]. This build has ten modules and a `core/` package [MP · 5]. The two extra modules, `agent` and `admin`, own no schema in the source; the mapping above is the lead architect's [LEAD] and is recorded as P22 and P24.
- Four rules keep the monolith modular [ARCH · Modules inside the codebase]: a module writes only its own schemas, and others call its service functions or read its published views; work that crosses modules travels as a job row written in the same transaction, never as a write into another module's tables; import rules run in CI; any module can move to its own process without a rewrite. Inside a module the layering is router → service → repository [MP · 5]. The source's DDL defines no view [DID · Schema definitions].

### Open decision P22: where the agent's two tables live

The source keeps `agent_run` and `tool_call` in schema `ai` [DID · Table catalogue; Mail and the agent]. This build has a separate `agent` module (email agent states, release rules, quarantine handling) [MP · 5; LEAD]. This document does not choose; the decision is recorded as P22.

| | (a) Keep both tables in `ai` | (b) Move both to a new `agent` schema |
| --- | --- | --- |
| How the agent module reaches them | Through the ai module's service: every state change, budget count and tool call is a call into ai [ARCH · Modules inside the codebase, rule 1] | Directly: it owns them |
| Against the source | Same schemas, names and DDL as the source [DID · Schema definitions]. The source's AI module also does "the agent graph" [ARCH · Modules inside the codebase] | A twelfth schema; the two table names differ from the source's DDL |
| Against the module rule | The agent module owns no schema and writes no table | The agent module owns a schema, as intake, analysis, ai, workflow, delivery, field and commercial each do [LEAD] |
| What stays in `ai` | All nine tables | Seven: facts packets, notes, number checks, model calls, labels, documents, chunks |

The same under both: `agent_run.message_id` references `intake.mail_message`, a link across schemas [DID · Mail and the agent]; `delivery.outbound` links to "report or agent run" [DID · Table catalogue]; the audit actor is written `'agent:<run ID>'` [DID · Audit chain]; the graph's checkpoints are stored in PostgreSQL, in a place no source names (U6) [ARCH · Key decisions 8]; the two tables come after the mail tables in the migration order (section 6).

### Links and writes that cross a module line

Links into `core` (workspace, user, organisation) are left out; every module has them.

| From | To | Kind | Source |
| --- | --- | --- | --- |
| `intake.mail_thread.case_id` | `workflow.case_item` | Foreign key | [DID · Mail and the agent] |
| `intake.source` | `kpi.column_map`, and back | Catalogue links, both ways (DM9) | [DID · Table catalogue] |
| `kpi.cell_hour`, `kpi.cell_day` | `intake.load` | Key without a foreign key; the loader checks it | [DID · Network and KPI facts; Rules the model enforces] |
| `analysis.episode`, `analysis.issue` | `net.cell`; the issue also `kpi.definition` | Foreign keys | [DID · Analysis] |
| `analysis.forecast`, `analysis.anomaly` | `net.cell` | Catalogue links | [DID · Table catalogue] |
| `ai.facts_packet`; `ai.label` | `analysis.issue` or `delivery.report`; `analysis.issue` | Catalogue links | [DID · Table catalogue] |
| `ai.agent_run.message_id` | `intake.mail_message` | Unique foreign key | [DID · Mail and the agent] |
| `workflow.issue_state`, `workflow.case_issue` | `analysis.issue` | Catalogue links | [DID · Table catalogue] |
| `workflow.approval` | Its subject, by `subject_type` and `subject_id` | No foreign key (U5) | [DID · Workflow; Rules the model enforces] |
| `delivery.report`; `delivery.outbound` | `analysis.run`; a report or an agent run | Catalogue links | [DID · Table catalogue] |
| `field.visit` | `workflow.case_item`, `workflow.change` | Catalogue links | [DID · Table catalogue] |

Work the sources describe that ends in another module's table. By the rules above each must go through that module's service or a job; which of the two is for step 1B.

- The daily flow hands over by job: ingest, then analyse, then notes [ARCH · Data flows, diagram]. Job kinds in the DDL are `'ingest'`, `'analyse'`, `'notes'`, `'agent'`, `'send'` [DID · Job queue].
- The agent's write tools: `ingest_attachment` (into the KPI store), `register_change`, `upsert_ticket` and `send_reply` [ARCH · Tool catalogue].
- The data-health score sits on `intake.load` [DID · Table catalogue], and Phase 5 builds data health with normalisation [MP · 10].
- `workflow.issue_state` holds one row per issue [DID · Table catalogue], and issues are made by analysis [ARCH · Modules inside the codebase].
- Analysis computes the before-and-after statistics; the verdict is stored in `workflow.verification` [ARCH · Modules inside the codebase; DID · Workflow].
- An approval decision resumes a paused agent run [ARCH · Agent design, States].
- Baselines leave out days with an open change on the cell [DID · Rollups and baselines], so the baseline job reads registered changes (inferred).
- `commercial.usage_day` counts active cells, reports and model tokens [DID · Table catalogue; ARCH · Other flows, Licence and metering].
- Every state change, tool call, model call, approval and admin action writes to `audit.event` [ARCH · Security, Audit trail].

## 3. Table catalogue by module

The catalogue is in [04b-data-model-tables.md](04b-data-model-tables.md). For each of the 72 tables it gives the purpose, the scope and partitioning, the links, whether the source gives DDL, the first release with its basis and label, and the endpoints.

- **By release:** 41 MVP (27 confirmed, 14 inferred), 25 V1 (20 confirmed, 5 inferred), 2 V2 (both confirmed), and 4 that wait for a decision: `net.site` (P27) and `workflow.case_item`, `workflow.case_issue`, `workflow.case_event` (P8/I5).
- **By DDL and scope:** the source gives DDL for 24 tables and describes `kpi.cell_day` by reference; 47 tables have a catalogue line only [DID · Schema definitions]. Seven tables are organisation-level, `core.workspace` is the tenant root, and 64 carry `workspace_id` [DID · Table catalogue].

## 4. Endpoints by area

Areas, endpoints, purposes and callers are the source's [DID · Endpoints; Webhooks; MCP server]. The module follows the owner of the tables [LEAD]. The tables behind each area are inferred from its stated purpose. Paths sit under `/v1/workspaces/{ws}` unless they start with `/v1`. In this build the contract is written first and the code must match it (S10); the source generates it from the code [DID · API design].

| Area | Endpoints | Module | Tables behind them | Who may call | Release |
| --- | --- | --- | --- | --- | --- |
| Session | `GET /v1/me` | Not named by LEAD (U13) | `core.app_user`, `core.membership`, `core.workspace`, `core.org_admin` | Anyone signed in | MVP (B4, O1 [INV]) |
| Sources and loads | `GET POST PATCH /sources`, `POST /sources/{id}/test`, `POST /files`, `GET /loads`, `GET /loads/{id}` | intake; the mapping is normalisation's table (U13) | `intake.source`, `intake.file`, `intake.load`, `intake.reject`, `kpi.column_map` | Workspace admin; engineers read | MVP (J7, J8, E3, E4 [INV]) |
| KPIs | `GET /kpis`, `PATCH /kpis/{slot}`, `GET /cells/{id}/series`, `GET /groups/{id}/series`, `POST /kpi-queries` | normalisation | `kpi.definition`, `kpi.cell_day`, `kpi.cell_hour`, `kpi.group_day`, `kpi.baseline`, `net.cell`, `net.group_member` | Engineer; admins change thresholds | MVP for the catalogue, thresholds and cell series (J6, D4 [INV]). No MVP screen names the group series or `/kpi-queries`: V1, inferred (D6, H1 [INV]) |
| Network | `GET /cells`, `GET /cells/{id}`, `GET /cells/near`, `POST /topology-imports` | normalisation; the cell page reads two other schemas (U13) | `net.cell`, `net.site`, `net.neighbour`, `net.config_change`, `net.alarm`. The cell page also shows open issues and changes (`analysis.issue`, `workflow.change`) | Engineer; care agent for `/cells/near` | V1 (D5, J9 [INV]). `/topology-imports` and `/cells/near` hang on P27 and DM1 |
| Worklist | `GET /issues`, `GET /issues/{id}`, `PATCH /issues/{id}`, `POST /issues/{id}/labels` | analysis for the reads; the two writes land in workflow and ai (U13) | `analysis.issue`, `analysis.cause`, `analysis.episode`; `workflow.issue_state` (PATCH); `ai.label` (labels); `workflow.case_issue` (`case_id`); names from `net.cell`, `net.site`, `kpi.definition` [DID · Examples] | Engineer | Reads and labels: MVP (E6, D4, O8 [INV]). PATCH: V1 (decision I1; DM8) |
| Analysis | `POST /runs`, `GET /runs/{id}` | analysis | `analysis.run`; `core.job` for the `202` answer | Engineer | MVP (E2, E5 [INV]) |
| Cases and changes | `GET POST /cases`, `GET PATCH /cases/{id}`, `POST /cases/{id}/changes`, `GET /verifications/{id}` | workflow | `workflow.case_item`, `workflow.case_issue`, `workflow.case_event`, `workflow.change`, `workflow.verification` | Engineer | Cases: P8/I5. Changes and verifications: V1 (D9, D10 [INV]) |
| Reports and notes | `GET /reports`, `GET /reports/{id}`, `PATCH /notes/{id}`, `GET /reports/{id}/file` | delivery for `/reports`; ai for `/notes` | `delivery.report`; `ai.note`, `ai.number_check`, `ai.facts_packet` | Engineers edit; reviewers approve | MVP (G1, G2, D4 [INV]). File formats: S9 |
| Approvals | `GET /approvals`, `POST /approvals/{id}/decision` | workflow | `workflow.approval` | Reviewer or manager, by type | MVP (E7 [INV]). Subject types by release: catalogue, last table |
| Mail and agent | `GET POST /mailboxes`, `GET /threads`, `GET /threads/{id}`, `GET /agent-runs/{id}` | intake for mailboxes and threads; agent for runs | `intake.mailbox`, `intake.mail_thread`, `intake.mail_message`, `intake.attachment`; `ai.agent_run`, `ai.tool_call` (P22) | Workspace admin; engineers read | MVP (F1 to F3, F7, J7 [INV]) |
| Questions | `POST /questions` | ai | `ai.facts_packet`, `ai.model_call`, `ai.kb_document`, `ai.kb_chunk`; data through the other modules' services | Engineer, manager | V1 (Ask CellScribe [PLAN · Functionality map]; D11 [INV]) |
| Field | `POST /devices`, `GET /visits`, `POST /sessions`, `POST /sessions/{id}/samples`, `POST /sessions/{id}/results`, `POST /visits/{id}/photos` | field | `field.device`, `field.visit`, `field.test_plan`, `field.session`, `field.sample`, `field.test_result`, `field.photo` | Field engineer | V1 (K1 to K9 [INV]); photos V2 (K11 [INV]) |
| Integrations | `GET POST /webhooks`, `GET POST /integrations`, `POST /integrations/{id}/test` | delivery for webhooks; `/integrations` has no table (9.3, U13) | `delivery.webhook`, `delivery.webhook_delivery` | Workspace admin | V1 (J15 [INV]) |
| Administration | `GET POST PATCH /members`, `GET POST DELETE /api-keys`, `GET /usage`, `GET /audit`, `POST /audit/verify`, `GET /licence` | admin [LEAD]; usage and licence are commercial's tables (U13) | `core.membership`, `core.app_user`, `core.api_key`, `audit.event`, `commercial.usage_day`, `commercial.licence` | Workspace or organisation admin | Members and audit: MVP (J3, I2, J14 [INV]). Keys, usage and licence: V1 (J15, J18, J19 [INV]) |
| Events | `GET /events` | Not named by LEAD (U13) | `core.job` for job progress; the feed for new issues, approvals and report status is not stated (U7) | Any member | MVP, inferred (E5, O3 [INV]) |
| Inbound hooks | `POST /v1/hooks/mail-routing`, `/graph`, `/gmail`, `/billing` | intake for mail; commercial for billing | `intake.mail_message`, `intake.mail_thread`, `intake.attachment`, `core.job`; `commercial.billing_event`, `commercial.subscription` | Providers only, each checked by signature or validation token | `mail-routing`: MVP. `graph`, `gmail`, `billing`: V1 [ARCH · Integrations] |
| MCP server | `/v1/mcp` | Not named by LEAD (U13) | The nine read-only tools read loads, topology, KPI facts, baselines and issues [ARCH · Tool catalogue] | OAuth client credentials, or a key with the `mcp:read` scope | V1 (API and MCP server [PLAN · Functionality map]) |
| Outbound webhooks | Events `issue.created`, `report.ready`, `report.sent`, `approval.requested`, `approval.decided`, `case.updated`, `verification.completed`, `load.failed` | delivery | `delivery.webhook`, `delivery.webhook_delivery` | Client endpoints; each delivery is signed | V1, inferred (J15 [INV]). `case.updated` hangs on P8/I5 |

Conventions that reach the tables [DID · Conventions]:

- People send OIDC bearer tokens from Keycloak; machines send integration keys with scopes, stored hashed and shown once (`core.api_key`).
- Every POST that creates or sends carries `Idempotency-Key`; a replay within 24 hours returns the first response (`core.idempotency`).
- An `ETag` on each resource; `If-Match` is required to change cases, notes, KPIs and settings, and a stale one gets 412 (U10).
- Long work answers `202 Accepted` with a job link; progress arrives over Server-Sent Events (`core.job`).
- Limits apply per key and per user, with `429` and `Retry-After`; the counters live in PostgreSQL [DID · Stores] and have no table in the catalogue (9.3).

## 5. Row-level security

**Database roles** [DID · Roles, schemas and the workspace setting]

| Role | Definition | Used for |
| --- | --- | --- |
| `cs_owner` | `NOLOGIN` | Owns every schema; migrations run as this role |
| `cs_app` | `LOGIN NOBYPASSRLS` | The API and the workers |
| `cs_support` | `LOGIN NOBYPASSRLS` | Time-limited, read-only support access |

Support never impersonates users: access is time-limited, read-only, granted by the client admin and audited [ARCH · Operations, Support tooling]. The admin grants and ends it on J21 [INV].

**The workspace setting**

- The API runs `SET LOCAL app.workspace_id = '<workspace uuid>'` once per transaction, "from the verified token, never from request input" [DID · Roles, schemas and the workspace setting; Tenant isolation]. The API conventions word it differently (DM10).
- `core.current_workspace()` returns the setting as a uuid: `nullif(current_setting('app.workspace_id', true), '')::uuid` [DID · Roles, schemas and the workspace setting].
- With no setting, every query returns nothing [DID · Tenant isolation].
- For mail, the receiving mailbox fixes the workspace [ARCH · Security, Email threats; PLAN · Guardrails].
- A worker learns the workspace from the job it claims: the claim returns `workspace_id` [DID · Job queue]. That the worker then sets `app.workspace_id` is inferred; the source does not say how the claim itself passes row-level security (U1).

**The policy** [DID · Row-level security]

```
ALTER TABLE analysis.issue ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis.issue FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON analysis.issue
  USING (workspace_id = core.current_workspace())
  WITH CHECK (workspace_id = core.current_workspace());
```

- A migration helper applies this to every table that has `workspace_id` [DID · Row-level security]. Row-level security is enabled and forced on every such table [DID · Tenant isolation].
- By the catalogue's rule that is 64 tables. Seven organisation-level tables get no policy, and `core.workspace` has no `workspace_id` column (U3) [DID · Table catalogue; Tenancy].
- Partitioned tables carry the policy on the parent, and `cs_app` is never granted a partition directly [DID · Row-level security; Tenant isolation].
- `audit.event`: `cs_app` may select and insert, never update or delete [DID · Audit chain].
- `core.membership.role` allows seven roles; the eighth, organisation admin, is `core.org_admin`, and the machine identity is `core.api_key` [DID · Tenancy; Table catalogue]. That matches eight roles plus integration keys (S5).
- Beyond the tables: object keys start with the workspace ID; a large client can have a dedicated database with the same schema; a managed service provider's portfolio never reads raw data across workspaces (decision I4) [DID · Tenant isolation; ARCH · Security, Tenant isolation].

**What the source's checks showed** [DID · What the checks showed]. The DDL ran clean on PostgreSQL 16, all but the pgvector line; production targets PostgreSQL 18 or later [DID · Schema definitions].

- With `app.workspace_id` set, the application role saw only its own workspace's rows. With no setting it saw none, and writing a row for another workspace was refused.
- An issue for a KPI slot that the workspace does not define was refused by the composite foreign key.
- Three audit events chained and re-hashed correctly, and the application role could not update them.
- The first data worker claimed the ingest job, the second found nothing left, and the AI worker claimed only its own kind; a duplicate ingest job was dropped by its dedupe key.
- A day's query touched only that month's partition.

**Tests the sources require**

- Cross-tenant tests in CI on every build [DID · Tenant isolation; ARCH · Security, Tenant isolation]; on every pull request, with a migration dry run on a copy of the schema [ARCH · Release pipeline].
- The target is "no cross-tenant read possible through the application role", met by row-level security plus automated tests [ARCH · Quality targets]. An isolation test failure is a security alert [ARCH · Operations].
- The five checks above are the source's own proof; repeating them as tests is inferred. The API tests run on pytest with Testcontainers [MP · 4].

## 6. Migration order

**Rules from the sources**

- Migrations run as `cs_owner` [DID · Schema definitions], with Alembic [MP · 4], and are written expand-then-contract so that old and new code run side by side [ARCH · Operations, Upgrades]. The helper adds the policy to each table that has `workspace_id` [DID · Row-level security]; doing so in the migration that creates the table is inferred.
- Phase 4 writes the schema and migrations from the database design, before the modules of Phase 5 [MP · 10]. The groups below therefore follow table dependencies, not the module build order.
- The source's own DDL order is: roles and schemas, tenancy, network and KPI facts, analysis, workflow, mail and the agent, the job queue, the audit chain, row-level security [DID · Schema definitions]. Workflow comes before mail there, and a mail thread references a case.

**Foreign keys in the source's DDL** (complete) [DID · Schema definitions]

| Table | Foreign keys |
| --- | --- |
| `core.workspace` | `organisation_id` → `core.organisation` |
| `core.membership` | `workspace_id` → `core.workspace`; `user_id` → `core.app_user` |
| `net.site`, `net.cell_group`, `kpi.definition`, `analysis.run`, `intake.mailbox` | `workspace_id` → `core.workspace` |
| `net.cell` | `workspace_id` → `core.workspace`; `site_id` → `net.site` |
| `net.group_member` | `group_id` → `net.cell_group`; `cell_id` → `net.cell` |
| `analysis.episode` | `cell_id` → `net.cell` |
| `analysis.issue` | `run_id` → `analysis.run`; `cell_id` → `net.cell`; `episode_id` → `analysis.episode`; (`workspace_id`, `slot`) → `kpi.definition` |
| `workflow.case_item`; `workflow.approval` | `owner_id` → `core.app_user`; `decided_by` → `core.app_user` |
| `workflow.change`; `workflow.verification` | `case_id` → `workflow.case_item`; `change_id` → `workflow.change` |
| `intake.mail_thread` | `mailbox_id` → `intake.mailbox`; `case_id` → `workflow.case_item` |
| `intake.mail_message` | `thread_id` → `intake.mail_thread`; `mailbox_id` → `intake.mailbox` |
| `ai.agent_run` | `message_id` → `intake.mail_message` |
| No foreign key | `kpi.cell_hour`, `kpi.cell_day`, `kpi.baseline`, `core.job`, `audit.event`, `core.organisation`, `core.app_user` |

- Five of these cross a module line: `analysis.episode` → `net.cell`; `analysis.issue` → `net.cell` and → `kpi.definition`; `intake.mail_thread` → `workflow.case_item`; `ai.agent_run` → `intake.mail_message`. The rest stay inside a module or point into `core` [DID · Schema definitions].
- Of the 21 DDL tables that carry `workspace_id`, seven tie it to `core.workspace` by foreign key; the other 14 carry the column alone [DID · Schema definitions]. Removing a workspace is a purge job, never a cascade [DID · Rules the model enforces]. For the 47 tables without DDL the order below uses the catalogue's links (U8) [DID · Table catalogue].

**Groups.** The order is derived from the foreign keys above and the catalogue's links. Within a group, tables are in creation order. Releases are those of the catalogue.

| Group | Creates | Depends on |
| --- | --- | --- |
| MVP-0 · Base | The three roles; the eleven schemas; `core.current_workspace()`; the `vector` extension | Nothing. The source creates the extension here; `ai.kb_chunk` (V1) is the first table to need it. P22 (b) adds a schema |
| MVP-1 · Tenancy | `core.organisation`, `core.workspace`, `core.app_user`, `core.membership`, `core.org_admin` | MVP-0 |
| MVP-2 · Platform | `core.job`, `core.idempotency`, `core.feature_flag`; `audit.event` with `audit.chain()`, its trigger and its grant | MVP-1. The job table's shape hangs on P21 |
| MVP-3 · Network and KPI catalogue | `net.site`, `net.cell`, `net.cell_group`, `net.group_member`, `kpi.definition` | MVP-1. `net.site` is here only because `net.cell.site_id` references it (P27) |
| MVP-4 · Files and loads | `intake.source` and `kpi.column_map`, `intake.file`, `intake.load`, `intake.reject` | MVP-1. The first two link to each other (DM9) |
| MVP-5 · Daily facts | `kpi.cell_day` with its first monthly partitions, `kpi.group_day`, `kpi.baseline` | MVP-3, MVP-4, by key only |
| MVP-6 · Analysis | `analysis.model_version`, `analysis.run`, `analysis.episode`, `analysis.issue`, `analysis.cause` | MVP-3 |
| MVP-7 · Approvals | `workflow.approval`; also `workflow.case_item` if the mail thread keeps its foreign key (P8/I5) | MVP-1 |
| MVP-8 · Mail | `intake.mailbox`, `intake.mail_thread`, `intake.mail_message`, `intake.attachment` | MVP-1, MVP-4, and MVP-7 for the case link |
| MVP-9 · Reports | `delivery.recipient_list`, `delivery.report` | MVP-6 |
| MVP-10 · Notes | `ai.facts_packet`, `ai.note`, `ai.number_check`, `ai.label`, `ai.model_call` | MVP-6, MVP-9 |
| MVP-11 · Agent | `ai.agent_run`, `ai.tool_call` (schema: P22) | MVP-8 |
| MVP-12 · Outbound | `delivery.outbound` | MVP-9, MVP-11 |
| V1-1 · Keys | `core.api_key` | MVP-1 |
| V1-2 · Topology and network events | `net.neighbour`, `net.config_change`, `net.alarm` | MVP-3 |
| V1-3 · Hourly facts | `kpi.cell_hour` with its partitions | MVP-3, MVP-4, by key only. Release open: DM2 |
| V1-4 · Forecast | `analysis.forecast` | MVP-3 |
| V1-5 · Triage, changes, tickets | `workflow.issue_state`, `workflow.change`, `workflow.verification`, `workflow.ticket_link`; if approved, `workflow.case_issue`, `workflow.case_event` | MVP-6; `workflow.case_item` for the change, the ticket link and the case tables (P8/I5) |
| V1-6 · Knowledge base | `ai.kb_document`, `ai.kb_chunk` | MVP-1, the `vector` extension |
| V1-7 · Webhooks | `delivery.webhook`, `delivery.webhook_delivery` | MVP-1 |
| V1-8 · Field | `field.device`, `field.test_plan`, `field.visit`, `field.session`, `field.sample` with its partitions, `field.test_result` | MVP-1, V1-5 (a visit links to a change and a case) |
| V1-9 · Commercial | `commercial.plan`, `commercial.subscription`, `commercial.licence`, `commercial.usage_day`, `commercial.billing_event` | MVP-1 |
| V2-1 · Anomalies | `analysis.anomaly` | MVP-3 |
| V2-2 · Photos | `field.photo` | V1-8 |

**Links that point at a table of a later or undecided release.** The source's DDL creates the referenced table first. Whether to do that, or to add the constraint in a later migration, is not decided here.

1. `net.cell.site_id` → `net.site` (P27) [DID · Network and KPI facts].
2. `intake.mail_thread.case_id` → `workflow.case_item`: an MVP table pointing at a table whose release is P8/I5 [DID · Mail and the agent].
3. `workflow.change.case_id`, `workflow.ticket_link` and `field.visit` → `workflow.case_item` (P8/I5) [DID · Workflow; Table catalogue]. Option (a) of P8/I5 names the change and verification tables; the other links are not named there.
4. `intake.source` ↔ `kpi.column_map`: each links to the other, so one constraint must follow the second table (DM9) [DID · Table catalogue].
5. Data with no table in the catalogue has no place in this order yet (9.3, P28).

## 7. KPI fact model in brief

What the builders must not get wrong. Every point is the source's.

1. **One row per cell and period, arrays by slot.** `kpi.cell_hour` holds one row per cell and hour; `kpi.cell_day` has the same columns, keyed by the start of the local day. The key is (`workspace_id`, `cell_id`, `period_start`). `val[slot]` is the value; `num[slot]` and `den[slot]` are the counters when the source sends them [DID · Network and KPI facts]. One row per value would be about seven times larger [DID · Summary].
2. **Slots are never reused.** Each workspace has its own catalogue in `kpi.definition`. A retired KPI keeps its slot. A new KPI is a new slot with no migration, and older rows read it as missing [DID · Catalogue and slots; Why one row per cell and hour]. An issue can only name a slot its workspace defines [DID · Analysis; What the checks showed].
3. **Missing is never zero.** "/0", NIL, blanks and text in a number column are stored as missing (NULL). A real zero stays zero [DID · Missing values and outages; Network and KPI facts].
4. **Outages and coverage.** A cell-hour is an outage when availability falls below its threshold or every value is missing. Outage hours are left out of every rate and counted in availability. `flags` marks 1 outage, 2 partial hour, 4 corrected. Every aggregate reports its coverage ("21 of 24 hours") [DID · Missing values and outages; Network and KPI facts].
5. **Aggregation follows the KPI's rule**, never a plain average of rates [DID · Aggregation rules]:
   - rate with counters: sum of numerators ÷ sum of denominators;
   - rate without counters: mean weighted by the KPI's `weight_slot` (attempts or traffic), marked approximate;
   - volume: sum. Level: mean, weighted by samples when the export gives them. Peak: maximum;
   - availability: available time ÷ period time, the one KPI where outage hours stay in.
6. **Time.** Periods are stored in UTC. Local days are cut in the workspace's time zone (`core.workspace.time_zone`). 15-minute data is summed into hours at load [DID · Time, loads and corrections; Tenancy].
7. **A load is all or nothing.** Rows go to a staging table, are checked, then written to the partitions in one transaction. Facts have no foreign keys; the loader checks cells and loads first [DID · Time, loads and corrections; Rules the model enforces].
8. **Repeats, corrections and late data.** The same file twice is ignored by its hash. A new file for a source and period already loaded writes a new load, replaces those rows and marks the old load superseded; reports built on the old rows are flagged "data changed after sending". Late data re-runs that day; the earlier run and its issues are superseded, not edited [DID · Time, loads and corrections; Lineage; Rules the model enforces].
9. **Rollups.** `kpi.cell_day` is built from hourly rows when a client sends only hourly data. `kpi.group_day` is built nightly and again after late data. Both follow the aggregation rules [DID · Rollups and baselines].
10. **Baselines.** The last 28 days, without outage days or days with an open change on the cell. Stored: the median, the 10th and 90th percentiles, the median absolute deviation and a median for each local hour; one row per cell and KPI, refreshed nightly. The anomaly score is the robust z-score (value − median) ÷ (1.4826 × MAD) [DID · Rollups and baselines; Table catalogue].
11. **Indexes.** The primary key plus a BRIN index on `period_start`. A one-day query touches one partition. Nothing indexes single array elements [DID · Indexes and queries].
12. **Lineage** must hold end to end: sentence → note → facts packet, stored with its hash → KPI rows (cell, hour, slot) → load → file SHA-256 → email Message-ID → mailbox. The API exposes the chain on each note [DID · Lineage].
13. **Before and after** (V1). Before: the same hours over the 7 days before the change. After: the agreed days, 3 by default. Rates are compared by ratio of sums with a two-proportion test; levels with a Mann–Whitney test on hourly values. Below a KPI's minimum sample the verdict is "not enough data" [DID · Before-and-after statistics].
14. **Scale-out.** A workspace moves its facts to ClickHouse past about 20,000 cells of hourly data, past 13 months of hourly retention, or when trend queries pass 1 second at the 95th percentile. Loads write to both stores during the move; reads follow a workspace flag [DID · Scale-out to ClickHouse].
15. **Not yet locked.** The source asks for a 30-day hourly load test at 5,000 cells "before locking in the KPI fact layout" (U14) [DID · Open questions].

## 8. Retention and partition upkeep

| Data | Default | Range | Removed by |
| --- | --- | --- | --- |
| Raw files and emails | 90 days | 30 days to 2 years | Object lifecycle rule; hashes and metadata stay |
| Hourly KPI facts | 13 months | 3 to 36 months | Dropping monthly partitions |
| Daily KPI facts and group rollups | 3 years | 1 to 5 years | Dropping monthly partitions (DM9) |
| Issues, causes, notes and reports | 3 years | 1 to 7 years | Nightly purge job |
| Prompts and model outputs | 90 days | 30 to 365 days | Nightly purge; call metadata stays 13 months |
| Field samples and photos | 2 years | 6 months to 5 years | Dropping partitions; object lifecycle rule |
| Audit events | 7 years | 3 to 10 years | Never edited; older years archived as signed files |

Source: [DID · Retention]. Where a workspace's choice within a range is stored is not stated (U12).

- Shorter-lived rows: jobs are pruned after 30 days, idempotency records are kept 24 hours, rejected rows 90 days, forecasts 90 days and webhook delivery attempts 30 days [DID · Table catalogue; Webhooks].
- Partitioned by month: `kpi.cell_hour`, `kpi.cell_day` and `field.sample`. `audit.event` is partitioned by year once it passes 50 million rows [DID · Table catalogue].
- A monthly job creates the next partitions, drops those past retention and refreshes rollups [ARCH · Operations, Partition maintenance]. Partitions are made ahead of time [DID · Network and KPI facts]. The scheduler queues this upkeep [ARCH · Runtime services].
- At the end of a contract the client gets a full export in open formats (CSV and Parquet for tables, the original files, JSON for configuration); the workspace is deleted within 30 days with a deletion certificate [DID · Retention].
- Sizing: about 120,000 hourly rows a day at 5,000 cells; 13 months of hourly facts take about 28 GB and 3 years of daily facts about 5.5 GB [DID · Volumes].

## 9. Differences and open points

Both statements are given with their source. Nothing is resolved here. DM numbers (9.2) and U numbers (9.4) belong to this document; they are not the digest's L and N numbers.

### 9.1 Already in the decisions file, with what hangs on each

| ID | One statement | The other statement | Hangs on it |
| --- | --- | --- | --- |
| P8 / I5 · Cases | Three case tables, a Cases area, endpoints and flows. "A case gathers issues, emails, changes and visits" [DID · Table catalogue; Endpoints; Site map; User flows; Rules the model enforces] | Cases waits: "the interface design has a Cases area, but the plan has no case function and opens tickets in the client's system in V1". Recommendation: leave it out. A Cases screen is "removed until approved" [INV · D; Decisions 5; Corrections 5] | The three tables. The links from `intake.mail_thread` (MVP), `workflow.change`, `workflow.ticket_link` and `field.visit`. `POST /cases/{id}/changes`, the only endpoint that registers a change. Origin `complaint` on a case. The `case_id` field of `GET /issues`. The `case.updated` event |
| Decision I4 · Portfolio aggregates | A portfolio "through a nightly table of aggregates (issue counts and group KPIs), never through cross-workspace queries on raw data" [DID · Tenant isolation]. None of the 72 tables is that table [DID · Table catalogue]. It "needs a security review before V1" [DID · Open questions] | By the architecture "the application cannot read across workspaces". Recommendation: leave it out; a portfolio "needs its own architecture and security review first" [INV · Release scope check; Decisions 4] | A table that is not in the catalogue; a read across workspaces |
| S9 · Report file formats | "PDF and Word downloads" [DID · Endpoints]; "the PDF and Word reports" [DID · Design system] | "Excel and PDF, one sheet per KPI plus episodes" [PLAN · Functionality map]; "Download as Excel or PDF" (G2, O9, M4 [INV]); "Reports go out in Excel and PDF" [MP · 1] | What `delivery.report` stores and `GET /reports/{id}/file` serves. The decisions file records it as settled (S9) |
| P27 · Site data | The site database is an MVP integration: "Sites, cells, coordinates, azimuth, band" [ARCH · Integrations] | Site and topology layer is V1 [PLAN · Functionality map]; J9 is V1 and "joins in V1" [INV · B; J9] | `net.site`; `net.cell.site_id`; `POST /topology-imports`; `GET /cells/near` |
| Decision I8 · SFTP in the MVP | OSS report exports arrive "by email or SFTP" in the MVP [ARCH · Integrations]; Hands-off intake (MVP) names "SFTP or a scheduled OSS pull" [PLAN · Functionality map] | "Uploads and mailbox in MVP; SFTP is decision 8" [INV · Release scope check] | Which feed kinds of `intake.source` are live in the MVP |
| Decision I1 · Worklist page | Impact-ranked worklist is an MVP function [PLAN · Functionality map]; the web app is "Worklist first" [DID · Principles; Site map] | The Worklist page (D2) is V1, part of the web workspace; in the MVP ranked issues reach people in the daily report and on Home [INV · Release scope check; Decisions 1] | `workflow.issue_state`; `PATCH /issues/{id}` |

Also recorded and touching the schema: P21 (the queue as the source defines it, or Procrastinate: the shape of `core.job`); P22 and P24 (section 2); P28 (9.3); P3 (DM5); P25 (hourly data, alarms and topology behind the designed screens: DM2, P27); S8 (monthly partitions, not TimescaleDB as [PLAN · Technology choices] says).

### 9.2 Found in this mapping

| # | Point | One statement | The other statement | Touches |
| --- | --- | --- | --- | --- |
| DM1 | Complaints: MVP or V1 | F8 Complaints is "MVP · confirmed", and E7 lists complaint replies in the MVP (F8, E7 [INV]) | The roadmap puts "Acts with approval: tickets, complaints" under V1 and "Observe and advise: reports, requests" under the MVP; the MVP build order covers "KPI reports and analysis requests" [PLAN · Roadmap, diagram; MVP build order]. A complaint needs `cells_near` and `outage_status` [ARCH · Other flows] | `net.site` (P27), `net.alarm` (V1), `GET /cells/near`, complaint storage (9.3) |
| DM2 | Hourly facts: MVP or V1 | "Hourly and 15-minute data" is V1; the MVP data is the "Daily Huawei NR workbook"; the pilot is "daily data" [PLAN · Functionality map; Roadmap, diagram; ARCH · Sizing] | The fact model is "one row per cell and hour"; "the first pack covers the Huawei NR daily and hourly workbooks" [DID · Summary; Catalogue and slots]. MVP baselines learn "by hour and weekday" [PLAN · Functionality map] | Whether `kpi.cell_hour` ships with the MVP; `kpi.baseline.hour_median` |
| DM3 | Baseline shape | A cell's normal level "by hour and weekday" [PLAN · Functionality map]; D5 [INV] | `kpi.baseline` stores the median, p10, p90, mad and 24 hour medians; no weekday [DID · Rollups and baselines] | Columns of `kpi.baseline` |
| DM4 | Episode grain | `analysis.episode` has one `cell_id` and one `slot`: "a continuous stretch of degradation" [DID · Analysis; Table catalogue] | The ranking "folds network-wide drops into one episode"; D3 shows "the cells and KPIs affected, the likely shared cause" [PLAN · Functionality map]; D3 [INV] | No table groups cells into one network-wide episode |
| DM5 | Approving a note | D4: "Approve, edit or reject the note"; E7 lists notes; "Engineer approves, edits or rejects each note" (D4, E7 [INV]) [PLAN · Functionality map] | `workflow.approval.subject_type` allows `reply`, `report`, `ticket`, `compliance_pack`, `change_draft`: no note. Notes have `PATCH /notes/{id}`; `ai.note` keeps "the approved version" [DID · Workflow; Endpoints; Table catalogue] | Where a note's approval is stored. Who approves is P3 |
| DM6 | Groups in the MVP, topology in V1 | MVP alerts fire "when a cluster crosses a limit"; M5, J12, O10 and E2 use groups in the MVP [PLAN · Functionality map] [INV] | "Cell to site, cluster and region" is the Site and topology layer, V1 [PLAN · Functionality map] | How `net.cell_group` and `net.group_member` are filled in the MVP; `kpi.group_day` |
| DM7 | The care lead | "Care lead approves before it goes back" [PLAN · What it handles]; the same in [ARCH · Other flows] and [DID · Complaint handling] | Eight roles, none a care lead; `core.membership.role` has `care_agent`; approvals are for "Reviewer or manager, by type" [ARCH · Security, Roles; DID · Tenancy; Endpoints] | Role values; who decides a complaint reply |
| DM8 | Issue states: MVP or V1 | Triage (assign, watch, dismiss) is on the Worklist, D2, a V1 page (D2 [INV]) [DID · Morning triage] | `03-system-design.md`, section 3, lists "Issue states and approvals" in the workflow module before its "from V1" items | Release of `workflow.issue_state` |
| DM9 | The catalogue against the DDL | (a) `intake.mailbox` links to "source". (b) `intake.source` links to the column map. (c) Group rollups are removed by "dropping monthly partitions". (d) The domain model draws `agent_run` under `mail_thread`, and `approval` under `agent_run`. (e) A file hash is unique per workspace [DID · Table catalogue; Retention; Domain model, diagram; Schemas and keys] | (a) Its DDL has no source column. (b) `kpi.column_map` links back to the source. (c) `kpi.group_day` is not a partitioned table. (d) The DDL links the run to `mail_message` and the approval to a subject by type and ID. (e) `core.job.dedupe_key` is unique across all workspaces; its example is `'ingest:'` and the hash [DID · Mail and the agent; Table catalogue; Workflow; Job queue] | Migration order; the queue |
| DM10 | Workspace from the token or the path | Set "from the verified token, never from request input"; "never from request parameters" [DID · Roles, schemas and the workspace setting; ARCH · Security, Tenant isolation] | "Taken from the path, checked against the caller's memberships, then set for row-level security" [DID · Conventions]. `03-system-design.md`, section 7, and ADR 0005 use this wording | The tenancy code in `core/` |
| DM11 | The Workspaces page | Screen I1 (MVP) shows each workspace's "today's load state, plan or licence" (I1 [INV]) | Load state is tenant data (`intake.load`), and "the application cannot read across workspaces" [INV · Release scope check]. Plans and licences are V1 [PLAN · Functionality map] | A read across an organisation's workspaces in the MVP; `commercial.plan` before V1 |
| DM12 | Checklists and photos | The Visit and Results screens carry the checklist and photos, with no release [DID · Screen map; Wireframe] | Checklists, photos, and azimuth and tilt are the V2 investigation kit [PLAN · Functionality map]; K10 to K12, correction 4 [INV] | `field.photo` (V2); checklists have no table (9.3) |

### 9.3 Gaps

**Data the sources need, with no table in the catalogue.** This document lists the need and names no table. P28 covers the first seven rows.

| Data | Needed by | Release | What the catalogue offers |
| --- | --- | --- | --- |
| Report schedules and alert rules | J12, M4, M5 [INV]; "schedules stored in PostgreSQL" [ARCH · Runtime services] | MVP | Nothing |
| The action library | J13 [INV]; Approved action library [PLAN · Functionality map] | MVP | Nothing |
| Email agent settings: sender allowlist, allowed file types and sizes, confidence level, release rule per email type, autonomy level | J10 [INV] | MVP | `intake.source` holds "matching rules"; `core.workspace.settings` |
| Invitations and their state | A2, J3, M1 [INV] | MVP | Nothing; identity comes from Keycloak |
| Notification preferences | J2 [INV] | MVP | Nothing |
| Fault signature definitions, and how often each fired | D7 [INV] | MVP | Nothing |
| Branding | J20 [INV]; White-label [DID · Design system] | MVP logo; V2 in full | `core.workspace.settings` |
| The notification list | O3 [INV] | MVP | Nothing |
| Support access grants | J21 [INV]; `cs_support` | MVP | Nothing (U4) |
| Rate-limit counters | They "live in PostgreSQL" [DID · Stores] | MVP | Nothing |
| Agent checkpoints | [ARCH · Key decisions 8] | MVP | Nothing (U6) |
| Complaints entered by hand, their assignment and reference number | F8 [INV]; [DID · Complaint handling] | MVP in the inventory (DM1) | Only a case with origin `complaint` (P8/I5) |
| Integration connections for ticketing and chat | J15 [INV]; `GET POST /integrations` | V1 | An endpoint, no table |
| Saved questions and answers | D11 [INV]; "save or share" [DID · Other flows] | V1 | Nothing |
| Test points proposed around a change | K13 [INV]; [DID · Change validation] | V1 | Nothing |
| Past tickets taken in from the client | Alarms, configuration and tickets [PLAN · Functionality map] | V1 | Only `workflow.ticket_link` |
| Portfolio aggregates | [DID · Tenant isolation] | Decision I4 | Described, not listed |
| Visit checklists; azimuth and tilt estimates | K10, K12 [INV] | V2 | Nothing; `field.photo` holds photos and notes |
| Energy-saving candidates; change proposal drafts; drive-test and crowdsourced data | D13, D14 [INV]; [PLAN · Functionality map] | V2 | Nothing; `workflow.approval` has the `change_draft` type |

**Tables and screen data that no endpoint in the source's table reaches** [DID · Endpoints].

| Table or data | Needed by | In the endpoints table |
| --- | --- | --- |
| `delivery.recipient_list` | J11, O10 [INV] (MVP) | No endpoint |
| `delivery.outbound` | F6 Sent replies [INV] (MVP) | No endpoint |
| `core.job` | F4 Processing queue [INV] (MVP) | A job link and `GET /events`; no job endpoint |
| List of runs | E1 Analyses [INV] (MVP) | `POST /runs` and `GET /runs/{id}` only |
| Create or change an organisation or a workspace | B2, B3, I1, J6 [INV] (MVP) | `GET /v1/me` only; every other path is under one workspace |
| Quarantine actions on a message | F7 [INV] (MVP) | No endpoint |
| List of groups | E2, O10 [INV] (MVP) | `GET /groups/{id}/series` only |
| Service health: mailbox state, last report, queue, AI spend, support access | J21 [INV] (MVP) | No endpoint |
| `core.feature_flag` | Releases become flags [MP · 2, conflict 3] (MVP) | No endpoint |
| A change without a case | D9 "Register a change" [INV] (V1) | `POST /cases/{id}/changes` only |
| `analysis.forecast`, `ai.kb_document`, `commercial.plan`, `commercial.subscription`, `field.test_plan`, `workflow.ticket_link`, `delivery.webhook_delivery` | D8, D12, J18, K13, J15 [INV] (V1) | No endpoint |
| Ticket status and chat button callbacks | ServiceNow, Jira, Teams and Slack are "out and in" [ARCH · Integrations] (V1) | Inbound hooks cover mail and billing only |

### 9.4 Not determinable from the sources

- **U1 · The queue under row-level security.** `core.job.workspace_id` may be empty, the claim query is not scoped to a workspace, and `cs_app` cannot bypass row-level security [DID · Job queue; Roles, schemas and the workspace setting]. How a worker claims a job is not stated.
- **U2 · Memberships before the workspace is set.** `GET /v1/me` and the path check read `core.membership`, a table with `workspace_id`, before any setting exists [DID · Endpoints; Conventions; Tenancy].
- **U3 · The tenant root and the organisation-level tables.** `core.workspace` has no `workspace_id`, and seven tables have no policy by the rule [DID · Tenancy; Table catalogue]. What guards them, beyond application code, is not stated.
- **U4 · Support access.** How `cs_support` is limited in time and to the workspace whose admin granted it [DID · Roles, schemas and the workspace setting; ARCH · Operations].
- **U5 · Approval subjects.** Which table `workflow.approval.subject_id` points at for each type, and how a decision finds the paused agent run [DID · Workflow; ARCH · Agent design].
- **U6 · Agent checkpoints.** Their tables and schema [ARCH · Key decisions 8].
- **U7 · The event feed.** What `GET /events` and the outbound webhooks read, with no Redis and no event table [DID · Endpoints; Webhooks; Stores].
- **U8 · The 47 tables without DDL.** Their columns and keys, and which catalogue links are foreign keys. Only the fact tables are said to have none [DID · Table catalogue; Rules the model enforces].
- **U9 · Availability in the catalogue.** `kpi.definition.agg` allows `ratio`, `sum`, `mean`, `max`, `min`; the aggregation rules have a sixth kind, availability, and no use for `min` [DID · Network and KPI facts; Aggregation rules].
- **U10 · ETags.** `If-Match` is required to change cases, notes, KPIs and settings; the DDL of `workflow.case_item` and `kpi.definition` has no version or update-time column [DID · Conventions; Workflow; Network and KPI facts].
- **U11 · Where roles are authoritative.** Keycloak puts "roles in tokens"; `core.membership.role` holds a role per workspace [ARCH · Runtime services; DID · Tenancy].
- **U12 · Retention choices.** Where a workspace's value within each range is stored [DID · Retention].
- **U13 · Modules the direction does not name.** Which module serves `GET /v1/me`, `GET /events`, `/v1/mcp` and `/integrations`, and which router owns the paths whose work lands in more than one schema: `/issues` (analysis, workflow, ai), `/sources` (intake, kpi), `/cells/{id}` (net, analysis, workflow), and `/usage` with `/licence` (listed under Administration, stored by commercial) [DID · Endpoints; LEAD].
- **U14 · The fact layout.** Whether it is final before the hourly load test the source asks for [DID · Open questions].

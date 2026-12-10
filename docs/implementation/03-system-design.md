# System design

Step 1A · 19 Nov 2026. How CellScribe is put together in this build. It follows the System Architecture and the Database and Interface Design, with the changes the master prompt and the ADRs make. Sources are named in brackets; anything not in a source is marked **inferred** or **proposed**.

## 1. Shape of the system

- A modular monolith in Python with background workers, a thin edge layer for email intake, and two clients: the web app and the field app (Architecture · Summary).
- One codebase ships two ways: multi-tenant SaaS, and a single-tenant package on the client's own servers, with or without internet (Architecture · Summary).
- CellScribe never connects to network elements. It reads what the OSS already exports and writes only to tickets, messages and its own store. Pushing parameters, closed-loop control and drive-test hardware are out of scope (Architecture · System context).
- Code computes every number. The model only classifies, plans and writes, and a number checker clears every sentence before it leaves (Architecture · Key decisions 10; Product plan · Architecture).
- Every choice favours a team of two or three: few moving parts, one database, one deployable (Architecture · Summary).

## 2. Runtime services

| Service | Job | Built with | Release |
| --- | --- | --- | --- |
| Edge proxy | TLS, routing, rate limits, upload size caps. In this build it forwards to the web container instead of serving files (ADR 0003) | Caddy | MVP |
| Web | The interface, the session and the call forwarder. No business rules, no database access (ADR 0003, ADR 0005) | Next.js, standalone image | MVP |
| API | REST, Server-Sent Events, inbound webhooks, and the MCP server from V1. Verifies the token and sets the workspace for row-level security. Keeps no state | FastAPI, Uvicorn, Pydantic | MVP |
| Listeners | Hold mailbox connections, take mail push events, pull SFTP drops, renew mailbox subscriptions | Python asyncio | V1. In the MVP the hosted mailbox reaches the API as a signed webhook, so no listener is needed (Architecture · Integrations; ADR 0009, C17a) |
| Scheduler | Queues timed work: expected-report checks, renewals, rollups, partition upkeep, metering. One active copy, held by an advisory lock | Same image | MVP |
| Data workers | Parse files, map columns, load KPI facts, build rollups and baselines, rank and explain cells, compute verdicts | Polars, NumPy, scikit-learn, PyTorch on CPU | MVP |
| AI workers | Build facts packets, call the model gateway, check every number, run the email agent | LangGraph, the gateway | MVP |
| Delivery workers | Send replies and reports; from V1 post to chat, update tickets, call webhooks | Provider clients | MVP |
| PostgreSQL | System of record: tenants, KPI facts, results, the queue, vectors, the audit chain | PostgreSQL 18 or later with pgvector | MVP |
| Object store | Raw files and emails, reports, photos, backups, behind one storage interface | R2 in SaaS; the client's S3, local disk or SeaweedFS on-prem | MVP |
| Keycloak | Sign-in, MFA, roles in tokens; federation to the client's directory from V1 | Keycloak | MVP |
| ClamAV | Scans every inbound attachment before parsing | ClamAV daemon | MVP |
| Speed-test server | Download, upload, latency and jitter endpoint for the field app | LibreSpeed | V1 |
| Model runtime | Serves the open-weight model; self-hosted only | Ollama or vLLM | V1 |
| Geocoder | Turns complaint addresses into coordinates; optional | Nominatim | With complaint handling (decision P27) |
| Mail catcher | Shows every email M1 to M10 during development only (master prompt, section 4) | Mailpit | Development |

The API, listeners, scheduler and workers run the same image with a different start command (Architecture · Components). The API and the listeners only record work; workers do it.

## 3. Modules

The master prompt names ten modules and a shared `core/` package. The System Architecture names eight modules and a shared platform module; the mapping is below (open points P22 and P24).

| Module | Schema it owns | Does | Build order (Phase 5) |
| --- | --- | --- | --- |
| `core/` (shared) | `core`, `audit` | Config, database, security, tenancy, errors, logging, jobs, the audit chain | Phase 4 |
| intake | `intake` | Connectors, raw files and emails, the email gate, loads | 1 |
| normalisation | `net`, `kpi` | Column mapping, topology, KPI facts, rollups, baselines, data health | 2 |
| analysis | `analysis` | Scoring and ranking, episodes, fault signatures, causes; from V1 forecasts and before-and-after statistics; from V2 anomalies | 3 |
| ai | `ai` | Model gateway, facts packets, notes, the number checker, engineers' feedback labels; from V1 the knowledge base and Ask | 4 |
| workflow | `workflow` | Approvals; from V1 issue triage states, changes, verification and ticket links | 5 |
| delivery | `delivery` | Reports, recipient lists, schedules and alerts, outbound messages; from V1 webhooks and chat | 6 |
| agent | `agent` (proposed, P22) | The email agent: states, tools, release rules, quarantine handling | 7 |
| admin | none; serves `core` and `audit` | Members, roles, settings, flags, the audit log, service health | 8 |
| field | `field` | Devices, visits, sessions, samples, test results, photos | 9 (V1) |
| commercial | `commercial` | Plans, licences, usage metering, billing events | 9 (V1) |

Four rules keep the monolith modular (Architecture · Modules inside the codebase):

1. A module writes only its own schema; other modules call its service functions or read its published views.
2. Work that crosses modules travels as a job row written in the same transaction, never as a write into another module's tables.
3. Import rules run in CI, so a forbidden dependency fails the build.
4. Any module can move to its own process without a rewrite.

Inside a module the layering is router (HTTP only) → service (rules) → repository (database) (master prompt, section 5).

## 4. The web tier

- Next.js with the App Router; server components for layout and static content; every data view is a client component (ADR 0003).
- Route groups: `(auth)` for sign-in and recovery, `(setup)` for first-time setup, `(app)/w/[workspaceId]/…` for the signed-in app, with organisation screens under `/org/[organisationId]` and the person's own account under `/account` (ADR 0007, F1). The workspace ID is in the URL so that links in emails open the right workspace; the route map is `06b-route-map.md`.
- Data path: fixtures or the API → service file → Zustand store → component (ADR 0004).
- One navigation config is the source for the rail, routes, breadcrumbs, roles and flags (master prompt, section 5).
- Roles and releases are mirrored in the interface, never decided there: the API enforces them (master prompt, rule 6.9).
- A development-only toolbar switches theme, role, workspace, release and mock scenario; a "Demo data" badge shows whenever mock services run (master prompt, section 7).
- **Inferred:** a mock session service stands in for Keycloak until Phase 4, so Phase 3 needs no identity provider.

## 5. Main flows

**Daily report** (Architecture · Data flows; Product plan · Worked examples). The OSS emails the daily workbook. The email worker stores the message and queues a job. The gate checks it in code. A data worker parses and loads it and scores data health. Analysis ranks the issues and finds causes. An AI worker writes notes and checks every number. The release policy sends the reply to the approved internal list, with notes not yet approved marked "pending review"; a workspace can switch to reviewer-first in J10, which holds it for a reviewer [02 · N1]. The budget is about 1 minute to load, 2 to analyse and 3 to write and check, inside the 10-minute target.

| Flow | Starts with | Ends with | Release |
| --- | --- | --- | --- |
| Analysis request | An engineer or manager emails a question about cells | A reply with findings and a chart in the same thread, under 3 minutes at the 95th percentile | MVP |
| Customer complaint | Care or NOC forwards a complaint | The care lead approves; the answer goes back | MVP; ticket update V1 |
| Alarm or outage notice | NOC or fault management sends a notice | Ticket updated; a P1 waits for an engineer | V1 (needs alarms and ticketing) |
| Management or regulator request | A manager asks for compliance figures | The manager approves before anything leaves | V1 (compliance pack) |
| Change validation | A "change done" email, or a change logged in the app | One pass or fail verdict; a fail suggests rollback | V1 |
| Learning loop | Engineers accept, edit or reject causes and notes | Weekly retrain per workspace; the new model is promoted only if it beats the current one | Labels MVP; retraining as the plan dates it |
| Licence and metering | Nightly schedule | Usage record; after expiry banners, then read-only after 30 days | V1 |

In the MVP the agent classifies all seven email types and logs them; it replies only at the observe and advise levels (Product plan · Autonomy, step by step).

**When things go wrong** (Architecture · When things go wrong):

| Failure | What happens |
| --- | --- |
| The same email or file twice | The copy is ignored and logged (message ID per mailbox; file SHA-256) |
| Late or partial data | The draft waits, then goes out marked partial; a late file re-runs that day |
| A corrected file for a loaded period | The new load replaces those rows; sent reports are flagged "data changed after sending" |
| A file that will not parse | No analysis runs; the admin gets the reason and the row numbers |
| Model error or time-out | Retry, then the secondary model, then a template-only note; the report still goes out |
| Number check fails twice | The fixed fallback sentence with the facts table |
| Worker crash | A lock older than 15 minutes returns the job to the queue; after three attempts, dead-letter and an alert |
| Send failure | Retries with backoff; after the third, the reviewer is told and the draft stays in the app |

## 6. API surface

- REST under `/v1`, described by an OpenAPI 3.1 contract in `packages/contracts`, written before the code (S10).
- Conventions (Database and Interface Design · API design · Conventions): `/v1/workspaces/{ws}/…` for everything scoped to a workspace; cursor pagination with at most 200 per page; filters and sorting as query parameters; `Idempotency-Key` on every POST that creates or sends; `ETag` with `If-Match` on notes, KPIs and settings; `202 Accepted` with a job link for long work; RFC 3339 times in UTC and local days in the workspace time zone; RFC 9457 problem details for errors; `429` with `Retry-After`; additive changes within v1.
- Areas: session, sources and loads, KPIs, network, worklist, analysis, reports and notes, approvals, mail and agent, questions, field, integrations, administration, events and inbound hooks. The mapping of areas to modules and tables is in `04-data-model.md`.
- From V1: signed webhooks to client systems, and an MCP server that publishes the nine read-only tools (Database and Interface Design · Webhooks; MCP server).

## 7. Identity, session and permissions

- Keycloak with OIDC; SAML federation to the client's directory from V1 (Architecture · Key decisions 7).
- The session lives in the web tier and tokens never reach the browser (ADR 0005, proposed).
- The path only names the workspace. The API accepts it when the verified token's subject is a member, and sets the row-level-security value from that membership, never from unchecked request input (Database and Interface Design · Conventions; Roles, schemas and the workspace setting).
- Eight roles and one machine identity (Architecture · Security; Screen Inventory · Roles):

| Role | Can | Cannot |
| --- | --- | --- |
| Organisation admin | Manage workspaces, users, single sign-on, billing and licence | Approve replies, unless also a manager |
| Workspace admin | Set up data sources, recipient lists, thresholds and the action library | Approve their own changes to recipient lists |
| Manager | Approve external replies and compliance packs; see everything in the workspace | Change data sources |
| Reviewer | Approve, edit or reject notes, P1 tickets and change drafts | Manage users |
| Engineer | Triage, edit notes, run analyses, ask questions | Release anything that leaves the company |
| Field engineer | Run field sessions; see assigned cells and visits | Use the web admin area |
| Care agent | See and answer assigned complaints | See the full KPI store |
| Viewer | Read everything in the workspace | Change anything |
| Integration key | Use only the scopes it was granted | Sign in to the interface |

A person can hold different roles in different workspaces. Who approves a note is open (P3).

## 8. Live updates and jobs

- **Live updates** are Server-Sent Events: job progress, new issues, approvals and report status (Architecture · Key decisions 13; Database and Interface Design · Endpoints, Events). In the browser they pass through the web tier's forwarder to the realtime adapter, which calls store actions (ADR 0004, ADR 0005).
- **Jobs** live in PostgreSQL and are claimed with `FOR UPDATE SKIP LOCKED`. A job is written in the same transaction as the data that causes it, carries a dedupe key, is retried three times, and counts as abandoned after 15 minutes (Architecture · Key decisions 3; Database and Interface Design · Job queue). Whether to use the queue as the source defines it or Procrastinate is open (P21).
- There is no Redis: the queue, locks and rate-limit counters live in PostgreSQL, and caches live in process memory (Database and Interface Design · Stores).

## 9. AI and the email agent

- **Model gateway.** One interface over Gemini Flash-Lite in SaaS and, from V1, an open-weight model (Gemma 4 or Qwen3) through Ollama or vLLM on-prem, with the same prompts and checks both ways (Architecture · Key decisions 9).
- **Grounded notes.** Facts packet → fixed template at temperature 0 → number checker → fixed fallback sentence after two failed checks. A note shows "Data used" and "Not checked", and says "not enough data" when the files cannot support a claim (Product plan · Functionality map; Architecture · Key decisions 10).
- **Likely cause.** Rules plus Naive Bayes at first, retrained on engineers' accept and reject, with evidence for and against (Product plan · Functionality map).
- **The agent is a fixed state machine** with checkpoints in PostgreSQL, not an open loop (Architecture · Agent design):
  received → gating → classifying → extracting → planning → running_tools → drafting → checking → releasing → awaiting_approval or sending → done or closed. Gating can end in quarantine; classifying can end in a clarifying question.
- **Tools** are typed and allowlisted per email type. Fourteen exist; nine are read-only (`data_health`, `rank_worst_cells`, `explain_cell`, `kpi_trend`, `neighbour_check`, `what_changed`, `cells_near`, `outage_status`, `compliance_pack`); the others ingest an attachment, register a change, open or update a ticket, send the checked reply, and draft a parameter change (V2).
- **Limits per job**, set per workspace: at most 12 tool calls, 30,000 input and 4,000 output tokens, 10 minutes of wall-clock time, one reply per inbound email, three retries before a person is alerted.
- **Prompt hygiene.** Email text reaches only the classifier and extractor, as quoted data. The planner sees typed fields. Tool inputs are IDs and enums; recipients are recipient-list IDs. An output filter strips any link outside the workspace's allowlist.
- **Autonomy.** Observe and advise in the MVP; act with approval in V1 and V2 (Product plan · Autonomy, step by step).

## 10. Tenancy and security

Five controls (Architecture · Security): one identity system, tenant isolation inside the database, secrets that never reach logs, an email gate that runs before any model, and an audit trail nobody can quietly edit.

- **Isolation.** Every tenant row carries `workspace_id`; row-level security is enabled and forced; the application role cannot bypass it; migrations run as a separate owner role; object keys start with the workspace ID and signed links expire after 10 minutes; CI runs cross-tenant tests on every build. A large client can have a dedicated database.
- **In the browser** (ADR 0004): no workspace data in browser storage, and switching workspace reloads the page.
- **Secrets.** Connector credentials use envelope encryption with a per-workspace data key and are decrypted only inside the worker that needs them.
- **Data protection.** TLS 1.2 or later with strict transport security; encryption at rest; phone numbers, IMSIs and names masked at intake; production refuses any model endpoint that may train on inputs; prompts and outputs kept 90 days by default.
- **Email threats.** Sender allowlist with SPF, DKIM and DMARC; type and size allowlist, malware scan and parsing without macros; typed extraction against prompt injection; recipients only from approved lists; one reply per inbound message; rate limits with overflow to quarantine.
- **Audit.** Every state change, tool call, model call, approval and admin action writes an append-only event that stores the hash of the previous one. A daily digest hash goes to the workspace admin.
- **Licence** (V1). A signed licence file checked offline; after expiry a 30-day grace period with banners, then read-only; data is never deleted.

## 11. Deployment and environments

| Environment | Purpose | Data | Models |
| --- | --- | --- | --- |
| Development | Each developer's machine, on Docker Compose | Synthetic data and anonymised sample files | Recorded responses, or a test key used only with synthetic data |
| CI | Every pull request and merge | The golden set | Recorded responses; no live calls |
| Staging | Release checks; mirrors production | Synthetic data | Same gateway settings as production |
| Production SaaS | Client workspaces | Client data, in the contracted region | Gemini Flash-Lite |
| Self-hosted (V1) | The client's servers, connected or air-gapped | Client data, which never leaves | Gemma 4 or Qwen3 |

- **Local infrastructure** in `infra/`: Docker Compose with PostgreSQL and pgvector, Keycloak and Mailpit (master prompt, section 4).
- **Release pipeline** (Architecture · Release pipeline): every pull request runs lint, type checks, unit tests, cross-tenant tests, a migration dry run and the golden-set gate; every merge builds multi-architecture images, writes the bill of materials and signs the images.
- **Self-hosted bundle** (V1): every image in one archive with the Compose file, migrations, checksums and the chosen model's weights. With ADR 0003 it also carries the web image. Air-gapped mode blocks every outbound connection.

## 12. Operations and quality targets

- **Telemetry.** OpenTelemetry for traces and metrics, structured JSON logs tagged with job and workspace IDs and scrubbed of client content, Prometheus for metrics, Sentry for errors (Architecture · Operations).
- **Alerts with a first action** include: the daily report 30 minutes late, a mailbox subscription near expiry, jobs waiting over 10 minutes, a data-health score below the workspace threshold, model errors above 5 %, and model spend above the workspace budget. The admin-facing ones reach people as the service alert email (M10) and the Service health page (J21).
- **Backups.** Continuous WAL archiving plus nightly base backups, with a monthly restore drill.
- **Upgrades.** Migrations are written expand-then-contract.

| Attribute | Target (Architecture · Quality targets) |
| --- | --- |
| Report to draft reply | Under 10 minutes at the 95th percentile for a 1,000-cell daily file |
| File ingestion | A 10 MB daily workbook parsed and loaded in under 60 seconds |
| Analysis request reply | Under 3 minutes at the 95th percentile |
| Web app speed | Worklist visible within 2 seconds on 4G; interactions under 200 ms |
| Availability | SaaS 99.5 % a month; 99.9 % with the high-availability option |
| Recovery | Data loss of at most 15 minutes; service back within 4 hours |
| Accuracy | At least 90 % agreement with a senior engineer on the top 20 cells; zero unverified numbers in sent text |
| Isolation | No cross-tenant read possible through the application role |
| Running cost | Model spend under 2 % of each workspace's subscription |

The master prompt adds web budgets (rule 6.12): largest contentful paint under 2.5 s, layout shift under 0.1, under 200 KB of JavaScript per route, at most two stacked blurred layers.

## 13. What this document adds to the sources

| Item | Label | Where it comes from |
| --- | --- | --- |
| The web container and its call forwarder | Decided | ADR 0003, ADR 0005 (0005 awaits confirmation) |
| Service files, stores and the store helper | Decided; the helper is inferred | ADR 0004 |
| A mock session service for Phase 3 | Inferred | Phase 3 runs before Keycloak exists |
| An `agent` schema | Proposed | Decision P22 |
| The `admin` module as a layer over the `core` and `audit` schemas | Proposed | Decision P24 |
| Mailpit in development | Decided | Master prompt, section 4 |
| Tables for schedules, alert rules, the action library, email agent settings, invitations and notification preferences | Inferred | MVP screens J2, J3, J10, J12 and J13 need them; the source's table catalogue does not list them (decision P28) |

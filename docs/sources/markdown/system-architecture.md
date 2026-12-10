> Converted from `CellScribe — System Architecture.docx` (sha256 `3a93d9873ee46768…`) by `scripts/sources/docx_to_markdown.py`. Do not edit by hand; run the script again.

# CellScribe — System Architecture

Nov 18, 2026

## Summary

CellScribe is a modular monolith in Python with background workers, a thin edge layer for email intake, and two clients: a React web app and a React Native field app. One codebase ships two ways: as multi-tenant SaaS on a lean cloud stack, and as a single-tenant package that runs on the client's own servers, with or without internet.

The parts that matter:

- Edge intake. An email worker stores each message and queues a job; connectors cover Microsoft 365, Gmail, IMAP, SFTP and uploads.
- Core service. API, scheduler and workers share one Python codebase, split into modules: intake, normalisation, analysis, AI, workflow, delivery, field and commercial.
- Data. PostgreSQL holds everything, including the job queue and vector search. KPI facts live in partitioned tables, with a columnar store as the scale-out path, and raw files sit in object storage.
- AI. A model gateway routes calls to Gemini in SaaS or to an open-weight model on-prem, and a number checker clears every sentence before it leaves.
- Agent. A state machine with typed, allowlisted tools and pauses for human approval.
- Trust. Single sign-on, row-level tenant isolation, an append-only audit log with a hash chain, and signed licence files.

Every choice favours a team of two or three: few moving parts, one database, one deployable, and no component whose licence blocks selling the complete product.

## System context

![System context · 4 user groups, 11 outside systems](media/system-architecture/image1.png)

System context · 4 user groups, 11 outside systems

CellScribe never connects to network elements. It reads what the OSS already exports and writes only to tickets, messages and its own store, which keeps it vendor-neutral and safe to install. Out of scope: pushing parameters to the network, closed-loop SON control and drive-test hardware.

## Key decisions

Fifteen decisions shape the system; each picks the option a small team can run and a buyer can own outright.

| # | Decision | Options weighed | Choice | Why |
| --- | --- | --- | --- | --- |
| 1 | Overall style | Microservices; serverless functions; modular monolith | Modular monolith with separate worker processes | One deployable for SaaS and self-hosted; module boundaries allow later extraction |
| 2 | Language and framework | Node/NestJS; Go; Python/FastAPI | Python 3.12 with FastAPI and Pydantic | Data and ML libraries live in Python, and the existing ranking pipeline is Python |
| 3 | Job queue | Redis with Celery; Kafka; PostgreSQL | PostgreSQL queue using FOR UPDATE SKIP LOCKED | No extra service; a job is enqueued in the same transaction as the data that triggers it; volumes are thousands of jobs a day, not millions |
| 4 | KPI fact storage | TimescaleDB Community; native PostgreSQL partitions; ClickHouse | Monthly PostgreSQL partitions plus rollup tables; ClickHouse as the scale-out store | TimescaleDB's advanced features use the Timescale License, which allows embedding only if customers cannot change the database schema ([ADR summary](https://gitlab.com/civitas-connect/civitas-core/documentation/-/issues/85), [Tiger Data](https://www.tigerdata.com/docs/get-started/choose-your-path/timescaledb-editions)); a complete purchase with source access would breach that |
| 5 | Object storage | MinIO; SeaweedFS; client S3; local disk | Cloudflare R2 in SaaS; the client's S3-compatible store or local disk on-prem, behind one storage interface | MinIO's community edition is AGPL, stopped shipping binaries, went into maintenance mode in December 2025 and was archived in 2026 ([TuxCare](https://tuxcare.com/blog/minio-els/)) |
| 6 | Vector search | Dedicated vector database; pgvector | pgvector inside PostgreSQL | The knowledge base is small; one database to secure and back up |
| 7 | Identity | Build our own; hosted auth service; Keycloak | Keycloak with OIDC and SAML, federated to the client's directory | Enterprise single sign-on that also runs offline |
| 8 | Agent orchestration | Open-ended tool loop; hand-built state machine; LangGraph | LangGraph graph with checkpoints stored in PostgreSQL | Fixed states, approval pauses, resumable after restarts |
| 9 | Language models | One API vendor; self-hosted only; a gateway over both | Model gateway: Gemini Flash-Lite for SaaS, Gemma 4 or Qwen3 through Ollama or vLLM on-prem | Same prompts and checks both ways; Gemma 4 and Qwen3 ship under Apache 2.0 ([TechWyse](https://www.techwyse.com/?p=75753), [Qwen](https://qwenlm.github.io/blog/qwen3/)) |
| 10 | Numbers in generated text | Trust the model; templates only; generate and verify | Facts packet, fixed template, number checker, fallback sentence | No number leaves without matching the computed facts |
| 11 | Web app | Server-rendered Next.js; single-page app | React single-page app built with Vite | A signed-in tool needs no SEO; static hosting at the edge; the same bundle runs self-hosted |
| 12 | Mobile app | Native Kotlin and Swift; Flutter; React Native | React Native (Expo) with a Kotlin telephony module | One codebase; radio APIs exist only on Android anyway |
| 13 | Live updates | WebSockets; polling; Server-Sent Events | Server-Sent Events | Updates flow one way (job progress, new issues) and pass through proxies easily |
| 14 | Multi-tenancy | Database per tenant; schema per tenant; shared schema | Shared schema with workspace_id and PostgreSQL row-level security; a dedicated database for large clients | Cheapest to run, and isolation is enforced by the database, not only by code |
| 15 | Licence enforcement | Online activation; signed licence file | Ed25519-signed licence file, verified offline | Works air-gapped and never calls home |

## Components

![Containers · the main path of work through one server](media/system-architecture/image2.png)

Containers · the main path of work through one server

The API and the listeners only record work; workers do it. Each job is a row written in the same transaction as the data that caused it, so a restart loses nothing, and every service runs the same image with a different start command.

### Runtime services

| Service | Job | Built with | Scales by |
| --- | --- | --- | --- |
| Edge proxy | TLS, routing, rate limits, upload size caps; serves the web app when self-hosted | Caddy | One instance; a load-balanced pair in the high-availability option |
| API service | REST, Server-Sent Events, the MCP server and inbound webhooks; checks the token and sets the workspace for row-level security | FastAPI, Uvicorn, Pydantic | More processes; it keeps no state |
| Listeners | Hold IMAP IDLE connections, take mail push events, pull SFTP drops, renew mailbox subscriptions | Python asyncio | One per server; the work is light |
| Scheduler | Queues timed work: expected-report checks, renewals, rollups, partition upkeep, metering | Same image; schedules stored in PostgreSQL | One active copy, held by an advisory lock |
| Data workers | Parse files, map columns, load KPI facts, build rollups and baselines, rank and explain cells, compute verdicts | Polars, NumPy, scikit-learn, PyTorch on CPU | Processes per job kind; load grows with cells × hours |
| AI workers | Build facts packets, call the model gateway, check every number, run the email agent graph | LangGraph and the gateway module | Processes, capped by model rate limits and the cost meter |
| Delivery workers | Send replies and reports, post to chat, update tickets, call client webhooks | Provider SDKs and REST clients | Processes, within each provider's rate limits |
| PostgreSQL | System of record: tenants, KPI facts, results, queue, vectors, audit | PostgreSQL 18 or later with pgvector | A bigger server, then a replica; ClickHouse takes KPI facts at scale |
| Object store | Raw files and emails, reports, photos, backups | R2, the client's S3, local disk or SeaweedFS, behind one interface | Capacity only |
| Keycloak | Sign-in, MFA, federation to the client's directory, roles in tokens | Keycloak | One instance; a cluster for large clients |
| ClamAV | Scans every inbound attachment before parsing | ClamAV daemon | One instance |
| LibreSpeed | Download, upload, latency and jitter endpoint for the field app | LibreSpeed | One per region or client site |
| Model runtime | Serves the open-weight model; self-hosted only | Ollama or vLLM | One per site; a GPU for speed |
| Geocoder | Turns complaint addresses into coordinates; optional | Nominatim with a country extract | One instance |

### Modules inside the codebase

| Module | Owns schemas | Does |
| --- | --- | --- |
| intake | intake | Connectors, raw files and emails, the email gate |
| normalisation | net, kpi | Vendor mapping, topology, KPI facts, rollups, baselines |
| analysis | analysis | Scoring, episodes, causes, forecasts, anomalies, before/after statistics |
| AI | ai | Facts packets, notes, the number checker, the agent graph, the knowledge base |
| workflow | workflow | Issue states, cases, approvals, changes, tickets |
| delivery | delivery | Reports, recipient lists, outbound messages, webhooks |
| field | field | Devices, visits, sessions, radio samples, test results, photos |
| commercial | commercial | Plans, licences, usage metering, billing events |
| platform (shared) | core, audit | Organisations, workspaces, users, roles, jobs, the audit chain |

Four rules keep the monolith modular:

- A module writes only its own schemas; other modules call its service functions or read its published views.
- Work that crosses modules travels as a job row written in the same transaction (an outbox), never as a write into another module's tables.
- Import rules run in CI, so a forbidden dependency fails the build.
- Any module can move to its own process or host without a rewrite; analysis on a larger machine is the likely first.

## Data flows

![Daily report flow · 6 participants, 3 jobs](media/system-architecture/image3.png)

Daily report flow · 6 participants, 3 jobs

The reviewer step is the "advise" level used in pilots; at higher autonomy the same reply goes straight to the approved internal list. Either way, every approval, edit and rejection is stored and feeds the learning loop below. The stage budget (about 1 minute to load, 2 to analyse, 3 to write and check notes) leaves room for queue waits inside the 10-minute target.

### Other flows

| Flow | Starts with | Path | Ends with |
| --- | --- | --- | --- |
| Analysis request | An engineer or manager emails a question about cells | Gate → classify → extract cells, dates and KPIs → plan tools from the type's allowlist → rank_worst_cells, explain_cell, kpi_trend, neighbour_check → facts packet → draft → number check | A reply with findings and a chart in the same thread, under 3 minutes at p95 |
| Customer complaint | Care or NOC forwards a complaint | Gate → mask phone numbers and names → geocode the place → cells_near → outage_status and explain_cell for that time → plain-language draft | The care lead approves; the answer goes back and the ticket updates |
| Alarm or outage notice | NOC or fault management sends a notice | Gate → outage_status, neighbour_check → cells and users affected → upsert_ticket | Ticket updated automatically; P1 waits for an engineer |
| Management or regulator request | A manager asks for compliance figures | Gate → compliance_pack for the period → cover note → number check | The manager approves before anything leaves the company |
| Change validation | A "change done" email, or a change logged in the app | register_change → before window fixed (same hours, 7 days) → field visits proposed → after the agreed window: OSS before and after, plus field results | One pass or fail verdict; a fail suggests rollback and opens a ticket |
| Learning loop | Engineers accept, edit or reject causes and notes | Labels stored with the facts that produced them → weekly retrain per workspace once enough new labels exist → scored on a held-out set | The new model is promoted only if it beats the current one; the old one stays for rollback |
| Licence and metering | Nightly schedule | Count active cells per workspace → usage record → SaaS: billing provider; self-hosted: signed usage file for the yearly true-up → licence check | Within limits, nothing happens; after expiry, banners, then read-only after 30 days |

### When things go wrong

| Failure | Caught by | What happens |
| --- | --- | --- |
| The same email or file twice | Message ID per mailbox; file SHA-256 | The copy is ignored and logged |
| Late or partial data | The schedule's expected-file list | The draft waits up to a set time, then goes out marked partial ("3 of 4 files"); a late file re-runs that day |
| A corrected file for a period already loaded | Same source and period, new hash | The new load replaces those rows; reports already sent are flagged "data changed after sending" |
| A file that will not parse | Load status and health score | No analysis runs on bad data; the admin gets the reason and the row numbers |
| Model error or timeout | Gateway error rate and latency | Retry, then the secondary model, then a template-only note; the report still goes out |
| Number check fails twice | Checker result | The fixed fallback sentence with the facts table |
| Worker crash | A job lock older than 15 minutes | The job returns to the queue; after three attempts, dead-letter and an alert |
| Send failure | Provider response | Retries with backoff; after the third, the reviewer is told and the draft stays in the app |
| Mailbox subscription lapses | Renewal job and operations alerts | Renewed automatically; delta query or history list catches up, so no email is lost |

## Agent design

The agent is a fixed state machine, not an open-ended loop. Each email moves through known states, can call only the tools its type allows, and stops for a person before any risky outside action.

States

| State | What happens | Next |
| --- | --- | --- |
| received | Raw email stored with its hash; job created | gating |
| gating | Code checks sender, SPF/DKIM/DMARC, attachment type, size and malware | classifying, or quarantined |
| classifying | Rules plus a small model assign one of seven types with a confidence | extracting, or clarifying when confidence is low |
| extracting | Cells, dates, KPIs and locations become typed fields, matched to the topology | planning |
| planning | Picks a tool sequence from the type's allowlist and sets the budget | running_tools |
| running_tools | Runs each tool and logs inputs and outputs | drafting |
| drafting | Builds the facts packet and asks the model for the reply | checking |
| checking | Number checker compares every figure with the facts; fixed fallback after two failures | releasing |
| releasing | Policy decides: send now, or create an approval | sending, or awaiting_approval |
| awaiting_approval | Paused with its checkpoint saved; resumes on the decision | sending, drafting (edits) or closed (rejected) |
| sending | Delivers once, keyed by the inbound message ID | done |
| done or closed | Audit record sealed | none |

Tool catalogue

| Tool | What it does | Access | Allowed for | Release rule |
| --- | --- | --- | --- | --- |
| ingest_attachment | Parses an attached workbook into the KPI store | Internal write | KPI report | Automatic |
| data_health | Coverage, missing cells and outages for an import | Read | KPI report, analysis request | Automatic |
| rank_worst_cells | Impact-ranked issues for a period and scope | Read | KPI report, analysis and management requests | Automatic |
| explain_cell | Likely cause, evidence for and against, recent trend | Read | Analysis request, complaint, alarm notice | Automatic |
| kpi_trend | Time series with the cell's baseline band | Read | Analysis request, complaint | Automatic |
| neighbour_check | Neighbour outages, failing handover pairs, overshooting | Read | Analysis request, complaint, alarm notice | Automatic |
| what_changed | Configuration changes, upgrades and alarms in a window | Read | Analysis request, alarm notice | Automatic |
| cells_near | Serving-cell candidates for a location | Read | Complaint | Automatic |
| outage_status | Alarms and outages for given cells and times | Read | Complaint, alarm notice | Automatic |
| compliance_pack | Regulator KPIs against thresholds for a period | Read | Management request | Manager approves before sending |
| register_change | Records a change request and schedules verification | Internal write | Change notice | Automatic |
| upsert_ticket | Opens or updates a ticket in the client's system | External write | KPI report, complaint, alarm notice | Automatic for P2 to P4; approval for P1 |
| send_reply | Sends the checked reply on the approved channel | External write | All | Policy decides |
| draft_parameter_change | Drafts a change and its rollback (V2) | Draft only | Analysis request | Always needs approval |

Limits per job (defaults, set per workspace): at most 12 tool calls, 30,000 input and 4,000 output tokens, 10 minutes of wall-clock time, one reply per inbound email, and three retries with backoff before a person is alerted.

Prompt hygiene

- Prompts and tool schemas are versioned in the repository, and every audit record carries the versions used.
- Email text reaches only the classifier and extractor, as a quoted, delimited data field; the planner sees typed fields, never raw text.
- Tool inputs are IDs and enums validated by Pydantic; recipients are recipient-list IDs, never addresses.
- An output filter strips any link outside the workspace's allowlist.

Memory and exposure. The agent keeps no memory outside the database: earlier emails in a thread are fetched by thread key, and nothing crosses workspaces. Read-only tools are also published through the MCP server, so a client's own agents can use them; write tools stay internal.

## Integrations

Every connector implements one contract: fetch, validate, store the raw input, emit a job and report its health. A new vendor or tool is a new parser or adapter, never a new pipeline.

| System | Direction | Protocol and format | Auth | Data | Phase |
| --- | --- | --- | --- | --- | --- |
| OSS report exports (Huawei PRS and similar) | In | Scheduled CSV or XLSX by email or SFTP | Sender allowlist or SSH key | KPI reports | MVP |
| OSS performance files (Ericsson ENM, Nokia NetAct, Huawei northbound) | In | SFTP pull of 3GPP TS 32.435 XML measurement files ([ETSI](https://www.etsi.org/deliver/etsi_ts/132400_132499/132435/19.00.00_60/ts_132435v190000p.pdf)) | SSH key | Raw counters per cell per period | V1 |
| OSS configuration exports | In | SFTP pull of daily bulk configuration files (vendor XML or CSV) | SSH key | Parameters per cell | V1 |
| OSS alarms | In | CSV export by email or SFTP; a northbound alarm feed later | Allowlist or SSH key | Alarms with raise and clear times | V1 |
| Site database | In | CSV or XLSX upload, later scheduled SFTP | User session or SSH key | Sites, cells, coordinates, azimuth, band | MVP |
| Hosted mailbox | In | Email routing to an edge worker, raw message to object storage, signed webhook to the core | Worker secret, HMAC | Raw emails | MVP |
| Microsoft 365 mailbox | In and out | Graph change notifications, delta query for catch-up, send through Graph ([Microsoft](https://learn.microsoft.com/en-us/graph/api/resources/subscription?view=graph-rest-1.0)) | OAuth app consent limited to one shared mailbox | Emails and replies | V1 |
| Gmail mailbox | In and out | Gmail watch to Pub/Sub, history.list, send through the Gmail API ([Google](https://developers.google.com/gmail/api/guides/push)) | OAuth | Emails and replies | V1 |
| On-prem mail server | In and out | IMAP IDLE with polling fallback; SMTP submission | Encrypted mailbox credentials | Emails and replies | V1 |
| ServiceNow | Out and in | REST Table API; status back by webhook | OAuth | Tickets and status | V1 |
| Jira Service Management | Out and in | REST API and webhooks | API token | Tickets and status | V1 |
| Other ticketing tools | Out | Email-to-ticket or signed webhook | Allowlisted address or HMAC | Tickets | V1 |
| Microsoft Teams | Out and in | Bot posting Adaptive Cards with approve and reject buttons | Entra ID app | Alerts, summaries, approvals | V1 |
| Slack | Out and in | Slack app with Block Kit buttons | Bot token | Alerts, summaries, approvals | V1 |
| WhatsApp | Out | WhatsApp Business Platform message templates | System-user token | Short alerts and manager summaries | V1 |
| Client identity provider | In | OIDC or SAML federation through Keycloak | Federation trust | Users and groups mapped to roles | V1 |
| Gemini API | Out | HTTPS from a billing-enabled project | API key held in the secrets store | Facts packets and generated notes | MVP |
| Ollama or vLLM | Internal | OpenAI-compatible HTTP inside the client network | Network isolation | Facts packets and generated notes | V1 |
| Field app | In and out | REST over HTTPS, batched uploads, offline queue | Device token bound to a user | Radio samples, test results, photos | V1 |
| Speed-test server (LibreSpeed) | Field app to server | HTTPS download, upload and ping | Session token | Throughput and latency | V1 |
| Map tiles | Out to clients | Vector tiles served from object storage | Signed URLs | Base map | V1 |
| Billing provider | In and out | Merchant-of-record API plus signed webhooks | API key, signature check | Plans, subscriptions, invoices | V1 |
| Client agent platforms | In | MCP server over streamable HTTP, and the REST API | OAuth client credentials or API key | Read-only tools | V1 |
| Error tracking and telemetry | Out | Sentry SDK; OpenTelemetry (OTLP) | DSN or token | Errors and traces, with client data scrubbed | MVP |

## Deployment

![Deployment · SaaS and self-hosted, one release](media/system-architecture/image4.png)

Deployment · SaaS and self-hosted, one release

Both topologies run the same release, so a workspace can move from SaaS to the client's own servers, or back, through a full export and import.

### Environments

| Environment | Purpose | Data | Models |
| --- | --- | --- | --- |
| Development | Each developer's machine, on Docker Compose | Synthetic data and anonymised sample files | Recorded responses, or a test key used only with synthetic data |
| CI | Every pull request and merge | The golden set: sample files with agreed answers | Recorded responses; no live calls |
| Staging | Release checks; mirrors production | Synthetic data | Same gateway settings as production |
| Production SaaS | Client workspaces | Client data, in the contracted region | Gemini Flash-Lite on a billing-enabled project |
| Self-hosted | The client's servers, connected or air-gapped | Client data, which never leaves | Gemma 4 or Qwen3 on Ollama or vLLM |

### Sizing

| Network | Server | Disk | Notes |
| --- | --- | --- | --- |
| Pilot: up to 1,000 cells, daily data | 2 to 4 cores, 16 GB | 100 GB SSD | In SaaS it shares the app server with other workspaces |
| Up to 5,000 cells, hourly data | 4 cores, 24 GB | 200 GB SSD | 13 months of hourly facts take about 30 GB |
| Up to 20,000 cells, hourly data | 8 cores, 64 GB, plus a standby | 500 GB SSD | Watch query times and plan the ClickHouse move |
| Beyond 20,000 cells | Separate database and worker hosts | Sized per project | KPI facts in ClickHouse |
| Self-hosted model host | One GPU with 24 GB or more | 100 GB | CPU-only works for small quantised models, slowly |

### Release pipeline

1. Every pull request runs lint, type checks, unit tests, cross-tenant isolation tests, a migration dry run on a copy of the schema, and the golden-set gate (top-20 agreement and zero unverified numbers).
2. Every merge to main builds multi-architecture images (ARM64 and x86-64), writes the software bill of materials, scans for vulnerabilities and signs the images, all in GitHub Actions.
3. Staging deploys on its own, and a smoke test sends a sample daily report through end to end.
4. Production SaaS is promoted by hand: expand-then-contract migrations, a rolling restart, and features opened per workspace behind flags.
5. Self-hosted clients receive the release as a bundle and run one upgrade script.
6. The field app builds with EAS Build, goes to the internal testing track, then to managed Google Play as a private app for enterprise clients.

### The self-hosted bundle

- Contents. Every container image in one archive, the Compose file, a settings template, migrations, checksums and signatures, the software bill of materials, the NOTICE file, offline map tiles for the client's country and the chosen model's weights.
- Install. One script checks CPU, memory, disk, Docker version, ports and DNS, then loads the images, creates secrets, starts the services, runs migrations and creates the first admin.
- Updates. The same bundle format, with pre-flight checks, a fresh backup and automatic rollback on failure.
- Air-gapped mode. One setting blocks every outbound connection: telemetry stays local, the model and map tiles are on site, the licence is checked offline and updates arrive by file transfer. The health page shows the mode.
- Kubernetes. A Helm chart over the same images follows in V2 for clients that require it.

## Security

Security rests on five controls: one identity system, tenant isolation enforced inside the database, secrets that never reach logs, an email gate that runs before any model, and an audit trail nobody can quietly edit.

Roles

| Role | Can | Cannot |
| --- | --- | --- |
| Organisation admin | Manage workspaces, users, single sign-on, billing and licence | Approve replies unless also a manager |
| Workspace admin | Configure connectors, recipient lists, thresholds and the action library | Approve their own configuration changes to recipient lists |
| Manager | Approve external replies and compliance packs; see everything in the workspace | Change connectors |
| Reviewer | Approve, edit or reject notes, P1 tickets and change drafts | Manage users |
| Engineer | Triage the worklist, edit notes, run analyses, ask questions | Release anything outside the company |
| Field engineer | Run field sessions; see assigned cells and visits | Use the web admin area |
| Care agent | See and answer assigned complaints | See the full KPI store |
| Viewer | Read everything in the workspace | Change anything |
| Integration key | Exactly the scopes granted, such as read issues or write tickets | Anything outside its scopes |

Tenant isolation

- Every row carries workspace_id. Row-level security policies read a session setting that the server sets from the authenticated token, never from request parameters.
- The application connects with a role that cannot bypass row-level security; migrations run under a separate owner role.
- Object keys start with the workspace ID, and signed URLs expire after 10 minutes.
- Large clients get a dedicated database and bucket.
- Continuous integration runs cross-tenant access tests on every build.

Secrets. Connector credentials (OAuth refresh tokens, SSH keys, mailbox passwords) use envelope encryption: a per-workspace data key, wrapped by a master key held outside the database. They are decrypted only inside the worker that needs them, never logged, and can be rotated.

Data protection

- TLS 1.2 or later everywhere, with HTTP Strict Transport Security; disks and object storage are encrypted at rest.
- Phone numbers, IMSIs and names are masked at intake; the field app collects no subscriber identifiers.
- Production refuses any model endpoint not flagged as excluding training on inputs; prompts and outputs are kept 90 days by default.
- SaaS data stays in the region the contract names; self-hosted data never leaves the client's network.

Email threats

| Threat | Control |
| --- | --- |
| Spoofed sender | SPF, DKIM and DMARC checks plus a per-workspace sender allowlist |
| Malicious attachment | Type and size allowlist, malware scan, parsing without macros or formula evaluation, limits on zip depth, file count and ratio |
| Prompt injection | Typed extraction, tool allowlists per email type, no raw text into tools, no outside links in replies |
| Data exfiltration | No tool sends data outside approved recipient lists; the receiving mailbox fixes the workspace |
| Mail loops and auto-replies | Honour Auto-Submitted headers, one reply per inbound message, rate limits per sender |
| Flooding | Per-sender and per-workspace rate limits; overflow goes to quarantine |

Audit trail. Every state change, tool call, model call, approval and admin action writes an append-only event that stores the hash of the previous event. The application role can only insert into the audit table, and a daily digest hash goes to the workspace admin, so any later edit is detectable.

Licence signing. A licence file is JSON (organisation, features, cell and workspace limits, expiry, grace days, key ID) signed with Ed25519. The public key ships inside each release and the check runs at start-up and daily. After expiry comes a 30-day grace period with banners, then read-only mode; data is never deleted.

Mobile. Devices register with a one-time code; the device token is bound to the user and the phone; local data is encrypted; revoking the token wipes the app's data.

Secure delivery. Dependency and secret scanning in CI, a software bill of materials and signed container images for every release, and an external penetration test before the first enterprise sale.

## Quality targets

The headline target comes from the product plan: a reviewed draft within 10 minutes of the daily report arriving. The rest are design targets to confirm with load tests before the first large contract.

| Attribute | Target | How it is met |
| --- | --- | --- |
| Report to draft reply | Under 10 minutes at the 95th percentile for a 1,000-cell daily file | Streaming parse, bulk COPY into partitions, models called only for flagged cells, bounded parallel note writing |
| File ingestion | A 10 MB daily workbook parsed and loaded in under 60 seconds | Columnar parsing with Polars; idempotent loads keyed by file hash |
| Analysis request reply | Under 3 minutes at the 95th percentile | Baselines and rollups precomputed; tools query indexed rollups |
| Web app speed | Worklist visible within 2 seconds on 4G; interactions under 200 ms | Static app at the edge, paginated API, live updates over Server-Sent Events |
| Capacity per app server (estimate) | About 5,000 cells of hourly data kept 13 months: some 120,000 cell-hour rows a day, each holding all 30 hourly KPIs, close to 30 GB in all | One row per cell and hour with KPI arrays, monthly partitions, BRIN indexes and rollups; beyond that, KPI facts move to ClickHouse or a larger server |
| Availability | SaaS 99.5% a month; 99.9% with the high-availability option | Standby image and rehearsed restores; the option adds a second app server, a database replica and a load balancer |
| Recovery | Data loss of at most 15 minutes; service back within 4 hours | Continuous WAL archiving to object storage, nightly base backups, scripted restore tested monthly |
| Accuracy | At least 90% agreement with a senior engineer on the top 20 cells; zero unverified numbers in sent text | Golden-set gate in CI, number checker with fallback |
| Isolation | No cross-tenant read possible through the application role | Row-level security plus automated tests |
| Running cost | Model spend under 2% of each workspace's subscription | Flash-Lite models, response caching, a per-workspace cost meter |
| Field app | Seven days of sessions stored offline; sync resumes on its own | Local SQLite queue with batched, resumable uploads |
| Portability | The same release runs on x86-64 and ARM64 | Multi-architecture container images |

## Operations

Operations are built for a single on-call engineer: every failure that matters raises an alert with its first action attached, and every routine task (backups, renewals, restores, partitions) is scripted.

| Signal | Alert when | First action |
| --- | --- | --- |
| Daily report arrival | Not received 30 minutes after its usual time | Tell the workspace admin; check the OSS schedule and the mailbox |
| Mailbox subscriptions | A Graph subscription expires within 24 hours, or a Gmail watch is older than 24 hours | Renew automatically; alert after two failed renewals |
| Job queue | Jobs waiting over 10 minutes, or over 2% failing in an hour | Add workers; inspect the dead-letter queue |
| Ingestion | Health score below the workspace threshold, or parse failures | Show in the data-health strip; notify the workspace |
| Model gateway | Error rate above 5%, or 95th-percentile latency above 20 seconds | Fail over to the secondary model |
| Model spend | Daily spend above the workspace budget | Hold non-urgent jobs; alert the admin |
| Database | Disk above 75%, replica lag, runaway queries | Extend the volume; run partition maintenance; stop the query |
| Certificates and licences | Expiry within 30 days | Renew; notify the client admin |
| Field sync | A registered device silent for three days | Notify the field engineer |
| Security | Quarantine spikes, repeated failed sign-ins, isolation test failures | Investigate; lock affected accounts |

Telemetry. OpenTelemetry for traces and metrics, structured JSON logs tagged with job and workspace IDs and scrubbed of client content, Prometheus for metrics and Sentry for errors. SaaS dashboards run in Grafana for internal use only. Self-hosted releases ship Prometheus exporters and a built-in status page, so clients plug CellScribe into their own monitoring.

Backups and restore. Continuous WAL archiving plus nightly base backups to object storage, all encrypted. A monthly drill restores into a scratch environment and compares checksums. Self-hosted installs get the same scripts and a written restore procedure.

Upgrades. Database migrations are written expand-then-contract, so old and new code can run side by side during a rolling restart. Self-hosted upgrades run one script with pre-flight checks (disk space, version, fresh backup) and roll back automatically on failure.

Partition maintenance. A monthly job creates the next partitions, drops those past retention and refreshes rollups.

Support tooling. Each workspace has a health page. Self-hosted admins can export a diagnostic bundle (versions, configuration without secrets, recent logs, queue statistics). Support never impersonates users: access is time-limited, read-only, granted by the client admin and audited.

Environments. Local Docker Compose for development, staging that mirrors production with synthetic data, and production; features roll out per workspace behind flags.

## Third-party components and licences

Everything in the self-hosted package is permissively licensed or runs unmodified as a separate service. The three components that would complicate a complete sale (TimescaleDB Community, MinIO and the Grafana stack) stay out of it.

| Component | Licence | In the self-hosted package | Obligation or note |
| --- | --- | --- | --- |
| PostgreSQL, pgvector | PostgreSQL License | Yes | Keep the notices |
| TimescaleDB Community | Timescale License | No; optional in SaaS only | Embedding is allowed only where customers cannot change the schema ([ADR summary](https://gitlab.com/civitas-connect/civitas-core/documentation/-/issues/85)) |
| ClickHouse | Apache 2.0 | Optional, for large networks | Keep the notices |
| Keycloak | Apache 2.0 | Yes | Keep the notices |
| FastAPI, Pydantic, Polars, pandas, scikit-learn, PyTorch, LangGraph | MIT, BSD or Apache 2.0 | Yes | Keep the notices |
| Ollama or vLLM | MIT or Apache 2.0 | Yes, one of them | Keep the notices |
| Gemma 4 weights | Apache 2.0 ([TechWyse](https://www.techwyse.com/?p=75753)) | Yes, default on-prem model | Keep the notices |
| Qwen3 weights | Apache 2.0, though the largest Qwen3.8 model uses a separate licence ([eWeek](https://www.eweek.com/news/alibaba-qwen3-8-27b-license-apac-china/)) | Optional | Check each model card before shipping |
| Llama weights | Custom licence with a usage cap ([Meta](https://developer.meta.com/ai/llama4/license/)) | No | Only on a client's request |
| React, React Native, Expo, Vite | MIT | Yes | Keep the notices |
| MapLibre GL | BSD-3-Clause | Yes | Keep the notices |
| OpenStreetMap data in map tiles | ODbL | Yes | Show attribution on every map |
| LibreSpeed | LGPL-3.0 ([LibreSpeed](https://github.com/librespeed/speedtest)) | Yes, as its own container | Ship it unmodified, or publish changes to it |
| ClamAV, Nominatim | GPL-2.0 | Yes, each as its own container | Run unmodified; offer their source |
| Caddy, Prometheus | Apache 2.0 | Yes | Keep the notices |
| Grafana, Loki, Tempo | AGPL-3.0 ([Grafana](https://grafana.com/blog/2021/04/20/grafana-loki-tempo-relicensing-to-agplv3)) | No; SaaS internal use only | Not shipped to clients |
| MinIO | AGPL-3.0, repository archived ([TuxCare](https://tuxcare.com/blog/minio-els/)) | No | Use local disk, the client's S3 or SeaweedFS (Apache 2.0) |

Each release carries a NOTICE file and a software bill of materials. Have a lawyer review the final list before the first complete-purchase contract.

## Open questions and risks

Seven questions need answers from the first pilot clients before the V1 build; the risks below are architectural, separate from the product risks in the plan.

- ☐ Which OSS exports does the first client produce: report workbooks only, or 3GPP XML files too?
- ☐ How many cells and KPIs arrive per hour for the first clients?
- ☐ Which ticketing system and chat tool does each pilot client use?
- ☐ What data residency does each client need, and is SaaS in a nearby region acceptable?
- ☐ What hardware will self-hosted clients provide: CPU only, or a GPU?
- ☐ Does the complete purchase include source code, source escrow or binaries only?
- ☐ Which phone models do field engineers carry?

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Single app server in SaaS | One outage stops every workspace | Rehearsed restores, a standby image, the high-availability option for enterprise |
| PostgreSQL limits for hourly KPIs | Slow queries as networks grow | Retention plus rollups; the ClickHouse adapter ready before the first 5,000-cell hourly client |
| Changes in the agent framework | Rework of orchestration code | A thin wrapper around the framework and pinned versions |
| Provider model updates | Notes change in tone or accuracy | Pinned model versions; golden-set regression on every model change |
| Open-weight models on CPU-only servers | Slow or weaker notes | Templates carry the facts and the model only words them; minimum hardware written into contracts |
| Vendor export formats change | Parse failures | Tolerant parsers, data-health alerts, each client's sample files in the test suite |
| Keycloak's operating weight | Memory use and upgrade effort | Federate to the client's directory where possible; stay on supported releases |

## Sources

Companion documents: [CellScribe — Product Functionality Plan](https://claude.ai/artifact/ARFhnXhYrE17dj8ye652mj) and [CellScribe — Database & Interface Design](https://claude.ai/artifact/SsXRwy4qGsaaz23FnFWyYW).

Mail, messaging and agent safety

- [Microsoft Graph: subscription lifetimes](https://learn.microsoft.com/en-us/graph/api/resources/subscription?view=graph-rest-1.0)
- [Microsoft Graph: lifecycle notifications](https://learn.microsoft.com/en-us/graph/webhooks-lifecycle?tabs=http)
- [Google: Gmail API push notifications](https://developers.google.com/gmail/api/guides/push)
- [Cloudflare: Email Service limits](https://developers.cloudflare.com/email-service/platform/limits/)
- [Invicti: OWASP Top 10 for LLM applications, 2025](https://invicti.com/blog/web-security/owasp-top-10-risks-llm-security-2025)
- [arXiv: EchoLeak, zero-click prompt injection in production](https://arxiv.org/abs/2509.10540v1)
- [Gluware: Gartner's four agent autonomy levels](https://gluware.com/why-network-leaders-arent-ready-to-hand-the-keys-to-ai-agents-yet/)

Network data

- [ETSI TS 132 435: performance measurement XML file format (3GPP TS 32.435, Release 19)](https://www.etsi.org/deliver/etsi_ts/132400_132499/132435/19.00.00_60/ts_132435v190000p.pdf)

Language models

- [Google: Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Google: Gemini API additional terms](https://ai.google.dev/gemini/terms)
- [TechWyse: Gemma 4 released under Apache 2.0](https://www.techwyse.com/news/ai-search/google-deepmind-gemma-4-open-models-apache-2-0-release)
- [Qwen: Qwen3 release blog](https://qwenlm.github.io/blog/qwen3/)
- [eWeek: Qwen3.8-27B under Apache 2.0, the largest model under its own licence](https://www.eweek.com/news/alibaba-qwen3-8-27b-license-apac-china/)
- [Meta: Llama 4 Community License](https://developer.meta.com/ai/llama4/license/)

Component licences

- [CIVITAS/CORE ADR 015: TimescaleDB and the Timescale License](https://gitlab.com/civitas-connect/civitas-core/documentation/-/issues/85)
- [Tiger Data: Timescale License text](https://www.tigerdata.com/legal/licenses)
- [TuxCare: MinIO after the project's archival](https://tuxcare.com/blog/minio-els/)
- [Grafana Labs: Grafana, Loki and Tempo relicensed to AGPLv3](https://grafana.com/blog/2021/04/20/grafana-loki-tempo-relicensing-to-agplv3/)
- [LibreSpeed on GitHub](https://github.com/librespeed/speedtest)

Field app

- [Android: CellSignalStrengthNr reference](https://developer.android.com/reference/android/telephony/CellSignalStrengthNr)
- [Android: foreground service types](https://developer.android.com/guide/components/fg-service-types)
- [Google: private apps in managed Google Play](https://support.google.com/googleplay/work/answer/9563481)

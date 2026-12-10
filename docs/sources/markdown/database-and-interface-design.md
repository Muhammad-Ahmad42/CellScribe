> Converted from `CellScribe — Database & Interface Design.docx` (sha256 `aaeacd0ef00ab12e…`) by `scripts/sources/docx_to_markdown.py`. Do not edit by hand; run the script again.

# CellScribe — Database & Interface Design

Nov 18, 2026

## Summary

This document turns the architecture into tables, endpoints and screens. It covers the data stores and tenancy, 72 tables in 11 schemas with tested DDL for the core, the KPI fact model, the REST, event and MCP interfaces, the web and field apps, and the design system they share. It follows the [system architecture](https://claude.ai/artifact/NmDyamtFa2o86oePsyG4iN): one PostgreSQL database, one schema per module, and the same release for SaaS and self-hosted installs.

Seven decisions carry most of the weight:

- One database, a schema per module. Every tenant row carries workspace_id, and row-level security enforces it inside PostgreSQL, so isolation never rests on application code alone.
- KPI facts as one row per cell and hour. Values, numerators and denominators sit in arrays indexed by KPI slot. That is about seven times smaller than one row per value, keeps ratio-of-sums aggregation exact, and lets a new KPI arrive without a migration.
- Missing is never zero. "/0", NIL and blanks are stored as missing; outage hours stay out of rates and count against availability.
- Lineage on every number. A sentence in a reply traces to its facts packet, the KPI rows behind it, the load, the file hash and the email the file came in.
- A contract-first API. REST under /v1 described by OpenAPI 3.1, cursor pagination, idempotency keys, RFC 9457 errors, Server-Sent Events for progress, signed webhooks, and an MCP server for the read-only tools.
- A worklist-first web app. It opens on yesterday's ranked issues with the evidence one click away, and every draft that needs a person waits in one approval queue.
- An offline-first field app. Visits and test plans download in advance; samples, results and photos sync later without duplicates.

## Data architecture

PostgreSQL is the system of record. Everything else is a file store, an optional scale-out copy of the KPI facts, or a phone's offline cache.

### Stores

| Store | Holds | Why |
| --- | --- | --- |
| PostgreSQL | Tenants, topology, KPI facts, analysis results, cases, mail metadata, agent runs, the job queue and the audit chain | One database to secure, back up and restore; row-level security; a job commits in the same transaction as the data that caused it |
| pgvector, inside PostgreSQL | Embeddings of runbooks, vendor guides and past reports | The corpus is small, so it shares the database's backups and isolation; filtered searches use iterative index scans |
| Object storage | Raw files and emails, attachments, reports, photos, backups | Cheap and durable; keys start with the workspace ID and links are signed for 10 minutes |
| ClickHouse, optional | KPI facts for very large networks | Columnar compression and fast scans of one KPI across every cell; fed from the same loads |
| SQLite on each phone | Assigned visits, test plans, unsent samples and photos | Seven days of field work without signal |

There is no Redis. The queue, locks and rate-limit counters live in PostgreSQL (SKIP LOCKED and advisory locks), and caches live in process memory.

### Schemas and keys

- Eleven schemas map to the modules: core and audit for the shared platform, intake, net and kpi for normalisation, then analysis, ai, workflow, delivery, field and commercial. A module writes only its own schemas.
- Primary keys are UUIDv7, made by the application: time-ordered, so index inserts stay local, and safe to create offline on a phone.
- Fact tables use compact keys instead, an integer cell_id and a small-integer KPI slot, which keeps hourly rows small.
- Natural keys stay unique per workspace: cell name, KPI code, file SHA-256, and Message-ID per mailbox.

### Tenant isolation

- Every tenant row carries workspace_id, and row-level security is enabled and forced on every such table.
- The API sets app.workspace_id once per transaction from the verified token. With no setting, every query returns nothing.
- The application role cannot bypass row-level security; migrations run as a separate owner role.
- Partitioned tables carry the policy on the parent, and the application role is never granted a partition directly.
- Object keys start with the workspace ID, and CI runs cross-tenant tests on every build.
- A large client can have a dedicated database with the same schema; nothing in the code changes.
- Managed service providers see a portfolio across their workspaces through a nightly table of aggregates (issue counts and group KPIs), never through cross-workspace queries on raw data.

### Lineage

Every figure CellScribe sends can be traced back, and the API exposes the chain on each note:

> sentence in a reply → note → facts packet, stored with its hash → KPI rows (cell, hour, slot) → load → file SHA-256 → email Message-ID → mailbox

When a corrected file replaces rows that a sent report used, the report is flagged "data changed after sending" and the chain shows both loads.

### Retention

| Data | Default | Range | Removed by |
| --- | --- | --- | --- |
| Raw files and emails | 90 days | 30 days to 2 years | Object lifecycle rule; hashes and metadata stay |
| Hourly KPI facts | 13 months | 3 to 36 months | Dropping monthly partitions |
| Daily KPI facts and group rollups | 3 years | 1 to 5 years | Dropping monthly partitions |
| Issues, causes, notes and reports | 3 years | 1 to 7 years | Nightly purge job |
| Prompts and model outputs | 90 days | 30 to 365 days | Nightly purge; call metadata stays 13 months |
| Field samples and photos | 2 years | 6 months to 5 years | Dropping partitions; object lifecycle rule |
| Audit events | 7 years | 3 to 10 years | Never edited; older years archived as signed files |

At the end of a contract the client receives a full export in open formats (CSV and Parquet for tables, the original files, JSON for configuration), and the workspace is deleted within 30 days with a deletion certificate.

### Volumes

| Network | Hourly rows a day | Hourly facts, 13 months | Daily facts, 3 years |
| --- | --- | --- | --- |
| 1,000 cells | 24,000 | about 6 GB | about 1 GB |
| 5,000 cells | 120,000 | about 28 GB | about 5.5 GB |
| 20,000 cells | 480,000 | about 110 GB | about 22 GB |

Assumptions: 30 hourly and 60 daily KPIs, with counters, including the primary key. Rows without counters are about half that size. Raw files are extra: 10 MB of files a day, kept 90 days, stays under 1 GB.

## Domain model

![Domain model · 18 core tables across 7 modules](media/database-and-interface-design/image1.png)

Domain model · 18 core tables across 7 modules

Read it from the highlighted fact table outwards: each KPI value belongs to one cell and one hour, came from one load of one file, and feeds the issues, notes and verdicts built on it.

### Rules the model enforces

- A workspace owns everything beneath it. Removing a workspace is a purge job, never a cascade.
- KPI facts point to cells and loads by key without foreign keys, so bulk loads stay fast; the loader checks both before writing.
- An issue is one cell, one KPI and one day within one run. A re-run supersedes the earlier run's issues instead of editing them.
- A case gathers issues, emails, changes and visits, and an issue joins at most one open case.
- Notes are versioned: the draft, each edit and the approved text, which is what was sent.
- Each agent run belongs to exactly one inbound email, and an approval points at what it approves by type and ID.
- Field samples belong to a session and sessions to a visit; a verification reads both the field results and the KPI facts.

## Table catalogue

Seventy-two tables in eleven schemas. Row counts are for one workspace of 5,000 cells sending hourly data. Tenant tables carry workspace_id; the few organisation-level tables (organisations, users, organisation admins, plans, subscriptions, licences and billing events) do not.

| Table | Holds | Links to | Rows |
| --- | --- | --- | --- |
| core.organisation | The customer that signs the contract | — | Tens in SaaS |
| core.workspace | One operator network or business unit; every tenant row points here | organisation | 1 to 20 per organisation |
| core.app_user | A person; identity comes from Keycloak | — | Hundreds |
| core.membership | A user's role in a workspace | workspace, user | Hundreds |
| core.org_admin | Organisation admins | organisation, user | A few |
| core.api_key | Integration keys, stored hashed, with scopes and expiry | workspace | Tens |
| core.job | The work queue, with attempts and the dead-letter state | workspace | Thousands a day; pruned after 30 days |
| core.idempotency | Stored responses for repeated POST requests | workspace | Kept 24 hours |
| core.feature_flag | Per-workspace switches for gradual rollout | workspace | Tens |
| audit.event | Append-only, hash-chained log of every action | workspace | Tens of thousands a day |
| intake.source | A feed (mailbox, SFTP, upload or API) with its matching rules | workspace, column map | Tens |
| intake.mailbox | A connected mailbox, its subscription expiry and sync cursor | source | A few |
| intake.mail_thread | A conversation, its email type and linked case | mailbox, case | Hundreds a month |
| intake.mail_message | One email: authentication results, gate verdict, raw message key | thread | Thousands a month |
| intake.attachment | A file on an email, its hash and scan result | message, file | Thousands a month |
| intake.file | Any received file, keyed by SHA-256 | source | About 10 a day |
| intake.load | One parse of a file: counts, health score, period covered, superseding load | file | About 10 a day |
| intake.reject | Rows that failed checks, with reasons | load | Varies; kept 90 days |
| net.site | A physical site with coordinates | workspace | About 1,700 |
| net.cell | A radio cell with technology, band, PCI and azimuth; integer key for fact rows | site | About 5,000, plus history |
| net.cell_group | Regions, clusters, vendors and custom groups | workspace | About 100 |
| net.group_member | Which cells belong to which groups | group, cell | About 15,000 |
| net.neighbour | Neighbour relations between cells | cell, cell | About 100,000 |
| net.config_change | Parameter and hardware changes seen in configuration exports | cell | Thousands a year |
| net.alarm | Alarms with raise and clear times | cell | About 100,000 a year |
| kpi.column_map | Vendor headers mapped to KPI slots, versioned | source | Tens |
| kpi.definition | The KPI catalogue: slot, unit, direction, aggregation rule, thresholds | workspace | 50 to 200 |
| kpi.cell_hour | Hourly facts: one row per cell and hour holding every KPI | cell, load | 120,000 a day |
| kpi.cell_day | Daily facts, same shape | cell, load | 5,000 a day |
| kpi.group_day | Daily rollups per group, by ratio of sums | group | About 100 a day |
| kpi.baseline | Each cell's normal range per KPI over 28 days, with an hour-of-day profile | cell, KPI | About 150,000, refreshed nightly |
| analysis.run | One analysis pass and the model versions it used | workspace | 1 to 20 a day |
| analysis.issue | A ranked problem: one cell, one KPI, one day, with impact and severity | run, cell, KPI, episode | 100 to 500 a day |
| analysis.episode | A continuous stretch of degradation | cell, KPI | Thousands a year |
| analysis.cause | Likely causes with probabilities and evidence | issue | About 3 per issue |
| analysis.forecast | Congestion risk per cell for the coming days | cell | 5,000 a day; kept 90 days |
| analysis.anomaly | Unusual patterns from the anomaly model | cell | Hundreds a day |
| analysis.model_version | Trained models with metrics and status | workspace | Tens |
| ai.facts_packet | The exact numbers given to the model, with their hash | issue or report | One per note |
| ai.note | Generated text: the draft, each edit and the approved version | facts packet | Hundreds a day |
| ai.number_check | The checker's result for each attempt | note | 1 to 3 per note |
| ai.model_call | Model, version, tokens, latency and cost; prompts kept 90 days | workspace | Thousands a day |
| ai.agent_run | One run per inbound email: state, autonomy level, budgets used | message | Hundreds a month |
| ai.tool_call | One tool use inside a run, with redacted inputs and outputs | run | Up to 12 per run |
| ai.label | Engineers' verdicts on causes and notes, used for retraining | issue, note | Dozens a day |
| ai.kb_document | Runbooks, vendor guides and past reports | workspace | Hundreds |
| ai.kb_chunk | Retrieval chunks with embeddings | document | Tens of thousands |
| workflow.issue_state | Triage state of each issue, with the dismissal reason | issue | One per issue |
| workflow.case_item | A case: tracked work from issues, emails, complaints or by hand | owner | Thousands a year |
| workflow.case_issue | Issues linked to a case | case, issue | Thousands a year |
| workflow.case_event | The case timeline: comments, state changes, links | case | About 10 per case |
| workflow.change | A registered change: cells, time, judging window, rollback | case | Hundreds a month |
| workflow.verification | The before-and-after verdict for a change, from OSS and field data | change | One or more per change |
| workflow.approval | Approvals asked and decided: replies, P1 tickets, compliance packs, change drafts | subject | Hundreds a month |
| workflow.ticket_link | Links to client tickets and their sync state | case | Thousands a year |
| delivery.recipient_list | Named lists the agent may send to | workspace | Tens |
| delivery.report | Compiled outputs: daily reply, compliance pack, verification report | run | A few a day |
| delivery.outbound | Every email, chat post and ticket update sent | report or agent run | Hundreds a day |
| delivery.webhook | Client webhook endpoints and their secrets | workspace | A few |
| delivery.webhook_delivery | Delivery attempts and responses | webhook | Kept 30 days |
| field.device | An enrolled phone: model, OS, app version | user | Tens |
| field.test_plan | A reusable test script | workspace | Tens |
| field.visit | A trip to cells or a site, from a case, a complaint or a change | case, change | Hundreds a month |
| field.session | One recording run on a phone during a visit | visit, device, plan | Hundreds a month |
| field.sample | Radio readings with place and time | session | About 300,000 a month |
| field.test_result | Speed, latency and web test results | session | Thousands a month |
| field.photo | Photos and notes with time and place | visit | Thousands a month |
| commercial.plan | Tiers with their limits and features | — | Tens |
| commercial.subscription | An organisation's plan, term and billing reference | organisation, plan | One per organisation |
| commercial.licence | Signed licence files issued for self-hosted installs | organisation | One or more per organisation |
| commercial.usage_day | Active cells, reports and model tokens per workspace per day | workspace | 365 a year |
| commercial.billing_event | Webhooks received from the billing provider | organisation | Tens a month |

Three large tables are partitioned by month: kpi.cell_hour, kpi.cell_day and field.sample. audit.event is partitioned by year once it passes 50 million rows.

## Schema definitions

The DDL below creates the core of the schema in dependency order. It ran clean on PostgreSQL 16 (all but the pgvector line), together with checks for tenant isolation, the audit chain and the queue; it needs nothing newer, and production targets PostgreSQL 18 or later. Migrations run as cs_owner, and the rest of the catalogue follows the same patterns.

### Roles, schemas and the workspace setting

```
CREATE ROLE cs_owner NOLOGIN;               -- owns every schema; migrations run as this role
CREATE ROLE cs_app LOGIN NOBYPASSRLS;       -- API and workers
CREATE ROLE cs_support LOGIN NOBYPASSRLS;   -- time-limited, read-only support access

CREATE EXTENSION IF NOT EXISTS vector;      -- pgvector

CREATE SCHEMA core AUTHORIZATION cs_owner;
CREATE SCHEMA audit AUTHORIZATION cs_owner;
CREATE SCHEMA intake AUTHORIZATION cs_owner;
CREATE SCHEMA net AUTHORIZATION cs_owner;
CREATE SCHEMA kpi AUTHORIZATION cs_owner;
CREATE SCHEMA analysis AUTHORIZATION cs_owner;
CREATE SCHEMA ai AUTHORIZATION cs_owner;
CREATE SCHEMA workflow AUTHORIZATION cs_owner;
CREATE SCHEMA delivery AUTHORIZATION cs_owner;
CREATE SCHEMA field AUTHORIZATION cs_owner;
CREATE SCHEMA commercial AUTHORIZATION cs_owner;

-- The API sets this once per transaction from the verified token, never from request input:
--   SET LOCAL app.workspace_id = '<workspace uuid>';
CREATE FUNCTION core.current_workspace() RETURNS uuid
  LANGUAGE sql STABLE PARALLEL SAFE
  AS $$ SELECT nullif(current_setting('app.workspace_id', true), '')::uuid $$;
```

### Tenancy

```
CREATE TABLE core.organisation (
  id         uuid PRIMARY KEY,                    -- UUIDv7, made by the application
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE core.workspace (
  id              uuid PRIMARY KEY,
  organisation_id uuid NOT NULL REFERENCES core.organisation (id),
  name            text NOT NULL,
  time_zone       text NOT NULL DEFAULT 'UTC',     -- local days are cut in this zone
  data_region     text NOT NULL,                   -- as the contract names it
  settings        jsonb NOT NULL DEFAULT '{}',
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE core.app_user (
  id           uuid PRIMARY KEY,
  idp_subject  text NOT NULL UNIQUE,               -- 'sub' claim from Keycloak
  email        text NOT NULL,
  display_name text NOT NULL,
  locale       text NOT NULL DEFAULT 'en'
);
CREATE UNIQUE INDEX app_user_email ON core.app_user (lower(email));

CREATE TABLE core.membership (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  user_id      uuid NOT NULL REFERENCES core.app_user (id),
  role         text NOT NULL CHECK (role IN ('workspace_admin', 'manager', 'reviewer',
                 'engineer', 'field_engineer', 'care_agent', 'viewer')),
  PRIMARY KEY (workspace_id, user_id)
);
```

### Network and KPI facts

```
CREATE TABLE net.site (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  code         text NOT NULL,
  lat          double precision,
  lon          double precision,
  UNIQUE (workspace_id, code)
);

CREATE TABLE net.cell (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- compact key for fact rows
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  site_id      uuid REFERENCES net.site (id),
  name         text NOT NULL,                      -- as the OSS spells it
  rat          text NOT NULL CHECK (rat IN ('NR', 'LTE', 'UMTS', 'GSM')),
  band         text,
  pci          integer,
  azimuth_deg  smallint CHECK (azimuth_deg BETWEEN 0 AND 359),
  first_seen   date NOT NULL,
  last_seen    date NOT NULL,
  UNIQUE (workspace_id, name)
);

CREATE TABLE net.cell_group (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  kind         text NOT NULL CHECK (kind IN ('region', 'cluster', 'vendor', 'custom')),
  name         text NOT NULL,
  UNIQUE (workspace_id, kind, name)
);

CREATE TABLE net.group_member (
  workspace_id uuid NOT NULL,
  group_id     uuid NOT NULL REFERENCES net.cell_group (id),
  cell_id      integer NOT NULL REFERENCES net.cell (id),
  PRIMARY KEY (group_id, cell_id)
);

CREATE TABLE kpi.definition (
  workspace_id uuid     NOT NULL REFERENCES core.workspace (id),
  slot         smallint NOT NULL CHECK (slot > 0),  -- position in the fact arrays; never reused
  code         text     NOT NULL,                   -- e.g. 'pscell_change_sr'
  name         text     NOT NULL,
  unit         text     NOT NULL,                   -- '%', 'Mbps', 'count', 'dBm'
  better       text     NOT NULL CHECK (better IN ('higher', 'lower')),
  agg          text     NOT NULL CHECK (agg IN ('ratio', 'sum', 'mean', 'max', 'min')),
  weight_slot  smallint,                            -- weights a ratio that arrives without counters
  target       real,
  alarm_at     real,
  retired_at   timestamptz,
  PRIMARY KEY (workspace_id, slot),
  UNIQUE (workspace_id, code)
);

-- One row per cell and hour; the arrays are indexed by KPI slot.
-- No foreign keys here: the loader checks cells and loads, so bulk COPY stays fast.
CREATE TABLE kpi.cell_hour (
  workspace_id uuid        NOT NULL,
  cell_id      integer     NOT NULL,
  period_start timestamptz NOT NULL,
  load_id      uuid        NOT NULL,
  val          real[]      NOT NULL,   -- val[slot]; NULL means missing ('/0', NIL, blank)
  num          real[],                 -- numerators, when the source sends counters
  den          real[],                 -- denominators
  flags        smallint    NOT NULL DEFAULT 0,   -- 1 outage, 2 partial hour, 4 corrected
  PRIMARY KEY (workspace_id, cell_id, period_start)
) PARTITION BY RANGE (period_start);

CREATE INDEX cell_hour_time ON kpi.cell_hour USING brin (period_start);

-- Made ahead of time by the monthly maintenance job
CREATE TABLE kpi.cell_hour_2026_12 PARTITION OF kpi.cell_hour
  FOR VALUES FROM ('2026-12-01 00:00+00') TO ('2027-01-01 00:00+00');

-- kpi.cell_day has the same columns, keyed by the start of the local day
```

### Analysis

```
CREATE TABLE analysis.run (
  id             uuid PRIMARY KEY,
  workspace_id   uuid NOT NULL REFERENCES core.workspace (id),
  kind           text NOT NULL CHECK (kind IN ('daily', 'ad_hoc', 'verification')),
  day            date NOT NULL,
  model_versions jsonb NOT NULL,                   -- cause, forecast and anomaly models used
  status         text NOT NULL CHECK (status IN ('running', 'done', 'failed', 'superseded')),
  started_at     timestamptz NOT NULL DEFAULT now(),
  finished_at    timestamptz
);

CREATE TABLE analysis.episode (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  cell_id      integer NOT NULL REFERENCES net.cell (id),
  slot         smallint NOT NULL,
  started_on   date NOT NULL,
  ended_on     date,                               -- NULL while it lasts
  worst_value  real
);

CREATE TABLE analysis.issue (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  run_id       uuid NOT NULL REFERENCES analysis.run (id),
  cell_id      integer NOT NULL REFERENCES net.cell (id),
  slot         smallint NOT NULL,
  day          date NOT NULL,
  value        real,
  baseline     real,
  impact       real NOT NULL,                      -- traffic or users affected × depth below normal
  rank         integer NOT NULL,
  severity     text NOT NULL CHECK (severity IN ('critical', 'major', 'minor')),
  episode_id   uuid REFERENCES analysis.episode (id),
  FOREIGN KEY (workspace_id, slot) REFERENCES kpi.definition (workspace_id, slot),
  UNIQUE (run_id, cell_id, slot)
);
CREATE INDEX issue_worklist ON analysis.issue (workspace_id, day, rank);
```

### Workflow

```
CREATE TABLE workflow.case_item (                  -- CASE is a reserved word in SQL
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  title        text NOT NULL,
  origin       text NOT NULL CHECK (origin IN ('issue', 'email', 'complaint', 'change', 'manual')),
  state        text NOT NULL CHECK (state IN ('open', 'in_progress', 'waiting', 'verifying', 'closed')),
  priority     text NOT NULL CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
  owner_id     uuid REFERENCES core.app_user (id),
  due_at       timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  closed_at    timestamptz
);

CREATE TABLE workflow.change (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  case_id      uuid REFERENCES workflow.case_item (id),
  summary      text NOT NULL,                      -- e.g. 'tilt change on 12 cells'
  cell_ids     integer[] NOT NULL,
  done_at      timestamptz NOT NULL,
  window_days  smallint NOT NULL DEFAULT 3,        -- days after the change before judging
  rollback     text,
  ticket_ref   text
);

CREATE TABLE workflow.verification (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  change_id    uuid NOT NULL REFERENCES workflow.change (id),
  before_range tstzrange NOT NULL,
  after_range  tstzrange NOT NULL,
  oss_result   jsonb NOT NULL,     -- per KPI: before, after, difference, test, p-value, sample size
  field_result jsonb,              -- the same test points before and after, when taken
  verdict      text NOT NULL CHECK (verdict IN ('pass', 'fail', 'not_enough_data')),
  decided_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE workflow.approval (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  subject_type text NOT NULL CHECK (subject_type IN
                 ('reply', 'report', 'ticket', 'compliance_pack', 'change_draft')),
  subject_id   uuid NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  decided_by   uuid REFERENCES core.app_user (id),
  decision     text CHECK (decision IN ('approved', 'edited', 'rejected')),
  comment      text,
  decided_at   timestamptz
);
CREATE INDEX approval_open ON workflow.approval (workspace_id, requested_at)
  WHERE decision IS NULL;
```

### Mail and the agent

```
CREATE TABLE intake.mailbox (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  kind         text NOT NULL CHECK (kind IN ('routing', 'graph', 'gmail', 'imap')),
  address      text NOT NULL,
  sync_cursor  text,               -- Graph delta link or Gmail history ID
  renew_by     timestamptz,        -- subscription or watch expiry
  secret_ref   text                -- envelope-encrypted credentials, stored apart
);

CREATE TABLE intake.mail_thread (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  mailbox_id   uuid NOT NULL REFERENCES intake.mailbox (id),
  thread_key   text NOT NULL,      -- References and In-Reply-To chain, or the provider's thread ID
  subject      text,
  email_type   text,               -- one of the seven types, from the classifier
  case_id      uuid REFERENCES workflow.case_item (id),
  UNIQUE (mailbox_id, thread_key)
);

CREATE TABLE intake.mail_message (
  id                  uuid PRIMARY KEY,
  workspace_id        uuid NOT NULL,
  thread_id           uuid NOT NULL REFERENCES intake.mail_thread (id),
  mailbox_id          uuid NOT NULL REFERENCES intake.mailbox (id),
  internet_message_id text NOT NULL,
  from_addr           text NOT NULL,
  received_at         timestamptz NOT NULL,
  auth                jsonb NOT NULL,      -- SPF, DKIM and DMARC results
  raw_key             text NOT NULL,       -- the raw message in object storage
  gate                text NOT NULL CHECK (gate IN ('pass', 'quarantine')),
  UNIQUE (mailbox_id, internet_message_id) -- a repeated push changes nothing
);

CREATE TABLE ai.agent_run (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  message_id   uuid NOT NULL UNIQUE REFERENCES intake.mail_message (id),  -- one run per inbound email
  state        text NOT NULL,                      -- received … done, as in the architecture
  autonomy     text NOT NULL CHECK (autonomy IN ('observe', 'advise', 'act_with_approval', 'act')),
  tool_calls   smallint NOT NULL DEFAULT 0,
  tokens_in    integer NOT NULL DEFAULT 0,
  tokens_out   integer NOT NULL DEFAULT 0,
  versions     jsonb NOT NULL,                     -- prompt, tool schema and model versions
  started_at   timestamptz NOT NULL DEFAULT now(),
  finished_at  timestamptz,
  error        text
);
```

### Job queue

```
CREATE TABLE core.job (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid,
  kind         text NOT NULL,                      -- 'ingest', 'analyse', 'notes', 'agent', 'send', …
  payload      jsonb NOT NULL,
  dedupe_key   text UNIQUE,                        -- e.g. 'ingest:' and the file's SHA-256
  run_after    timestamptz NOT NULL DEFAULT now(),
  attempts     smallint NOT NULL DEFAULT 0,
  max_attempts smallint NOT NULL DEFAULT 3,
  locked_by    text,
  locked_at    timestamptz,
  done_at      timestamptz,
  failed_at    timestamptz,                        -- the dead-letter state
  last_error   text
);
CREATE INDEX job_ready ON core.job (kind, run_after)
  WHERE done_at IS NULL AND failed_at IS NULL;

-- A worker claims its next job. A lock older than 15 minutes counts as abandoned;
-- a sweeper sets failed_at once attempts reach max_attempts.
UPDATE core.job
   SET locked_by = $1, locked_at = now(), attempts = attempts + 1
 WHERE id = (
   SELECT id FROM core.job
    WHERE kind = ANY ($2)
      AND done_at IS NULL AND failed_at IS NULL
      AND run_after <= now()
      AND attempts < max_attempts
      AND (locked_at IS NULL OR locked_at < now() - interval '15 minutes')
    ORDER BY run_after
    LIMIT 1
    FOR UPDATE SKIP LOCKED)
RETURNING id, kind, payload, workspace_id;
```

### Audit chain

```
CREATE TABLE audit.event (
  workspace_id uuid NOT NULL,
  seq          bigint NOT NULL,                    -- position in the workspace's chain
  at           timestamptz NOT NULL DEFAULT clock_timestamp(),
  actor        text NOT NULL,                      -- user ID, 'agent:<run ID>' or 'system'
  action       text NOT NULL,                      -- 'report.approved', 'mail.sent', …
  target       text NOT NULL,
  detail       jsonb NOT NULL DEFAULT '{}',
  prev_hash    bytea NOT NULL,
  hash         bytea NOT NULL,
  PRIMARY KEY (workspace_id, seq)
);

CREATE FUNCTION audit.chain() RETURNS trigger
  LANGUAGE plpgsql AS $$
DECLARE
  v_seq  bigint;
  v_hash bytea;
BEGIN
  -- one writer per workspace chain at a time
  PERFORM pg_advisory_xact_lock(hashtextextended('audit:' || NEW.workspace_id::text, 0));
  SELECT e.seq, e.hash INTO v_seq, v_hash
    FROM audit.event e
   WHERE e.workspace_id = NEW.workspace_id
   ORDER BY e.seq DESC
   LIMIT 1;
  NEW.seq       := coalesce(v_seq, 0) + 1;
  NEW.prev_hash := coalesce(v_hash, '\x00'::bytea);
  NEW.hash      := sha256(NEW.prev_hash || convert_to(concat_ws('|',
                     NEW.workspace_id, NEW.seq,
                     to_char(NEW.at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'),
                     NEW.actor, NEW.action, NEW.target, NEW.detail::text), 'UTF8'));
  RETURN NEW;
END $$;

CREATE TRIGGER audit_chain BEFORE INSERT ON audit.event
  FOR EACH ROW EXECUTE FUNCTION audit.chain();

GRANT SELECT, INSERT ON audit.event TO cs_app;     -- never UPDATE or DELETE
```

### Row-level security

```
-- A migration helper applies this to every table that has workspace_id
ALTER TABLE analysis.issue ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis.issue FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON analysis.issue
  USING (workspace_id = core.current_workspace())
  WITH CHECK (workspace_id = core.current_workspace());
-- Partitioned tables get the policy on the parent; cs_app is never granted a partition.
```

### What the checks showed

- With app.workspace_id set, the application role saw only its own workspace's rows. With no setting it saw none, and writing a row for another workspace was refused.
- An issue for a KPI slot that the workspace does not define was refused by the composite foreign key.
- Three audit events chained and re-hashed correctly, and the application role could not update them.
- The first data worker claimed the ingest job, the second found nothing left, and the AI worker claimed only its own kind; a duplicate ingest job was dropped by its dedupe key.
- A day's query touched only that month's partition.

## KPI data model

KPI facts are the largest and most-read data in the product, so their shape decides speed, cost and accuracy. The design stores one row per cell and period, with every KPI value in an array indexed by the KPI's slot in the workspace catalogue.

### Why one row per cell and hour

|  | One row per value | One row per cell and hour (chosen) |
| --- | --- | --- |
| Rows a day at 5,000 cells × 30 hourly KPIs | 3.6 million | 120,000 |
| Bytes per cell-hour, with the primary key | about 4,100 | about 580 |
| Hourly facts kept 13 months | about 190 GB | about 28 GB |
| Reading every KPI of a cell-hour (ranking, notes) | 30 index entries | One row |
| Reading one KPI across every cell | An index on the KPI | Whole rows, then the slot |
| Adding a KPI | New rows | A new slot; older rows read it as missing |

The daily ranking, cause model and notes all read every KPI of a cell together, which is the access this shape serves best. The one pattern it serves less well, a single KPI scanned across every cell for long periods, is the trigger for the ClickHouse path below.

### Catalogue and slots

- Each workspace has its own catalogue in kpi.definition. A KPI's slot is its position in the arrays and is never reused; a retired KPI keeps its slot.
- Vendor packs pre-fill the catalogue and the column map. The first pack covers the Huawei NR daily and hourly workbooks; new vendors arrive as new packs, not new tables.
- Each KPI records its unit, which direction is better, its aggregation rule, its target and alarm level, and, for a rate that arrives without counters, the traffic KPI used to weight it.

### Missing values and outages

- "/0", NIL, blanks and text in a number column are stored as missing. A real zero stays zero.
- A cell-hour is an outage when availability falls below its threshold or every value is missing. Outage hours are left out of every rate and counted in availability. In the pilot workbook 18.1% of cell-days were outages, enough to drag every average down if they counted.
- Every aggregate reports its coverage ("21 of 24 hours"), and the notes say so when coverage is low.

### Aggregation rules

| KPI kind | Examples | Across hours and cells | Why |
| --- | --- | --- | --- |
| Rate with counters | PSCell change success, RRC setup success, call drops | Sum of numerators ÷ sum of denominators | Each cell counts by its attempts. In the schema test, a 10-attempt cell at 50% pulled a plain average down to 75.0%, while the true rate across both cells was 98.5% |
| Rate without counters | A percentage the export sends alone | Mean weighted by the KPI's weight slot (attempts or traffic), marked approximate | The closest figure to the true rate when counters are missing |
| Volume | Data traffic, call minutes | Sum | Volumes add up |
| Level | Average CQI, average RSRP | Mean, weighted by samples when the export gives them | A level does not add up |
| Peak | Most RRC-connected users | Maximum | Peaks do not add up |
| Availability | Cell availability | Available time ÷ period time | The one KPI where outage hours stay in |

### Time, loads and corrections

- Periods are stored in UTC. Local days are cut in the workspace's time zone, and daily rows are keyed by the start of the local day.
- 15-minute data, where a client sends it, is summed into hours at load; the original file keeps the detail.
- A load is all or nothing: rows are copied into a staging table, checked, then written to the partitions in one transaction.
- The same file twice is ignored by its hash. A new file for a source and period already loaded writes a new load, replaces those rows and marks the old load superseded; reports built on the old rows are flagged.
- Late data for a day already analysed re-runs that day, and the earlier run is marked superseded rather than edited.

### Rollups and baselines

- kpi.cell_day is built from hourly rows when a client sends only hourly data; kpi.group_day is built nightly and again after late data. Both follow the aggregation rules above.
- Baselines cover the last 28 days, without outage days or days with an open change on the cell. They store the median, the 10th and 90th percentiles, the median absolute deviation and a median for each local hour.
- The anomaly score uses the robust z-score (value − median) ÷ (1.4826 × MAD), so one bad day does not move the yardstick.

```
CREATE TABLE kpi.baseline (
  workspace_id uuid     NOT NULL,
  cell_id      integer  NOT NULL,
  slot         smallint NOT NULL,
  window_end   date     NOT NULL,   -- last day of the 28-day window
  days_used    smallint NOT NULL,   -- outage days and days with open changes are left out
  median       real,
  p10          real,
  p90          real,
  mad          real,                -- median absolute deviation
  hour_median  real[],              -- 24 values, local hours
  PRIMARY KEY (workspace_id, cell_id, slot)
);
```

### Indexes and queries

- Fact partitions carry the primary key (workspace, cell, period start) and a BRIN index on the period start. Loads arrive in time order, so BRIN stays tiny and lets a day's query skip every other block; queries for one day touch one partition.
- The worklist reads analysis.issue by (workspace, day, rank); open approvals have a partial index.
- Nothing indexes single array elements. When one KPI must be scanned across every cell, that is the ClickHouse trigger.

```
-- PSCell change success per group for one local day in Pakistan (UTC+5),
-- by ratio of sums from hourly counters; slot 17 in this workspace's catalogue
SELECT m.group_id,
       100 * sum(h.num[17]) / nullif(sum(h.den[17]), 0) AS pscell_change_sr,
       count(*)                                         AS cell_hours_used
FROM kpi.cell_hour h
JOIN net.group_member m ON m.cell_id = h.cell_id
WHERE h.period_start >= '2026-11-17 00:00+05'
  AND h.period_start <  '2026-11-18 00:00+05'
  AND h.num[17] IS NOT NULL AND h.den[17] > 0
GROUP BY m.group_id;

-- One cell's last 14 days for one KPI, with its normal band
SELECT h.period_start, h.val[17] AS value, b.p10, b.median, b.p90
FROM kpi.cell_hour h
JOIN kpi.baseline b
  ON b.workspace_id = h.workspace_id AND b.cell_id = h.cell_id AND b.slot = 17
WHERE h.cell_id = 4182
  AND h.period_start >= now() - interval '14 days'
ORDER BY h.period_start;
```

### Before-and-after statistics

- The before window is the same hours over the 7 days before the change; the after window is the agreed number of days after it, 3 by default.
- Rates with counters are compared by ratio of sums with a two-proportion test; levels are compared with a Mann–Whitney test on hourly values.
- Each KPI has a minimum sample per window. Below it, the verdict is "not enough data" rather than a guess.
- The change passes when the targeted KPI improves or holds and no guard KPI worsens beyond its tolerance; it fails when any guard KPI does. Field results at the same test points join the verdict when they exist.

### Scale-out to ClickHouse

The switch happens per workspace when hourly data passes about 20,000 cells, when hourly retention must go beyond 13 months, or when trend queries pass 1 second at the 95th percentile. Loads write to both stores during the move; reads follow a workspace flag.

```
-- ClickHouse sketch: the same facts; a newer load replaces an older one for the same key
CREATE TABLE kpi_cell_hour
(
    workspace_id UUID,
    cell_id      UInt32,
    period_start DateTime('UTC'),
    loaded_at    DateTime64(3, 'UTC'),
    val          Array(Nullable(Float32)),
    num          Array(Nullable(Float32)),
    den          Array(Nullable(Float32))
)
ENGINE = ReplacingMergeTree(loaded_at)
PARTITION BY toYYYYMM(period_start)
ORDER BY (workspace_id, cell_id, period_start);
```

## API design

One API serves the web app, the field app, client systems and client agents. An OpenAPI 3.1 document generated from the code is the contract: CI checks it on every change, and typed clients for both apps are generated from it.

### Conventions

| Topic | Rule |
| --- | --- |
| Base path | /v1/workspaces/{ws}/… for everything scoped to a workspace; /v1/me and inbound hooks sit outside it |
| Authentication | OIDC bearer tokens from Keycloak for people; integration keys with scopes for machines, stored hashed and shown once |
| Workspace | Taken from the path, checked against the caller's memberships, then set for row-level security |
| Pagination | Cursor-based: ?limit=50&cursor=… returns data and next_cursor; at most 200 per page |
| Filtering and sorting | Query parameters, such as ?day=2026-11-17&severity=critical&sort=-impact |
| Idempotency | An Idempotency-Key header on every POST that creates or sends; a replay within 24 hours returns the first response |
| Concurrency | An ETag on each resource; If-Match is required to change cases, notes, KPIs and settings, and a stale one gets 412 |
| Long work | 202 Accepted with a job link; progress arrives over Server-Sent Events |
| Time | RFC 3339 timestamps in UTC; days as YYYY-MM-DD in the workspace's time zone |
| Errors | RFC 9457 problem details (application/problem+json) with type, title, status, detail and instance, plus a trace_id and, for bad input, errors[] |
| Limits | Per key and per user; 429 with Retry-After |
| Versions | Additive changes within v1; breaking changes only in v2, announced with Deprecation and Sunset headers at least six months ahead |

### Endpoints

Paths below sit under /v1/workspaces/{ws} unless they start with /v1.

| Area | Endpoints | Purpose | Who |
| --- | --- | --- | --- |
| Session | GET /v1/me | The user, their workspaces and roles | Anyone signed in |
| Sources and loads | GET POST PATCH /sources, POST /sources/{id}/test, POST /files, GET /loads, GET /loads/{id} | Feeds and mapping, a test parse of a sample file, uploads, load status with rejected rows | Workspace admin; engineers read |
| KPIs | GET /kpis, PATCH /kpis/{slot}, GET /cells/{id}/series, GET /groups/{id}/series, POST /kpi-queries | Catalogue and thresholds, time series with the normal band, aggregate queries in a small JSON query format, never SQL | Engineer; admins change thresholds |
| Network | GET /cells, GET /cells/{id}, GET /cells/near, POST /topology-imports | Search, the cell page (attributes, open issues, changes, alarms), cells near a place, site database imports | Engineer; care agent for /cells/near |
| Worklist | GET /issues, GET /issues/{id}, PATCH /issues/{id}, POST /issues/{id}/labels | Ranked issues for a day, their evidence and causes, triage state, feedback for learning | Engineer |
| Analysis | POST /runs, GET /runs/{id} | Re-run a day or a scope | Engineer |
| Cases and changes | GET POST /cases, GET PATCH /cases/{id}, POST /cases/{id}/changes, GET /verifications/{id} | Tracked work, registered changes, before-and-after verdicts | Engineer |
| Reports and notes | GET /reports, GET /reports/{id}, PATCH /notes/{id}, GET /reports/{id}/file | Drafts with their number-check results, edits, PDF and Word downloads | Engineers edit; reviewers approve |
| Approvals | GET /approvals, POST /approvals/{id}/decision | One queue for replies, P1 tickets, compliance packs and change drafts | Reviewer or manager, by type |
| Mail and agent | GET POST /mailboxes, GET /threads, GET /threads/{id}, GET /agent-runs/{id} | Connected mailboxes, threads by type and state, each run's steps and tool calls | Workspace admin; engineers read |
| Questions | POST /questions | A question in plain words; the answer streams back with its facts and sources | Engineer, manager |
| Field | POST /devices, GET /visits, POST /sessions, POST /sessions/{id}/samples, POST /sessions/{id}/results, POST /visits/{id}/photos | Enrolment, assigned visits, batched samples (idempotent by sample ID), results and resumable photo uploads | Field engineer |
| Integrations | GET POST /webhooks, GET POST /integrations, POST /integrations/{id}/test | Client webhooks, ticketing and chat connections | Workspace admin |
| Administration | GET POST PATCH /members, GET POST DELETE /api-keys, GET /usage, GET /audit, POST /audit/verify, GET /licence | Members and roles, keys, metering, the audit log and its chain check, licence state | Workspace or organisation admin |
| Events | GET /events | Server-Sent Events: job progress, new issues, approvals, report status | Any member |
| Inbound hooks | POST /v1/hooks/mail-routing, /graph, /gmail, /billing | Mail events and billing webhooks, each checked by signature or validation token | Providers only |

### Webhooks

- Events: issue.created, report.ready, report.sent, approval.requested, approval.decided, case.updated, verification.completed and load.failed.
- Each delivery carries CellScribe-Signature: t=<unix seconds>, v1=<hex HMAC-SHA256 of "t.body" with the endpoint's secret>, and receivers reject anything older than 5 minutes.
- Delivery is at least once, retried with backoff for 24 hours; each event has an id for de-duplication. Attempts are kept 30 days.

### MCP server

- Streamable HTTP at /v1/mcp, authenticated with OAuth client credentials or an integration key that holds the mcp:read scope.
- It publishes the agent's nine read-only tools with the same schemas: data_health, rank_worst_cells, explain_cell, kpi_trend, neighbour_check, what_changed, cells_near, outage_status and compliance_pack.
- Tool results carry facts with their source IDs, so the client's agent can cite them. Write tools stay internal, as the architecture requires.

### Examples

Ranked issues for a day. Values come from the pilot episode; IDs are examples.

```
GET /v1/workspaces/019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10/issues?day=2026-11-17&limit=1
Authorization: Bearer <token>

{
  "data": [
    {
      "id": "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
      "rank": 1,
      "day": "2026-11-17",
      "cell": { "id": 4182, "name": "NR_0412_2", "site": "0412" },
      "kpi": { "code": "pscell_change_sr", "name": "PSCell change success", "unit": "%" },
      "value": 51.5,
      "baseline": 74.5,
      "coverage": { "hours": 24, "of": 24 },
      "impact": 0.83,
      "severity": "critical",
      "episode": { "started_on": "2026-11-15", "days": 3 },
      "causes": [
        { "code": "x2_link_fault", "label": "X2 link to the LTE anchor", "probability": 0.61 },
        { "code": "missing_neighbour", "label": "Missing NR neighbour", "probability": 0.22 }
      ],
      "state": "new",
      "case_id": null
    }
  ],
  "next_cursor": "eyJyYW5rIjoxfQ"
}
```

An error, as problem details:

```
{
  "type": "/problems/unknown-kpi",
  "title": "Unknown KPI",
  "status": 422,
  "detail": "No KPI with code 'pscell_sr' in this workspace. Did you mean 'pscell_change_sr'?",
  "instance": "/v1/workspaces/019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10/kpi-queries",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "errors": [{ "pointer": "/kpis/0", "detail": "unknown code" }]
}
```

A webhook after a change passed:

```
{
  "id": "019a9d10-2b7e-7c55-8f03-6a1b9e4d2c88",
  "type": "verification.completed",
  "created_at": "2026-11-21T04:05:00Z",
  "workspace_id": "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
  "data": {
    "change_id": "019a8f55-0d2a-7a91-b7c4-1e9f3a5d7b20",
    "verdict": "pass",
    "kpis": [
      { "code": "pscell_change_sr", "before": 74.5, "after": 92.0, "p_value": 0.001 }
    ]
  }
}
```

## Web app UX

The web app is a working tool for people who open it every morning. It starts from what needs attention, shows why, and puts the next action one key away.

### Who uses it

| Role | Question they bring | Starts on | Main tasks |
| --- | --- | --- | --- |
| Engineer | What broke yesterday, and why? | Worklist | Triage, open cases, log changes, check verdicts, ask questions |
| Reviewer | Is today's report right? | Reports | Check the numbers, edit the wording, approve, assign |
| Manager | Are we improving, and is the team keeping up? | Reports, then Cases | Trends, compliance packs, approving anything that leaves the company |
| Care agent | What do I tell this customer? | Inbox, complaint view | Enter or open a complaint, send the approved answer |
| Workspace admin | Is data arriving, and is everything connected? | Settings | Sources, KPIs, members, mailboxes, integrations, branding |
| Viewer | What state is the network in? | Worklist, read-only | Read |

Field engineers work in the field app, and organisation admins use Settings across their workspaces.

### Principles

1. Worklist first. The app opens on ranked issues, not on a wall of charts.
2. Every number links to its evidence: the chart, the rows and the file it came from.
3. The draft is the product. Reports and replies arrive written; people approve, edit or reject, and their edits teach the system.
4. Say how sure. Probabilities appear as words and numbers, and missing data is in plain view ("21 of 24 hours").
5. Keyboard first for engineers, touch-friendly for managers on tablets.
6. Calm by default. Colour marks state, and red appears only for critical.
7. One fact, two depths. Care agents get plain language; engineers get counters and charts.

### Site map

![Site map · 8 areas](media/database-and-interface-design/image2.png)

Site map · 8 areas

Every area is one click from the rail, and every list keeps its filters in the URL, so a shared link shows a colleague the same view.

### Key screens

| Screen | Purpose | What is on it |
| --- | --- | --- |
| Worklist | Decide what to work on today | Day picker, data-health strip, filters, ranked rows (cell, KPI, value against normal, cause, impact), evidence panel, bulk actions |
| Issue | Decide what to do about one problem | Trend with the normal band and the episode, causes with evidence for and against, neighbours, changes and alarms, case and dismiss actions |
| Report review | Approve today's draft | The draft beside its facts table, number-check badges, edit history, approve and send |
| Inbox | Watch what the agent is doing | Threads by type and state, each run's steps and tool calls, approval cards, quarantine |
| Case | Follow work through to a verdict | Timeline, linked issues and emails, changes, field visits, verification, tickets |
| Verification | Judge a change | Before and after per KPI, the test and sample size, field results at the same points, the verdict |
| Network map | See problems in place | Cells as sectors coloured by their worst KPI; a click opens the cell page |
| Settings | Run the workspace | Sources and the mapping wizard, KPI catalogue and thresholds, members, mailboxes, integrations, branding, billing, and the audit log with its chain check |

### Worklist wireframe

![Worklist · desktop wireframe](media/database-and-interface-design/image3.png)

Worklist · desktop wireframe

The selected row drives the evidence panel on the right, so an engineer works down the list without leaving the page.

## User flows

Three flows carry most of the daily value. Each names the screens it uses and what "done" means.

### Morning triage

Who: an RF engineer. Starts: the daily report arrives; within 10 minutes the worklist and the draft reply are ready, and a notification links to both.

1. Open the Worklist with yesterday preselected. The data-health strip shows files loaded and cells covered, and partial data shows a banner.
2. Scan the top of the list. Each row shows the value against the cell's normal, the likely cause and the impact; j and k move through it and the evidence panel follows.
3. Open an issue: the trend with its normal band and the episode shaded, neighbours, recent changes and alarms, and each cause with the evidence for and against it.
4. Decide: open a case with the title, cells, KPI and cause filled in; dismiss with a reason (known outage, planned work, data error); or watch it, which keeps it on tomorrow's list.
5. Accepting or correcting the cause stores a label for the learning loop.

Done when every critical issue has a case or a dismissal reason. Design target: the top 10 reviewed in 15 minutes.

### Complaint handling

Who: a care agent, then an engineer if needed. Starts: a complaint forwarded to the mailbox, or entered under Inbox → New complaint with a place (an address or a map pin), a time window and the service affected.

1. CellScribe masks phone numbers and names, finds the place and lists the serving-cell candidates.
2. It checks outages, alarms and KPIs for those cells over the window.
3. The care view shows a plain-language verdict ("known outage, now restored", "network normal at that time" or "degraded, passed to engineering"), a suggested reply and a reference number. Engineers see the same case with counters and charts.
4. The care lead approves the reply, which goes back on the original thread, and the ticket is opened or updated.
5. When the network was degraded, an engineering case opens with the complaint attached, and a field visit can be proposed from it.

Done when the customer has an answer and, where needed, an engineering case exists. Target: a draft answer within 3 minutes.

### Change validation

Who: an engineer, with a field engineer when the change needs proof in the field. Starts: a "change done" email, or Log a change on a case.

1. The engineer records the cells, what changed and when, the rollback plan and the judging window (3 days unless set).
2. CellScribe fixes the before window (the same hours over the previous 7 days) and proposes field test points around the cells.
3. When the change is planned ahead, the field engineer records a baseline at those points with the field app.
4. After the change, the app reminds the field engineer to repeat the same script at the same points.
5. When the window closes, the Verification screen shows before and after for each KPI by ratio of sums, the test used and the sample size, beside the field results, under one verdict: pass, fail or not enough data.
6. A fail suggests the rollback, opens a ticket and reopens the case; a pass closes the case with the verdict attached.

Done when the verdict is recorded and the case is closed or reopened.

### Other flows

| Flow | Who | Path |
| --- | --- | --- |
| Report approval | Reviewer | Notification → Reports → the draft beside its facts, every number check green → edit the wording → approve → sent to the distribution list |
| Onboarding a source | Workspace admin | Settings → Sources → connect a mailbox or upload a sample → the mapping wizard matches headers to the vendor pack → review unmatched columns → test parse → schedule; the first draft follows the next report |
| Asking a question | Manager or engineer | Ask → a question in plain words → an answer with a facts table and links to the cells and issues behind it → save or share |
| Approving from chat | Reviewer | A Teams or Slack card → approve, edit or reject; an edit opens the app at the draft |

### States every screen handles

| State | What the person sees |
| --- | --- |
| Loading | Skeleton rows in the final layout, never a blank page or a spinner over everything |
| Empty | In a new workspace, a sample dataset and the setup checklist; on a quiet day, "No critical issues" with the time of the last load |
| Partial data | A banner such as "3 of 4 files loaded; the ranking may change", linked to the load |
| Stale | When the newest data is more than 26 hours old, a banner with the last load time and a link to source health |
| Error | The problem's title in plain words, a retry, and the trace ID for support |
| No permission | The role that is needed and who the workspace admins are |

## Field app UX

The field app does three jobs: test, investigate and validate a change. It is built for one hand, bright sunlight and no signal. Android carries the full feature set, because only Android lets apps read radio measurements.

### Screen map

| Screen | Shows | Main actions | Offline |
| --- | --- | --- | --- |
| Sign-in | Workspace and user | Enrol with a one-time code, then single sign-on | Needs a connection once |
| Visits | Today's and upcoming visits, nearest first | Open a visit, start an ad-hoc test | Yes |
| Visit | Cells and their open issues, a map, the checklist, the test plan | Start a session, tick checklist items, add notes | Yes |
| Session | Live serving and neighbour cells, signal readings, test progress, the route | Pause, mark a point, stop | Yes |
| Results | Test results, photos, notes | Retake a photo, add notes, finish the visit | Yes |
| Sync | Items waiting to upload and the last sync time | Retry; upload on Wi-Fi only | Shows the queue |
| Settings | Units, speed-test server, data saver | Change settings, sign out | Yes |

### Wireframe

![Field app · visit, session and results screens](media/database-and-interface-design/image4.png)

Field app · visit, session and results screens

A visit moves left to right. Every screen works without signal, and results wait on the phone until it can sync.

### What the app records

| Data | Source on Android | Note |
| --- | --- | --- |
| Serving and neighbour cells: PCI, NR-ARFCN, TAC, cell ID | CellIdentityNr through getAllCellInfo | Android 10 and later; needs the precise location permission |
| NR signal: SS-RSRP, SS-RSRQ, SS-SINR and CSI values | CellSignalStrengthNr | Android 10 and later; many phones in NSA mode report only the LTE anchor |
| LTE signal: RSRP, RSRQ, RSSNR, CQI, timing advance | CellSignalStrengthLte |  |
| NR timing advance | CellSignalStrengthNr | Android 14 and later |
| The 5G mode shown to the user, such as NSA | TelephonyDisplayInfo | Android 11 and later |
| Location and its accuracy | Fused location provider | Recorded by a location foreground service while a session runs |
| Throughput, latency, jitter | The workspace's LibreSpeed server | The same server before and after a change |
| Phone model and OS version | Build information | No IMSI, IMEI or phone number is ever read |

### Permissions, asked when needed

| Permission | Asked when | If refused |
| --- | --- | --- |
| Precise location | The first session starts | Sessions cannot run, and the app explains why |
| Phone state | The first session starts, on phones that need it for some cell details | Only those details are skipped |
| Notifications | The first visit is assigned | Reminders appear inside the app only |
| Camera | The first photo | Photos are skipped; notes still work |

### Offline and sync

- Visits, test plans and cell lists download when assigned, and a phone keeps up to seven days of sessions.
- Every sample, result and photo gets a UUIDv7 on the phone, so uploads are batched and idempotent and a retry never duplicates.
- Photos upload in chunks and resume after a dropped connection.
- The server wins on visit details; the phone wins on measurements, which are append-only.
- Local data is encrypted, and revoking a device wipes it.

### Built for the field

- Targets of at least 48 dp, with primary actions at the bottom, within reach of a thumb.
- A high-contrast theme for sunlight, and large live readings with the unit beside each.
- Sampling slows when the phone is still or the battery is low, and the session screen shows the battery cost.
- Clear states: recording, paused, no signal, saved, synced.

### iOS

iOS gives apps no access to cellular signal measurements, so the iPhone version (V2) runs speed and latency tests, checklists, photos and notes, and says plainly that radio readings need an Android phone.

## Design system

One set of tokens drives the web app, the field app, the PDF and Word reports and the emails, so a branding change lands everywhere at once.

### Tokens

| Group | Values | Notes |
| --- | --- | --- |
| Colour | Neutral greys, one brand accent per workspace, and status colours for critical, major, minor, good and information | Status colours always come with an icon or a word; colour never carries meaning alone |
| Charts | A categorical palette checked for colour-vision deficiency, the normal band in a light neutral, targets as dashed lines | The same chart tokens serve the light and dark themes |
| Type | Inter for the interface and Noto Sans Arabic for Arabic, with tabular figures in every table | Both fonts ship with the app under the SIL Open Font License |
| Sizes | 12, 14, 16, 20, 24 and 32 px; 14 px body text on desktop, 16 px on phones |  |
| Spacing | A 4 px grid: 4, 8, 12, 16, 24, 32, 48 |  |
| Shape and depth | Corner radius 4 and 8; two elevations, raised and overlay |  |
| Motion | 150 to 250 ms; none when the system asks for reduced motion |  |

Tokens are defined once in JSON and compiled to CSS variables for the web, a theme object for React Native, and styles for the report templates.

### Components

| Component | Used for | Notes |
| --- | --- | --- |
| App shell and left rail | Every page | Collapses to icons; the workspace switcher sits at the top |
| Data table | Worklist, loads, cases, members | Virtualised rows, sticky header, keyboard navigation, column choice saved per user |
| KPI chart | Issue, cell and verification pages | The series with its normal band, the episode shaded, changes and alarms as markers, and a table view for screen readers |
| Sparkline | Table rows | The last 14 days with the normal band |
| Status pill and severity mark | Everywhere | An icon and a word, never colour alone |
| Probability label | Causes | A word with the number, such as "likely (61%)" |
| Evidence card | Issue and complaint pages | Each claim with the facts and links behind it |
| Approval card | The approval queue and chat cards | The draft, what changed from the original, approve, edit or reject |
| Number-check badge | Reports and notes | Green when every figure matches the facts; otherwise it lists each mismatch |
| Map panel | Network, complaints, field | MapLibre, with cells drawn as sectors and buttons for zoom and pan |
| Filter bar and day picker | List pages | Filters live in the URL, so a view can be shared |
| Toast, dialog, empty state | Everywhere | One pattern each |

### Accessibility

The web app meets WCAG 2.2 at level AA, checked by automated tests in CI and a manual pass before each release:

- Contrast of 4.5:1 for text and 3:1 for interface parts and chart marks.
- Focus is always visible and never hidden behind sticky headers or side panels (2.4.7, 2.4.11).
- Targets are at least 24 by 24 CSS pixels (2.5.8); the field app uses 48 dp targets for one-handed, gloved use.
- Anything done by dragging, such as panning the map or picking a chart range, also works with buttons (2.5.7).
- Help sits in the same place on every page (3.2.6), and forms never ask again for what the app already knows (3.3.7).
- Sign-in uses single sign-on with no puzzle or memory test (3.3.8).
- Every chart has a table view, and status is never shown by colour alone.

### White-label

- Per workspace: product name, logo, accent colour, email sender name and domain, report cover and footer, and a custom domain.
- The accent colour is checked on save. It must reach 3:1 against the background, and text placed on it must reach 4.5:1, or the save is refused with the reason.
- A client's own mail domain needs SPF and DKIM records; the settings page shows the records to add and checks them.
- Reports, emails, the web app and the field app all read the same branding tokens.

### Localisation

- English at launch; Arabic, written right to left, follows for Gulf clients, and Urdu after it.
- Layouts use logical CSS properties from the start, so right-to-left needs no rework, and directional icons mirror.
- Every string lives in ICU message format with plural rules; dates and times follow the user's locale and the workspace's time zone.
- Reports use Western digits by default, which the number checker reads; a workspace can switch to Arabic-Indic digits, and the checker reads those too.
- Model-written text follows the workspace's language, while facts packets stay language-neutral, so the checker works the same way in every language.

## Open questions

Nine questions to settle with the first pilot clients and the build team before V1:

- ☐ Run a 30-day hourly load test at 5,000 cells on the target server before locking in the KPI fact layout.
- ☐ Which vendor pack comes after Huawei NR: Ericsson, Nokia or ZTE? The first pilot clients decide.
- ☐ Do care teams need customer-identifying data such as phone numbers? If so, masking, retention and access rules come first.
- ☐ Arabic in V1 or V2, and which Gulf client needs it first?
- ☐ Should approvals also work from links in email, beside the app and chat cards?
- ☐ Is a limited iOS field app (speed tests, checklists, photos) worth shipping in V1?
- ☐ The portfolio view for managed service providers needs a security review before V1.
- ☐ API rate limits and the number of integration keys for each subscription tier.
- ☐ How long must audit events be kept for each client's regulator?

## Sources

Companion documents: [CellScribe — Product Functionality Plan](https://claude.ai/artifact/ARFhnXhYrE17dj8ye652mj) and [CellScribe — System Architecture](https://claude.ai/artifact/NmDyamtFa2o86oePsyG4iN). Pilot figures (956 cells, 18.1% outage cell-days, the PSCell change episode) come from the sample workbook analysed in the plan.

Standards and specifications

- [IETF RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)
- [OpenAPI Specification 3.1](https://spec.openapis.org/oas/v3.1.0)
- [Model Context Protocol: transports](https://modelcontextprotocol.io/specification/latest/basic/transports)
- [W3C: Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)
- [W3C WAI: What's new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

Database

- [PostgreSQL: table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)
- [PostgreSQL: row security policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [PostgreSQL: BRIN indexes](https://www.postgresql.org/docs/current/brin.html)
- [PostgreSQL: SELECT, including FOR UPDATE SKIP LOCKED](https://www.postgresql.org/docs/current/sql-select.html)
- [pgvector on GitHub, including iterative index scans](https://github.com/pgvector/pgvector)
- [ClickHouse: ReplacingMergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/replacingmergetree)

Android and iOS

- [Android: CellIdentityNr](https://developer.android.com/reference/android/telephony/CellIdentityNr)
- [Android: CellSignalStrengthNr](https://developer.android.com/reference/android/telephony/CellSignalStrengthNr)
- [Android: CellSignalStrengthLte](https://developer.android.com/reference/android/telephony/CellSignalStrengthLte)
- [Android: TelephonyDisplayInfo](https://developer.android.com/reference/android/telephony/TelephonyDisplayInfo)
- [Android: foreground service types](https://developer.android.com/guide/components/fg-service-types)
- [Google issue tracker: 5G NSA cells missing from cell info](https://issuetracker.google.com/issues/190423022)
- [Apple Developer Forums: no public API for cellular signal strength](https://developer.apple.com/forums/thread/711739)

Components

- [LibreSpeed on GitHub](https://github.com/librespeed/speedtest)
- [MapLibre](https://maplibre.org/)

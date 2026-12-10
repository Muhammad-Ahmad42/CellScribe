# Backend architecture

Step 1B · 19 Nov 2026 · part 1 of 2. How `apps/api` is built. Part 2, [07b-backend-additions.md](07b-backend-additions.md), holds the inferred tables, the changes to source tables, the definer functions and the capability registry.

- **Sources.** Keys as in `04-data-model.md`: DID, ARCH, PLAN, INV, MP. `0007 · B1` is a decision in ADR 0007; `0009 · C5` is one in ADR 0009, which amends ADR 0007. `0010 · R6` is rule 6 of ADR 0010, and `0010 · J3-Q5` its memos' answer to that question ID. "Main thread · 1B" marks an answer the main thread recorded in step 1B. P, N, S, D and DM numbers are rows of `02-conflicts-and-decisions.md`; U numbers are in `04-data-model.md`, section 9.4; `03 · 7` is section 7 of `03-system-design.md`.
- **Labels.** Everything here follows ADR 0007, ADR 0009 and the accepted decisions. A detail they imply is marked **inferred**, with its basis. What they leave open is in section 17; nothing is decided here.
- **Approved.** P30 to P34, P36 to P38 and P40 were approved by the user on 19 Nov 2026 and are written with the approved option, cited as "(P3x)" or "(P40)" [0007 · For the user; 0009 · For the user]. ADR 0010 and P121 to P128 were accepted on 20 Nov 2026 and applied in the Phase 2 approval pass; its values are defaults held in configuration.

## 1. Purpose and principles

This document fixes the structure, tenancy, jobs, events, audit, AI, approvals, migrations and tests of the API and its workers, for Phases 4 and 5 [MP · 10].

| Principle | Source |
| --- | --- |
| One modular monolith; every process runs the same image with a different start command | [ARCH · Key decisions 1; Components] |
| The API and the listeners only record work; workers do it | [ARCH · Components] |
| Isolation is enforced inside PostgreSQL, by forced row-level security and roles that cannot bypass it | [DID · Tenant isolation; 0007 · X1] |
| Code computes every number; the model only classifies, plans and writes | [ARCH · Key decisions 10] |
| The contract is written first; the code matches it and is tested against it | [S10; MP · 4] |
| The API enforces capabilities and release flags; the web tier holds no rule | [0007 · F3, F4, Consequences] |
| No Redis: the queue, locks and rate-limit counters live in PostgreSQL; caches live in process memory | [DID · Stores] |
| Few moving parts, for a team of two or three | [ARCH · Summary] |

## 2. Package layout and process kinds

```
apps/api/src/cellscribe/
  main.py            app factory
  core/              config, database, tenancy, security, authz, errors, logging,
                     audit, jobs, events, flags, rate limits
  modules/<module>/  router.py  service.py  repository.py  models.py  schemas.py  jobs.py
  workers/           job runner, scheduler
  integrations/      mail, storage, model gateway, ticketing, chat channels
  migrations/        alembic
  tests/
```

- The tree is the master prompt's [MP · 5]. `core/` gains `authz` [0007 · B10 rule 2], `jobs` and `events` [0007 · B1, B7, B10], and `flags`, since `core/` owns `core.feature_flag` and the API enforces flags [P24; 0007 · F4]. Rate limits sit in `core/` because every route uses them (inferred, [DID · Conventions]).
- Inside a module: router (HTTP only) → service (rules) → repository (database). The service is the only entry point other modules may call [MP · 5; backend-module skill].

| Process | Does | Connections | Release |
| --- | --- | --- | --- |
| API | REST under `/v1`, Server-Sent Events, inbound hooks; the MCP server from V1 [ARCH · Runtime services] | A `cs_app` pool; a separate `cs_support` pool [0007 · B4]; one direct connection for the broadcaster [0007 · B7] | MVP |
| Listeners | Mailbox connections, push events, SFTP drops, subscription renewals [ARCH · Runtime services] | `cs_app` pool | V1: in the MVP the hosted mailbox reaches the API as a signed webhook [03 · 2; main thread · 1B] |
| Scheduler | Queues timed work; one active copy, held by an advisory lock [ARCH · Runtime services] | A `cs_scheduler` connection for the platform functions [0009 · C2]; the `cs_app` pool for per-workspace transactions; one session that holds the lock | MVP |
| Data workers | `ingest`, `gate`, `load`, `rollup`, `baseline`, `analyse`, `retrain` and the platform kinds (section 7) | `cs_app` pool; a `cs_scheduler` connection for the platform kinds (inferred, [0009 · C2, C8]) | MVP |
| AI workers | `notes`, `note_decision`, `agent`, `agent_resume` | `cs_app` pool | MVP |
| Delivery workers | `send`, `report`, `notify`, the delivery decisions; `webhook` from V1 | `cs_app` pool | MVP |
| Migrate | Alembic, as `cs_owner` [DID · Schema definitions] | An owner login | MVP |
| Operator command | Creates an organisation and invites its first admin through `core.provision_organisation`; the install script does the same when self-hosted (P30). Sets the support mark [0009 · C11] | The `cs_operator` login, whose credentials sit outside the application's runtime environment [0009 · C17b] | MVP |

Each worker process claims only the kinds it is started with [DID · What the checks showed]. Worker groups follow the source's three kinds [ARCH · Runtime services].

## 3. Module dependency order

ADR 0007 asks this document to write the allowed order [0007 · B10 rule 1; Consequences]. It follows the Phase 5 build order, with the V1 modules placed before admin, because admin's service-health page reads the other modules (inferred, [MP · 10; INV · J21]).

```
core/ → intake → normalisation → analysis → ai → workflow → delivery → agent
      → field (V1) → commercial (V1) → admin
```

Rules, checked by an import-linter contract in CI, so a forbidden import fails the build; an earlier module never imports a later one [ARCH · Modules inside the codebase; 0007 · B10; 0009 · C9]:

1. `core/` imports no module; `integrations/` imports only `core/` (inferred).
2. A module's `service.py`, `repository.py` and `jobs.py` import only `core/`, `integrations/` and the `service.py` of modules to their left [0007 · B10 rule 1].
3. A module's `router.py` imports its own service and may import any module's service, to compose one answer [0007 · B10 rule 1].
4. No file imports another module's `repository.py`, `models.py` or `jobs.py` [ARCH · Modules inside the codebase, rule 1; MP · 5].
5. A module asks a module to its right for work only by writing a job of that module's kind, in the same transaction. Kinds are strings, so no import is needed [ARCH · Modules inside the codebase, rule 2].
6. Data flows back to the left only through published read-only views, jobs or outbox events, and registries in `core/` that later modules fill at start-up [0009 · C9]. The registries hold actions [0007 · B10 rule 2], approval decisions (section 7) and capability providers. An absent capability provider means the MVP default set; a registered provider that fails means deny [0009 · C9].

| Path | Router | Services it composes [0007 · B10; 04 · 4; U13] |
| --- | --- | --- |
| `GET /issues`, `GET /issues/{id}` | analysis | analysis (issues, causes, episodes; names through normalisation); ai (labels, note state); workflow (triage state, V1) |
| `POST /issues/{id}/labels`; `PATCH /issues/{id}` (V1) | analysis | ai; workflow |
| `GET /cells/{id}` | normalisation | normalisation (attributes, alarms); analysis (open issues); workflow (changes, V1) |
| `/sources` | intake | intake (sources); normalisation (column maps) |

**Published views.** A module may publish read-only views of its own schema [ARCH · Modules inside the codebase, rule 1]. Each is created `WITH (security_invoker = true)` [0007 · X2] and is a security-review item listed with its module in the build plan [0007 · Consequences]. An earlier module may query a later module's view at run time, but its migrations never reference it [0009 · C9]. The MVP needs one: ai's cause labels, read by analysis's weekly retrain; in V1 the baseline reads workflow's registered changes the same way (inferred, [0009 · C9]). Job status is a function, not a view (section 7).

## 4. Database roles and tenancy

| Role | Attributes | Used by | Rights |
| --- | --- | --- | --- |
| `cs_owner` | NOLOGIN; without BYPASSRLS where migrations allow it | Migrations, through a login that sets this role | Owns every schema and table, and the two partition functions [DID · Roles, schemas and the workspace setting; 0007 · X1; 0009 · C8] |
| `cs_definer` | NOLOGIN BYPASSRLS | Owns the other definer functions of [07b](07b-backend-additions.md), section 3 | What its functions need [0007 · X1] |
| `cs_app` | LOGIN NOBYPASSRLS | The API and the workers | Rights per table; `SELECT` only on `core.membership` [0009 · C1b]; only `SELECT, INSERT` on `audit.event`, and on `audit.org_event` (inferred); nothing on `core.job` or on any partition; EXECUTE on its listed functions, none on a platform or provisioning function [DID · Audit chain; Row-level security; 0007 · B1; 0009 · C2, C17b] |
| `cs_support` | LOGIN NOBYPASSRLS | The API's support pool only | `SELECT` on tenant tables, none on tables that hold secrets; EXECUTE on `audit.record` and `core.support_active` [0007 · B4] |
| `cs_scheduler` | LOGIN NOBYPASSRLS (inferred) | The scheduler, and workers for the platform kinds | EXECUTE on the platform functions [0009 · C2, C8]; no table grants (inferred) |
| `cs_operator` | LOGIN NOBYPASSRLS (inferred) | The operator command only (P30); the API pools never use it, and its credentials sit outside the application's runtime environment | EXECUTE on the provisioning functions only; no table grants [0009 · C17b] |

- Forced row-level security binds the table owner too, so only a function owned by `cs_definer` crosses workspaces [0007 · X1]. The partition functions belong to `cs_owner`, since only a table's owner may create or drop its partitions [0009 · C8].
- **Platform functions** run under `cs_scheduler` only: `core.workspace_ids_for_platform`, the two partition functions, `core.enqueue_platform_job` and `core.sweep_jobs` [0009 · C2, C8; 0010 · 07 §17 item 2]. **Provisioning functions** run under `cs_operator` only: `core.provision_organisation` and the support mark [0009 · C11, C17b].
- Every definer function sets `search_path`, has EXECUTE revoked from PUBLIC and granted only to the roles that need it [0007 · X1]. To hand a function to `cs_definer`, the migration login must be able to set that role, and `cs_definer` needs CREATE on the schema (a PostgreSQL rule; inferred).

**Settings and helpers** [0007 · X3; DID · Roles, schemas and the workspace setting]

- One setting per transaction, not per request: `app.workspace_id` and `app.user_id` are set once, at the start, and never changed within the transaction. They are transaction-local only, through `set_config(name, value, true)`, the form of `SET LOCAL` that takes bind parameters (a PostgreSQL rule) [0007 · X3; 0009 · C6].
- One function, `open_transaction(workspace_id, user_id)` in `core/tenancy`, is the only code that sets them; the request dependency and the job runner both call it (inferred, [0007 · X3, B1]). A test fails the build if `set_config('app.` appears anywhere else (inferred).
- `core.current_workspace()` and `core.current_user_id()` return NULL when unset and never raise, so an unset context matches no rows. The one setter writes only parsed UUIDs, so the cast cannot fail (inferred).

```sql
CREATE FUNCTION core.current_user_id() RETURNS uuid LANGUAGE sql STABLE PARALLEL SAFE
  AS $$ SELECT nullif(current_setting('app.user_id', true), '')::uuid $$;

-- Tenant table [DID · Row-level security], scoped TO cs_app [0009 · C1a]
ALTER TABLE analysis.issue ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis.issue FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON analysis.issue TO cs_app
  USING (workspace_id = core.current_workspace())
  WITH CHECK (workspace_id = core.current_workspace());

-- Support [0007 · B4]: SELECT only, with an active grant for the workspace in the setting
CREATE POLICY support_read ON analysis.issue FOR SELECT TO cs_support
  USING (workspace_id = core.current_workspace() AND core.support_active(workspace_id));

-- Memberships [0007 · B2; 0009 · C1b]: reads only; writes go through definer functions
CREATE POLICY membership_read ON core.membership FOR SELECT TO cs_app
  USING (workspace_id = core.current_workspace() OR user_id = core.current_user_id());

-- Tenant root and organisation-level tables [0007 · B3]
CREATE POLICY workspace_read ON core.workspace FOR SELECT TO cs_app
  USING (core.is_member(id) OR core.is_org_admin(organisation_id));
CREATE POLICY user_read ON core.app_user FOR SELECT TO cs_app
  USING (id = core.current_user_id() OR core.shares_org_with(id));
```

- An organisation row is visible to its admins (`core.is_org_admin(id)`) and to members of its workspaces (`core.is_member` on any of them); commercial rows to organisation admins only [0007 · B3].
- `commercial.plan` is a global catalogue: readable by all, written only by migrations [0007 · B3].
- Policies call STABLE definer helpers, because a policy that queries its own table recurses [0007 · B3].
- Every tenant policy is scoped `TO cs_app`: permissive policies combine with OR, so an unscoped one would let `cs_support` read a workspace without a grant. A CI check fails on any policy on a tenant table with no `TO` role [0009 · C1a].
- B2's user branch is for reads only; membership writes go only through definer functions [0009 · C1b]. Memberships are ended, never deleted, so names stay in approvals, the audit log and history [0009 · C5]; an ended one grants nothing (inferred).
- Writes with no user present go through narrow definer functions such as `core.provision_organisation`, which only `cs_operator` may run [0007 · B3; 0009 · C17b].
- Workers have no `app.user_id`, so every user branch matches nothing in a worker [0007 · B2].
- **Support staff** are users in the same realm with no memberships, marked as support in `core.app_user`. Only the operator path sets the mark, never the API; the database refuses a membership for a support user; the API checks the MFA claim on the token itself [0009 · C11]. Support works only through the API, on its own pool, never directly [0007 · B4]. A grant lasts 24 hours by default and 7 days at most, renewable by the admin (P32). Vendor support is off by default when self-hosted (the customer may create a support user and grant access); air-gapped installs get the diagnostic bundle only (P37).

**Partitions.** A partitioned table carries the policy on the parent, and `cs_app` is never granted a partition [DID · Row-level security]. Monthly: `kpi.cell_day` and `core.event_outbox` in the MVP; `kpi.cell_hour` and `field.sample` in V1. `audit.event` is split by year past 50 million rows [DID · Table catalogue; 0007 · B7; DM2]. Two owner-owned definer functions, which only `cs_scheduler` may run, create the next partitions and drop partitions past the longest retention [0009 · C8]:
- they take no table name or cutoff from the caller: they work from a fixed allow-list and compute the cutoff themselves;
- audit tables are excluded unless the source gives them a retention, any hold is honoured, a partition is dropped only when every workspace's retention has passed, and each drop is one event on the platform chain, `audit.platform_event` [0010 · R18; 07 §17 item 3];
- a shorter retention set by a workspace is enforced by batched `DELETE` under that workspace's setting, except for audit rows, which leave only as section 9 sets [0010 · R18].

**Tests that prove isolation** [DID · What the checks showed; ARCH · Release pipeline; 0007 · B2, B4]

| Test | Expects |
| --- | --- |
| Cross-workspace, for every table with `workspace_id` | With workspace B set, no row of A is visible and no write for A is accepted |
| Unset context | With no setting, every tenant table returns no rows and both helpers return NULL |
| A worker with no user | With only `app.workspace_id` set, no row is visible through any user branch |
| Support | No grant, an expired one or a revoked one shows nothing; a grant for A shows nothing of B; no write succeeds; secret tables stay closed; a support user cannot be given a membership [0009 · C11] |
| Definer functions | `core.enqueue_job` cannot enqueue for another workspace; `core.finish_job` refuses a wrong lock token [0007 · B1]; `core.accept_invitation` refuses an unverified email, another address, a used token and an expired one; `cs_app` cannot run a platform or provisioning function [0009 · C2, C4, C17b] |
| Catalogue | Each table with `workspace_id` has row-level security enabled and forced and the tenant policy; every policy on a tenant table names a role [0009 · C1a]; no partition grant; each definer function sets `search_path` and has no PUBLIC EXECUTE; each view is `security_invoker` (inferred, [0007 · X1, X2]) |

## 5. The request lifecycle

1. **Forwarding.** The browser calls its own origin; the web tier forwards each call with the access token as a bearer and passes `Idempotency-Key`, `If-Match`, `ETag`, `Retry-After` and problem bodies unchanged. The caller's address arrives in a trusted header, for rate limits [ADR 0005]. The field app, integration keys and the MCP server call the API directly, from V1 [ADR 0005, point 7].
2. **Token.** The API verifies every token: signature, issuer, audience and expiry [ADR 0005, point 5]. Keycloak gives identity and authentication only [0007 · B9].
3. **User.** `core.user_id_for_subject(issuer, subject, …)` maps the token to a user before any setting exists, and creates the user on first sign-in [0007 · B2, B9]. A caller with no user (the mail hook; from V1 integration keys and device tokens) finds its workspace through one narrow definer function per lookup, called only after its signature or secret is verified; keys and tokens are looked up by hash only. Unknown, revoked and expired look the same, calls are rate-limited ahead of the function, and it returns IDs and scopes only; the caller then sets the workspace [0009 · C3]. Lookups before a sign-in or a workspace follow the same rule: the invitation preview by token hash, 10 a minute per address of origin, and the enrolment code by its hash, 5 tries per person per 15 minutes and 10 per address [0010 · R8; 07 §17 item 7; FA-17]. Only the holder of a device token learns that it expired (`device-expired`) [0010 · FA-8].
4. **Membership.** For `/v1/workspaces/{ws}/…` a short transaction that sets only `app.user_id` reads the membership through the user branch. A non-member gets 404, never 403, so workspaces cannot be discovered [0007 · F1, B2]. The same holds for any resource the caller may not know exists, such as a guessed fact ID that fails its owner's read check [0010 · R6; O5-Q3]. Deactivation is the database's mark per user and organisation, not Keycloak's switch, which a retried job follows [0010 · R9; J3-Q5].
5. **Transaction.** The work runs in a transaction whose settings are set once, at its start: `app.user_id`, and `app.workspace_id` from that membership, never from unchecked input [0009 · C6; ADR 0005, point 5; DM10]. The membership read and the work are separate transactions, since each sets its settings once (inferred). The work commits on success and rolls back on error; outbox rows, job rows and audit events commit with the change, or nothing does [0007 · X3, B7; DID · Stores]. Organisation routes check `core.is_org_admin`. Their membership writes go through definer functions, so an organisation admin never reads a workspace's data without a membership [0009 · C1b, C4; N13]; their paths come with the contract (inferred, [0007 · F1, B3]). Any read across workspace row security goes through a definer function that checks the organisation role first and returns a fixed, minimal shape; a non-admin gets an error, not zero rows, and counts come from one aggregate call, never a fan-out [0010 · R7; I2-Q3; I1-Q5].
6. **Capability.** Each route declares its action. Role and organisation admin come from `core.membership` and `core.org_admin` on every request, with no cache beyond the request; the registry in `core.authz` turns them into capabilities [0007 · B9, B10 rule 2]. Inside the caller's own workspace a missing capability gives 403, with `required_roles` in the problem body: display text in the request's locale, returned only to members, while a non-member still gets 404 [0007 · F3; 0009 · C13; 0010 · R6; 06 Q22]. Actions that need MFA read `acr` and `amr` [0007 · B9], and an `auth_time` no older than 10 minutes for role changes, removing an organisation admin, company sign-in settings, mailbox credentials, turning reviewer-first off, shortening retention, audit archive or deletion and deleting a workspace, and 5 minutes for a support grant [0010 · Values; 07 §17 item 5; J21-Q6].
   **Scope.** A per-person limit on a capability ("assigned only": a care agent's complaints, a field engineer's visits, sessions and cells) is a query scope in the module's repository, below row-level security; outside it the item answers 404 (inferred, rule 6) [0010 · R10; E7-Q4; 02b §4].
7. **Flag.** Each route declares its release; one whose release is off for the workspace, or for the organisation on an organisation route, gives 404 [0007 · F4; 0009 · C12].
8. **Errors.** One format, RFC 9457 problem details with `type`, `title`, `status`, `detail`, `instance`, `trace_id`, and `errors[]` for bad input [DID · Conventions]. Problem types are listed once in `core/errors` (inferred).

| Convention | Rule | Source |
| --- | --- | --- |
| Pagination | `?limit=50&cursor=…` returns `data` and `next_cursor`, at most 200 per page; notifications page at 20. The cursor is an opaque keyset position; the source's example decodes to `{"rank":1}` | [DID · Conventions; Examples; 0010 · Values] |
| Rule text | Text that encodes a rule comes from the owning module, in the request's locale, always beside a code | [0010 · R4; E7-Q2] |
| Idempotency | `Idempotency-Key` on every POST that creates or sends; a replay within 24 hours returns the first response. The key is written to `core.idempotency` inside the request's transaction, so a concurrent repeat waits, then reads the stored answer (inferred). A key reused with another body gets 422, problem type `/problems/idempotency-key-reused` [main thread · 1B] | [DID · Conventions; 04b] |
| ETags | `version integer` on every resource changed with `If-Match`, sent as the strong ETag `"<version>"`. `UPDATE … SET version = version + 1 WHERE id = $1 AND version = $2`; no row updated gives 412, no `If-Match` gives 428; an aggregate's version sits on its root. A decision carries the version or hash it saw, and a mismatch gives 412 too; links use stable IDs | [0007 · B8; 0010 · R11] |
| Rate limits | Per key and per user, answered `429` with `Retry-After`. Counters sit in `core.rate_limit`, written outside the request's transaction so a failed request still counts (inferred). Values per tier wait for the pilot | [DID · Conventions; Stores; 02 · 8] |
| Long work | `202 Accepted` with a job link; progress arrives over Server-Sent Events. List exports stream up to 10,000 rows and answer 422 past it, with formula cells guarded; a report renders at once up to 50,000 rows or 200 PDF pages within 20 s, else 422 `export-too-large` | [DID · Conventions; 0010 · R15; F6-Q3; O9-Q1] |
| Composed reads | A screen showing several modules' data gets one read, composed by its router, each part with `status` and `checked_at`; 200 when any part loads; 2 s per part | [0010 · R3; J21-Q5] |
| Time | RFC 3339 in UTC; days as `YYYY-MM-DD` in the workspace's time zone | [DID · Conventions] |
| Support reads | Audited per request in the API, since the database cannot trigger on SELECT | [0007 · B4] |

## 6. `GET /v1/me`

Served by admin [0007 · B10]. ADR 0009 updates ADR 0007's shape; the contract fixes it at step 2.5 [0009 · The shape of GET /v1/me].

| Part | Fields | Read from |
| --- | --- | --- |
| `user` | `id`, `display_name`, `email`, `locale` | The user's own row [0007 · B3] |
| `organisations[]` | `id`, `name`, `is_admin`, `capabilities[]` (organisation-level actions), `flags` | Organisations the policy shows; `core.org_admin`; flags from the same flag table, whose rows each have exactly one scope, an organisation or a workspace [0007 · B3, F3; 0009 · C12] |
| `workspaces[]` | `id`, `organisation_id`, `name`, `time_zone`, `role` (display text), `capabilities[]`, `flags`, `start_route` | Current memberships only, through the user branch [0009 · C4]; capabilities from the registry; flags from the release tier in code with `core.feature_flag` overrides [0007 · B2, F3, F4]; `start_route` from the registry, with Home as the fallback [0009 · C13] |

- The request carries `app.user_id` and no workspace setting [0007 · B2]. The `/v1/me` definer functions return flags and capabilities for the caller's own memberships only [0009 · C6].
- An organisation admin without a membership sees that workspace on I1 and I2 only, never in `workspaces[]` [0009 · C4]. Licence gating stays a capability, not a flag [0009 · C12].
- The role is display text; the interface decides with capabilities and never compares roles [0009 · C13]. The last workspace (a cookie) and the session's expiry (the web tier) are not in it [0007 · The shape of GET /v1/me; ADR 0005].
- The web refetches it on a `membership.changed` event and on any 403 [0007 · F3].
- **Across workspaces.** The Workspaces page (I1) takes its rows and member counts from one aggregate call of the organisation memberships function's counts variant, 50 to a page, never a fan-out [0010 · R7; I1-Q5; I2-Q3]. Load state is read only for the caller's memberships, each in a short transaction under its own setting [0009 · C6; DM11].
- **Support.** `/v1/me` gains `support_grants[]`, so a support person opens a workspace they hold a grant for, though `workspaces[]` lists memberships only [0010 · J21-Q6; 0009 · C4].

## 7. Jobs and the scheduler

`core.job` keeps the source's shape [P21; DID · Job queue], with the changes in [07b](07b-backend-additions.md): a lock token, a progress step, and a dedupe key that carries the workspace [0007 · B1; DM9]. It has no row-level security, and `cs_app` has no grant on it [0007 · B1].

| Step | How | Source |
| --- | --- | --- |
| Enqueue | `core.enqueue_job(kind, payload, dedupe_key, run_after)` takes the workspace from `core.current_workspace()`, so a tenant transaction cannot enqueue for another workspace. It prefixes the dedupe key with the workspace (inferred) and drops a duplicate. Keys inside it start with the kind and scope; a load's key carries an hour bucket | [0007 · B1; DM9; DID · What the checks showed; 0010 · M10-Q5] |
| Platform work | `core.enqueue_platform_job(…)` writes a job with no workspace; `cs_scheduler` runs it, as a platform function | [0007 · B1; 0009 · C2; 0010 · 07 §17 item 2] |
| Claim | `core.claim_job(kinds, worker)` runs the source's `FOR UPDATE SKIP LOCKED` query in its own short transaction and returns a new lock token | [0007 · B1; DID · Job queue] |
| Work | One or more transactions, each opened by the tenancy function with the job's workspace; no transaction stays open across a model call | [0007 · B1, B6] |
| Heartbeat | A long job calls `core.heartbeat_job` every 30 s; a job with no heartbeat for 90 s is dead, and the sweep releases it for another claim. ADR 0010's values replace ADR 0007 B1's 15-minute lock, since the user accepted ADR 0010 later | [0007 · B1; 0010 · Values; 07 §17 item 5] |
| Finish | `core.finish_job(…)` checks `locked_by` and the token, then marks the job done, schedules a retry with backoff of 1, 5 and 30 minutes with jitter (later retries at 30, inferred), or sets `failed_at` after 3 attempts for sends and 5 for internal jobs | [0007 · B1; DID · Job queue; ARCH · When things go wrong; 0010 · Values] |
| Dead-letter | `failed_at` is the dead-letter state; jobs waiting over 10 minutes or over 2 % failing in an hour raise an alert; F4 lists every workspace job, platform jobs only to support, and offers a retry from `failed` only, which resets the attempts and is counted and audited | [DID · Job queue; ARCH · Operations; INV · F4; 0010 · F4-Q2, F4-Q4] |
| Status | Tenants read status only through `core.job_status`, a definer function that filters by the current workspace, returns status columns only and pins `search_path`. F4's job list is served by `core/` through it, with `run_at`; a resolver per job type adds the file and the target, a kind and an ID that the web maps to a route [0010 · R16; F4-Q1, F4-Q3]. A `security_invoker` view would need a grant on `core.job` that `cs_app` does not have | [0007 · B1, X2; 0009 · C1c; main thread · 1B] |

- Payloads hold IDs and parameters only, never tenant content [0007 · B1]. Jobs are pruned after 30 days [04 · 8].
- **Timers** are delayed, deduped jobs or one owning sweep, never held in process memory [0010 · R16]: M7's 24-hour deadline is a delayed `clarification_expiry` job; `notify` enqueues M8's send 5 minutes on, deduped, so items within 5 minutes go as one digest; reminders and expiry by type (P110) live in `approval_expiry`'s sweep [0010 · M7-Q5; M8-Q5]. A file is late 30 minutes past its source's usual arrival; a schedule waits for the sources it names, 90 minutes by default (0 to 360) [0010 · E4-Q3].
- **Scheduler.** One process holds `pg_try_advisory_lock` on a session connection; a second copy waits [ARCH · Runtime services]. It only enqueues: each tick writes the platform jobs that are due, with one dedupe key per period, so a repeated tick writes nothing (inferred, [DID · Job queue]). For per-workspace work it lists active workspaces with `core.workspace_ids_for_platform()`, which only `cs_scheduler` may run; each per-workspace job then runs in its own transaction, under its own setting [0009 · C2].
- **Decision registry.** Each module that owns an approval subject registers `subject_type → decision job kind` in `core/jobs`; workflow enqueues by kind and imports neither agent nor delivery [0007 · B5]. The approval registry lives in `core/` [0009 · C9].

| Module | Kinds (the source's five keep their names; the others are proposed [DID · Job queue]) | Release |
| --- | --- | --- |
| core | `partition_upkeep` (the two functions of section 4 [0009 · C8]), `purge`, `job_sweep`, `prune` (jobs after 30 days, idempotency after 24 hours, rate counters, notifications after 30 days) [ARCH · Operations; DID · Retention; 0010 · O3-Q6]; `audit_verify` (section 9) and `identity_sync`, the retried Keycloak switch [0010 · J14-Q4; J3-Q5] (names proposed) | MVP |
| intake | `ingest` (a file or attachment: hash, type, size, the scan before any parse, the load row; section 12); `gate` (the code gate on a received email); `expected_report_check` (30 minutes late); `source_test`, one per source at a time, else 409 [ARCH · Operations; 0010 · J7-Q6] | MVP |
| normalisation | `load` (parse with the column map, stage, check, write facts in one transaction, score data health); `rollup`; `baseline`; `map_recompute`, which recomputes one KPI's rollups and baselines over the baseline window after a map change [DID · Time, loads and corrections; Rollups and baselines; 0010 · J8-Q7] | MVP |
| analysis | `analyse`, one run per day, a request covering at most 31 days; `retrain`, weekly per workspace [ARCH · Other flows; 0010 · E2-Q1] | MVP |
| ai | `notes`; `note_decision` | MVP |
| workflow | `approval_request`, which ai enqueues in the same transaction as the step that needs it [0009 · C9]; `approval_expiry`, a platform sweep [0007 · B5] | MVP |
| delivery | `send`, `report`, `notify`, `schedule_due`, `alert_check`, `report_decision`, `recipient_change_decision`, `image_encode` (section 12); `webhook` in V1 [0007 · B7; 0010 · J20-Q5] | MVP |
| agent | `agent` (runs the graph to its next pause or end); `agent_resume`, the decision job for replies, tickets and change drafts [0007 · B5], which also resumes a run waiting on jobs and is idempotent [0009 · C10]; `clarification_expiry` [0010 · M7-Q5] | MVP |
| commercial | `metering`, nightly [ARCH · Other flows] | V1 |

The daily flow hands over by job: `ingest` → `load` → `analyse` → `notes` → the draft → `send` [ARCH · Data flows; 04 · 2].

## 8. Events

- **Outbox.** `core.event_outbox` is written in the same transaction as the change: tenant-scoped with row-level security, `workspace_id` NOT NULL in the MVP, partitioned by month and pruned by dropping partitions. Each row stores `pg_current_xact_id()` [0007 · B7].
- **Content.** An event carries a type, a resource reference and a version, never content; clients refetch through the API, so its read checks stay the only gate [0007 · B7].
- **Types.** Job progress, new issues, approvals and report status [DID · Endpoints], named like the webhook events (`issue.created`, `report.ready`, `report.sent`, `approval.requested`, `approval.decided`, `load.failed`, `verification.completed`; in V1 an issue triage event, inferred for D2; `reply.updated` and `reply.sent`, inferred for F5 and F6; and `report.failed`, inferred for G1) [DID · Webhooks], plus `job.progress` and `membership.changed` (inferred, [0007 · F3]; I2 and J3 send it too). Step 1C adds, all inferred: `settings.changed` for J6, J10 and J20, which refreshes the settings stores and, for a changed name or zone, `/v1/me`; `recipient_list.changed` when an approved change is applied (J11); and `schedule.changed` for J12; `notification.created` and `notification.read`, for the bell's count and O3's list in every open tab (C1, O3), settled with `cause.labelled`, so another person's cause label shows without a reload [0010 · O3-Q5; O8-Q4]. The two notification events go on a per-user channel: the outbox row carries the user, and the stream passes it only to that person (inferred, [0010 · O3-Q5]).
- **Notify.** `NOTIFY` carries only `(workspace_id, outbox id)`, since notification channels have no row-level security [0007 · B7].
- **Broadcaster.** One per API process, on a dedicated direct connection. It reads rows per workspace under `SET LOCAL`, through the tenancy function, passes only rows below the snapshot's xmin horizon so a late commit is never skipped, and polls every few seconds as a fallback [0007 · B7; X3]. Ordering by transaction, then row, keeps the cursor exact (inferred):

```sql
SELECT xact_id, id, type, resource_type, resource_id, version FROM core.event_outbox
 WHERE (xact_id, id) > ($1, $2) AND xact_id < pg_snapshot_xmin(pg_current_snapshot())
 ORDER BY xact_id, id;
```

- **Stream.** `GET /v1/workspaces/{ws}/events` belongs to `core/` [0007 · B10; DID · Endpoints]. A `Last-Event-ID` inside the replay window replays from the outbox; an older one gets a `reset` event and the client refetches [0007 · B7]. The window is 5 minutes [0010 · Values; 07 §17 item 5].
- **Forwarder.** The web tier streams without buffering, with a heartbeat, on the Node runtime [0007 · B7].
- **Webhooks (V1).** Deliveries are jobs that read the outbox [0007 · B7]. Each is signed `CellScribe-Signature: t=…, v1=…` (HMAC-SHA256 of `t.body`), refused by receivers after 5 minutes, delivered at least once and retried for 24 hours; attempts are kept 30 days [DID · Webhooks].

## 9. Audit

- **Chain.** `audit.event` holds one chain per workspace. The `audit.chain()` trigger takes an advisory lock per workspace and sets `seq`, `prev_hash` and `hash`; `cs_app` may select and insert, never update or delete [DID · Audit chain].
- **Organisation chain.** `audit.org_event` holds one chain per organisation, so `audit.event.workspace_id` stays NOT NULL and each workspace chain can be verified alone. An event goes on the chain of the scope whose data changed. A cross-scope action, such as an organisation admin assigning a workspace admin, or a support grant, goes on the workspace chain, with a reference from the organisation chain. Provisioning is the organisation chain's first event [0009 · C7]. A support grant's two entries, on the workspace chain and the organisation chain, are written by the granting definer function, whoever grants it [0010 · J21-Q6; 07 §17 item 3].
- **Platform chain.** `audit.platform_event` holds what belongs to no workspace or organisation: each partition drop is one event on it [0010 · R18; 07 §17 item 3]. Who reads it is set with its migration (inferred).
- **`audit.record(action, target, detail)`.** A definer function that writes an event for a caller with no INSERT right, such as `cs_support` [0007 · B4]. The workspace comes from the setting; for support, the actor is the support person's user ID and the detail names the grant (inferred).
- **What is audited.** Every state change, tool call, model call, approval and admin action [ARCH · Security, Audit trail]; every change in Email agent settings [INV · J10]; each support read [0007 · B4]. The actor is a user ID, `agent:<run ID>` or `system` [DID · Audit chain]. A service writes its event in the transaction of the change (inferred).
- **Versions, not prompt text.** Events keep model, prompt and tool-schema versions and hashes for the full audit period; prompt and output text follow the 90-day rule [N18; ARCH · Agent design].
- **Checking.** `POST /audit/verify` answers 202 with a job that recomputes a chain and records its result as an audit event, so J14 shows the last check: one verify job per chain at a time, at most one per 10 minutes, plus a nightly check [DID · Endpoints; 0010 · J14-Q4]. After an archive, the check starts from the anchor kept in the chain summary [0010 · R18]. A daily digest hash goes to the workspace admin [ARCH · Security]; its email is a proposal [N19].
- **Retention.** 7 years by default, 3 to 10; never edited; older years archived as signed files [DID · Retention]. A workspace may shorten it within the source's 3 to 10 years; P124's 12 months is the system's absolute floor below that range, so it changes nothing today; audit rows leave only as an archived oldest segment with an anchor, never by `DELETE` [0010 · R18]. P124's floor sits below the DID's lower bound of 3 years; the difference is raised for the user as a possible deviation. Partition drops follow section 4 [0009 · C8].

## 10. AI and the email agent

- **Model gateway** (`integrations/` [MP · 5]). One interface over Gemini Flash-Lite in SaaS and, from V1, Gemma 4 or Qwen3 through Ollama or vLLM, with the same prompts and checks both ways [ARCH · Key decisions 9]. Production refuses an endpoint not flagged as excluding training on inputs [ARCH · Security]. Each call writes `ai.model_call` and an audit event [04b; ARCH · Security]. On error: retry, then the secondary model, then a template-only note; errors above 5 % or 95th-percentile latency above 20 s fail over; daily spend above budget holds non-urgent jobs and alerts the admin [ARCH · When things go wrong; Operations]. Held: AI notes for reports, bulk re-runs and summaries; never held: classification, extraction and reviewer drafts. At 120 % of the budget every AI call stops until the next day or a raised budget, and classification then waits (P126) [0010 · M10-Q6]. CI uses recorded responses only [ARCH · Environments].
- **Grounded notes** (ai). Code builds the facts packet from the analysis and normalisation services and stores it with its hash [ARCH · Key decisions 10; DID · Lineage]. A fixed template at temperature 0 [PLAN · Functionality map]; the number checker compares every figure with the facts, and after two failures the fixed fallback sentence and the facts table are used [ARCH · When things go wrong]. A note shows "Data used" and "Not checked", and "not enough data" when the files cannot support a claim [INV · E]. A note keeps the version of each library action it names, and a run keeps the data-health score it used [0010 · R12; J13-Q4; E4-Q2]. A facts packet follows its owner's retention; the 90-day rule covers prompt and response text only; a removed packet answers 200 with `removed_at`, then 410 [0010 · O5-Q4]. The daily reply goes out with unapproved notes marked "pending review"; J10 can switch to reviewer-first [N1]. Notes are written for critical and major issues only (P62), and a note with a figure held back cannot be approved until it is edited or rewritten (P61).
- **The graph** (agent). A fixed state machine in LangGraph with checkpoints in PostgreSQL [ARCH · Key decisions 8]. Received and gating are intake's states, on the message: the run starts at classifying, and a message blocked at the gate has no run. The run goes classifying → extracting → planning → running_tools → drafting → checking → releasing → waiting or sending → done or closed; classifying can end in a clarifying question [ARCH · Agent design, States; 0009 · C10]. The classifier returns a ranked list, and code, not the model, sets `two_types` when the runner-up is within 15 points and at least 30 [0010 · R27; M7-Q4]. The answer to M7 starts a new run with `parent_run_id`, which takes the first email's fields [0010 · M7-Q5]. This deviates from the source: D1.
- **Waiting.** One waiting state, with a `waiting_on` reason: `approval`, or `jobs`, as when a KPI-report run waits for `ingest`, `load`, `analyse` and `notes`. The resume job is idempotent. A failed or timed-out child job moves the run to failed or needs-attention; it never leaves it waiting. The timeline still shows received and gating, by composing the message and the run [0009 · C10]. A complaint waiting for the care agent's turn says so in `waiting_on`, a detail beside the fixed states, which are not extended for display [0010 · R13; F8-Q6].
- **Jobs.** An `agent` job takes the run to its next pause or end; a pause ends the job, and the decision job or the resume job takes the run on [0007 · B5; 0009 · C10]. Sending delivers once, keyed by the inbound message and the attempt: "Run again" (F3) makes a new attempt, unique on (message, attempt), only after a failure, needs-attention or nothing sent [ARCH · Agent design, States; 0010 · F3-Q2]. A run names its analysis run in a nullable `analysis_run_id` [0010 · F3-Q3].
- **Checkpoints** (provisional until the spike, backlog B17) [0007 · B6]. Migrations create the pinned library version's tables in schema `agent`, each with `workspace_id NOT NULL DEFAULT core.current_workspace()` and forced row-level security; the library's setup routine is never called. A thin subclass of its saver changes only how a cursor is obtained: a short transaction through the tenancy function, with `search_path = agent`. A contract test compares the library's DDL with the migration on every upgrade. Checkpoints are deleted 14 days after a run ends, and with the tenant [0010 · Values]. Pickle is forbidden.
- **Drafts.** A reply lives in `agent.draft`, a typed, versioned row, so it can be shown, edited and audited; the approval records the content hash it approved [0007 · B5].

| Email type | Tools allowed [ARCH · Tool catalogue] | In the MVP [N2] | Release rule [PLAN · What it handles; S4] |
| --- | --- | --- | --- |
| KPI report | `ingest_attachment`, `data_health`, `rank_worst_cells`, `upsert_ticket` | All but `upsert_ticket` (V1) | Sent to the approved internal list |
| Analysis request | `data_health`, `rank_worst_cells`, `explain_cell`, `kpi_trend`, `neighbour_check`, `what_changed`, `draft_parameter_change` | The first four | Sent to the internal sender |
| Complaint | `explain_cell`, `kpi_trend`, `neighbour_check`, `cells_near`, `outage_status`, `upsert_ticket` | `explain_cell`, `kpi_trend`, `cells_near`; `outage_status` from the KPI files [DM1; P27] | Drafted; the approver named in J10 decides [N3] |
| Alarm or outage notice | `explain_cell`, `neighbour_check`, `what_changed`, `outage_status`, `upsert_ticket` | None: handed to a person | Ticket updated; P1 waits (V1) |
| Change completed | `register_change` | None: handed to a person | Internal only (V1) |
| Management or regulator | `rank_worst_cells`, `compliance_pack` | None: handed to a person | The manager approves (V1) |
| Anything else | None | None | Quarantine; the admin decides |

- The MVP column keeps only tools whose data exists in the MVP: neighbours, configuration changes, alarms and tickets arrive in V1 (inferred, [04b; DM2]). Every type may use `send_reply`; the policy decides [ARCH · Tool catalogue]. The MVP works at the observe and advise levels and sends nothing outside the company; external sends and O6 come in V1 [PLAN · Autonomy, step by step; N2].
- **Budgets per job**, set per workspace in `agent.setting`: 12 tool calls, 30,000 input and 4,000 output tokens, 10 minutes, one reply per inbound email, three retries before a person is alerted; counts sit on the run [ARCH · Agent design; DID · Mail and the agent].
- **Prompt hygiene.** Prompts and tool schemas are versioned in the repository and every audit record carries the versions. Email text reaches only the classifier and the extractor, as a quoted, delimited field; the planner sees typed fields. Tool inputs are IDs and enums checked by Pydantic; recipients are recipient-list IDs. An output filter strips links outside the workspace's allowlist. Phone numbers, IMSIs and names are masked before any model sees a complaint. Nothing crosses workspaces [ARCH · Agent design; PLAN · Guardrails].
- **Loop guard** at intake [0010 · M6-Q6]: no automatic reply to `Auto-Submitted` other than `no`, to bulk or list precedence, or to an empty return path; at most 5 automatic replies per thread and sender in 24 hours; the API makes its own Message-ID.
- **Inside or outside.** An address is inside the company only when its domain is on J10's list; an empty list means outside, and internal lists hold inside addresses only [0010 · R26; M6-Q8].
- **Cause labels** (O8). Labels are added, never edited; the latest per person counts. "Not sure yet" is its own value and stays out of retraining, as does an item people disagree on (P122); a note of at most 500 characters never enters training. Only note rejections feed the cause model; reply reasons go to the weekly agent review, and report and list-change reasons are stored only [0010 · O8-Q4; O7-Q4].

## 11. Approvals in full

| Subject type | Points at [0007 · B5; N12] | Who may decide (the named person's role must allow it [N3]) | Release |
| --- | --- | --- | --- |
| `note` | `ai.note` | Reviewer, manager [P3] | MVP |
| `reply` | `agent.agent_run` and its draft | Reviewer, manager, when held [ARCH · Data flows; N1] | MVP |
| `complaint_reply` | `agent.agent_run` and its draft | The approver named in J10, who may hold the Care agent, Reviewer or Manager role; Managers when nobody is named (P40) [N3; DM7] | MVP |
| `external_reply` | `agent.agent_run` and its draft | Manager [ARCH · Security, Roles] | V1 |
| `report`; `compliance_pack` | `delivery.report` | Reviewer or manager; the manager for a pack [ARCH · Security, Roles]. With J10's reviewer-first switch on, every report sent to a list waits; the agent's daily reply keeps S4 (P123) | MVP; V1 |
| `ticket`; `change_draft` | `agent.agent_run` and its draft | Reviewer [ARCH · Security, Roles] | V1; V2 |
| `recipient_list_change` | `delivery.recipient_list_change` | Another workspace admin [INV · J11] | MVP |

1. **Request.** The owner writes the subject version and the approval, with the content hash, in one transaction [0007 · B5]. Delivery and agent call `workflow.service`; ai, left of workflow, enqueues an `approval_request` job in the same transaction as the step that needs it [0009 · C9].
2. **Approvers.** Named per item type in J10 (`workflow.approver_assignment`) [N3]. Each gets M8; an escalation is an M8 reminder [INV · M8; N19]; reminders and expiry by type are P110's. An approver is a person or a named approver group, a team owned by workflow and managed in J10; "Waiting for" shows the group and "By" the person who decided [0010 · E7-Q3]. The named approvers of a type form a pool, each getting M8; with nobody named, M8 goes to the fallback approvers [0010 · J10-Q5]. Complaints go in turn to the care agents on workflow's complaint rota, which J10 edits; with nobody named, the draft goes straight to approval (P67) [0010 · J10-Q4].
3. **Queue.** `GET /approvals` lists what waits for the signed-in person, each item with `allowed_actions`, as one composed read that M8 shares, display names only [INV · E7; 0007 · F3; 0010 · E7-Q2]. Care agents gain `approvals.read` and `replies.read`, scoped to their assigned complaints by the module's query [0010 · E7-Q4; R10].
4. **Decision.** `POST /approvals/{id}/decision` checks the subject type's capability, then runs `UPDATE … WHERE id = $1 AND status = 'pending'`. A partial unique index keeps one pending approval per subject. In the same transaction it enqueues the registered decision job with the approval ID as dedupe key, writes `approval.decided` to the outbox and writes an audit event [0007 · B5, B7; ARCH · Security]. A decision on an approval that is no longer pending gets 409, problem type `/problems/approval-already-decided` [main thread · 1B]. The decision carries the hash the card showed, and a mismatch with the waiting version gets 412, shown as "changed" [0010 · R11; E7-Q5].
5. **Edits.** An edit writes a new draft version; the decision job refuses a hash that does not match the version approved [0007 · B5].
6. **Rejection.** It enqueues the decision job too, so the run ends or revises instead of hanging; the reason is stored as a `reason_code` checked against the subject's catalogue, beside the `comment`, and feeds learning as section 10 sets [0007 · B5; INV · O7; 0010 · O7-Q3, O7-Q4]. A rejected complaint reply returns to the care agent with its reason (P67; deviation D3).
7. **Expiry.** A platform sweep expires pending approvals [0007 · B5; backlog B18] and enqueues the same decision job (inferred). A recipient list has one waiting change at a time, else 409; a new list is written at once, empty and waiting, and nothing sends to it until approved [0010 · J11-Q4].
8. **Authors.** An author may approve their own item, except a recipient-list change, and every approval records who edited and who approved (P33) [INV · J11; ARCH · Security, Roles].

## 12. Storage, mail and integrations

- **Storage interface** (`integrations/storage`). One interface over R2 in SaaS and the client's S3, local disk or SeaweedFS on-prem [ARCH · Key decisions 5]. Keys start with the workspace ID, added by the key builder so no caller writes one by hand (inferred); signed links expire after 10 minutes; rows hold keys, never objects [DID · Stores]. Raw files and emails follow a lifecycle rule, 90 days by default [DID · Retention]. Uploads (E3) take at most 50 MB a file and 10 files at a time, and the edge proxy's limit matches (P63).
- **Scanning and images** [0010 · R17; E3-Q2; J20-Q5]. Every file entering the system, uploads included, is scanned before any parse by the same ClamAV as mail, which joins Docker Compose under a profile (about 1.5 GB); a scanner that is down fails closed, the file waiting as `waiting_for_scan`, and an infected file is deleted and audited. An uploaded image is decoded with a pixel limit in a worker, re-encoded to PNG with all metadata stripped, and kept as a master at most 512 px high plus the mail derivative; only the re-encoded file is served or embedded. Logos stay as P84 sets them: PNG or JPEG, at most 2 MB, at least 80 px high, never SVG, with the consultation's limit of 2,000 × 2,000 px.
- **Mail intake, MVP: the hosted mailbox.** Email routing hands each message to an edge worker, which stores the raw message and calls `POST /v1/hooks/mail-routing` with an HMAC signature [ARCH · Integrations]. Its code lives in `apps/mail-edge`, added by P36; it holds no business logic: it verifies, signs and forwards to the inbound hook, so there is still one data path [0009 · C17a]. The hook checks the signature, then finds the mailbox by its address through `intake.resolve_mailbox`, whose answer fixes the workspace [0009 · C3]. The edge accepts every address on the hosted domain and the API resolves it, so a new workspace's mailbox receives mail at once; addresses carry a random part [0010 · 07 §17 item 8]. A mailbox's display name has at most 64 characters, with no control characters, quotes, angle brackets or address-like text [0010 · M6-Q7]. It drops a repeat by `(mailbox_id, internet_message_id)` and writes a `gate` job [ARCH · Security, Email threats; DID · Mail and the agent].
- **The gate**, in code, before any model: sender allowlist, SPF, DKIM and DMARC, type and size allowlist, the ClamAV scan, parsing without macros, limits on zip depth, file count and ratio. Anything else goes to quarantine and the workspace admin gets M9. Auto-Submitted headers are honoured; per-sender and per-workspace limits send overflow to quarantine [ARCH · Security, Email threats; INV · M9]. An email with an infected attachment is never released, and a held email's text shows masked, only to those who may release it (P66). A hold is its own record, `intake.hold`, at stage `gate` or `sorting`, with a reason code and who released or deleted it; a released file that failed its type, size or archive check is never parsed [0010 · F7-Q5].
- **Outbound mail.** The `send` job delivers M1, M4 to M10 and the replies through one sender interface in `integrations/mail` [MP · 5]. Keycloak sends M2 and M3, with an email theme in Keycloak's template language generated from the React Email source and a CI check for drift; translations live in Keycloak message bundles, and self-hosted installs document a second SMTP configuration. Confirmed in Phase 4 [0009 · C15]. The provider for the hosted address is still the user's choice, needed before Phase 5, step 6 [backlog B15]; development sends to Mailpit [MP · 4]. A failed send retries with backoff; after the third, the reviewer is told and the draft stays in the app [ARCH · When things go wrong]; M1's inviter is told and J3 shows "Couldn't send"; M4's report is `failed` at stage `send`; the others record the state [0010 · E-A4]. The API assembles each email from the parts `packages/emails` exports, with an auto-escaping, sandboxed template engine; model output reaches mail only as typed blocks with a link allow-list [MP · 4; 0010 · R24; E-A1]. Their literal values come from `packages/tokens` (P31) [0007 · F6]. Every email is one message and one `delivery.outbound` row per address, with its template and typed links; a member who opted out of report emails is dropped from a list's send (P125); a hard bounce goes on the workspace's suppression list [0010 · R25; E-A2, E-A4]. An organisation's email (the first admin's M1, M10's licence alert) has a null workspace and its `organisation_id`, written through a platform function and visible to organisation admins [0010 · E-A5]. The workspace logo travels inline, an 80 px PNG of at most 20 KB made at upload [0010 · E-A3]. M1's `send` job asks for a fresh invitation token, so job payloads keep IDs only [0010 · M1-Q2].
- **`integrations/`** holds mail, storage and the model gateway, and from V1 ticketing and chat [MP · 5]. Every connector fetches, validates, stores the raw input, emits a job and reports its health [ARCH · Integrations]. Credentials use envelope encryption with a per-workspace data key and are decrypted only in the worker that needs them [ARCH · Security, Secrets].

## 13. Migrations

- Alembic in `migrations/`, run as `cs_owner`, written expand-then-contract so old and new code run side by side [MP · 4; DID · Schema definitions; ARCH · Operations]. Each migration applies and rolls back [backend-module skill].
- A table's migration enables and forces row-level security, creates its policies and grants its rights (inferred, [04 · 6]). Removing a workspace is a purge job, never a cascade [DID · Rules the model enforces].

| Group [04 · 6] | Adds |
| --- | --- |
| MVP-0 · Roles and grants | The six roles of section 4 [0007 · X1; 0009 · Amendments]; twelve schemas, with `agent` [P22]; schema `USAGE` grants; EXECUTE on new functions revoked from PUBLIC by default [0007 · X1]; both setting helpers [0007 · X3]; the `vector` extension |
| MVP-1 · Tenancy | `core.app_user` keyed by issuer and subject [0007 · B9]; `core.support_grant` [0007 · B4]; `core.invitation`; the policy helpers, `core.user_id_for_subject`, `core.provision_organisation`; the root and organisation policies [0007 · B2, B3]; ended memberships, the support mark and its rule, and the membership functions [0009 · C1b, C4, C5, C11] |
| MVP-2 · Platform | `core.job` with the lock token and its functions [0007 · B1]; `core.idempotency`, `core.feature_flag` with its scope [0009 · C12], `core.rate_limit`; `core.event_outbox` with its first partitions [0007 · B7]; `audit.event`, its trigger and `audit.record` [0007 · B4]; `audit.org_event` [0009 · C7]; the platform and partition functions [0009 · C2, C8] |
| MVP-3 · Network and KPI catalogue | `net.site` in its minimal form [P27]; `kpi.definition` with `version` and the `availability` kind [0007 · B8; U9] |
| MVP-5 · Daily facts | `kpi.cell_day`, `kpi.group_day`, `kpi.baseline`; no hourly facts [DM2] |
| MVP-6 · Analysis | `analysis.episode_group` [DM4]; `analysis.fault_signature` |
| MVP-7 · Approvals | `workflow.approval` with status, hash and the wider subject types [0007 · B5]; `workflow.approver_assignment` [N3]; no case tables [P8] |
| MVP-8 · Mail | The mail tables without `case_id` [P8]; `intake.sender_allowlist`, `intake.file_rule` |
| MVP-9 · Reports | `delivery.recipient_list` with its members and pending changes; `delivery.schedule`, `delivery.alert_rule`, `delivery.branding` |
| MVP-10 · Notes | `ai.action` |
| MVP-11 · Agent | `agent.agent_run` with the states of section 10, `agent.tool_call` [P22; 0009 · C10]; `agent.draft` [0007 · B5]; `agent.setting`, `agent.release_rule`; the checkpoint tables after the spike [0007 · B6] |
| MVP-12 · Outbound | `delivery.notification`, `delivery.notification_preference` |

- **Partition upkeep.** A monthly job makes the next partitions ahead of time and drops those past retention [ARCH · Operations, Partition maintenance], through the two functions of section 4 [0009 · C8].
- CI runs a dry run on a copy of the schema on every pull request [ARCH · Release pipeline].

## 14. Testing

| Level | What | Source |
| --- | --- | --- |
| Unit | Service rules, the number checker, the release policy, the aggregation rules | [backend-module skill; DID · Aggregation rules] |
| Repository | Against PostgreSQL 18 with pgvector, started by Testcontainers under pytest | [MP · 4; ARCH · Runtime services] |
| Isolation | The tests of section 4, generated from the catalogue for every table; a failure is a security alert | [DID · Tenant isolation; ARCH · Operations] |
| Jobs and events | One claim between two workers; a duplicate dropped; a stale token refused; a heartbeat keeps the lock; dead-letter after the kind's attempts (3 for sends, 5 for internal jobs [0010 · Values]); a late commit still delivered; an old `Last-Event-ID` gets `reset`; a failed child job moves its run to failed or needs-attention | [DID · What the checks showed; 0007 · B1, B7; 0009 · C10] |
| Approvals | Two concurrent decisions, one wins and the other gets 409; a hash mismatch is refused; a rejection enqueues a job | [0007 · B5; main thread · 1B] |
| Contract | Schemathesis against `packages/contracts`, for every module | [MP · 4, 10; S10] |
| Golden set | At least 90 % agreement on the top 20 cells and zero unverified numbers, on recorded model responses | [ARCH · Release pipeline; Quality targets] |
| Migrations | Apply and roll back; a dry run on a copy of the schema; the checkpoint DDL compared on each library upgrade | [ARCH · Release pipeline; 0007 · B6] |
| Load | 30 days of hourly data at 5,000 cells before the fact layout is final, with hourly data in V1 | [backlog B16; U14] |

## 15. Observability, configuration and secrets

- OpenTelemetry for traces and metrics; JSON logs tagged with job and workspace IDs and scrubbed of client content; Prometheus; Sentry with client data scrubbed. Every problem body carries its `trace_id` [ARCH · Operations; Integrations; DID · Conventions].
- **Browser errors** pass through a same-origin tunnel route in the web tier that only forwards: a server-side DSN, a size cap, a rate limit and scrubbing, with no form values, no workspace data and no session replay. Errors stay local when self-hosted or air-gapped; Sentry's hosted service for the SaaS offering receives scrubbed reports (P38) [0009 · C16].
- Alerts with a first action reach admins as M10 and on Service health (J21): the report 30 minutes late, a subscription near expiry, jobs waiting, data health below its threshold, model errors and spend [03 · 12; INV · M10, J21].
- Configuration is read from the environment once, in `core/config` (inferred, [MP · 5]); `.env` files are never committed [MP · 6.9]. Self-hosted installs use a settings template, and air-gapped mode blocks every outbound connection [ARCH · The self-hosted bundle].
- Secrets never reach logs [ARCH · Security]. Integration keys are hashed and shown once (V1) [DID · Conventions; 0007 · B9]. `cs_support` has no grant on tables that hold secrets [0007 · B4].
- The API has no demo mode, and no hosted demo on mock data is planned for now (P34) [0007 · F5].

## 16. Where U1 to U14 are answered

| U [04 · 9.4] | Answer |
| --- | --- |
| U1 · The queue under row-level security | Definer functions, a claim transaction, then work under the job's workspace: section 7 [0007 · B1] |
| U2 · Memberships before the workspace is set | `app.user_id`, a read-only user branch, and one setting per transaction: sections 4 and 5 [0007 · B2; 0009 · C1b, C6] |
| U3 · The root and organisation-level tables | Policies through STABLE definer helpers: section 4 [0007 · B3] |
| U4 · Support access | `core.support_grant`, SELECT-only support policies and support staff marked in `core.app_user`: section 4 [0007 · B4; 0009 · C11] |
| U5 · Approval subjects | A typed subject and the decision registry: sections 7 and 11 [0007 · B5] |
| U6 · Agent checkpoints | Schema `agent`, provisional until the spike: section 10 [0007 · B6] |
| U7 · The event feed | The outbox and the broadcaster: section 8 [0007 · B7] |
| U8 · The 47 tables without DDL | Not answered here: each module's migration writes its columns; [07b](07b-backend-additions.md) sketches the inferred ones |
| U9 · Availability in the catalogue | `availability` joins `kpi.definition.agg`: [07b](07b-backend-additions.md) |
| U10 · ETags | `version` columns, 412 and 428: section 5 [0007 · B8] |
| U11 · Where roles are authoritative | The database, read on every request: section 5 [0007 · B9] |
| U12 · Retention choices | Plain options in `core.workspace.settings` [P28]; partitions are dropped past the longest retention, and a shorter choice is a batched `DELETE`: section 4 [0009 · C8] |
| U13 · Modules for the shared endpoints | [0007 · B10]; composing routers, and data flowing back to the left: section 3 [0009 · C9] |
| U14 · The fact layout | Not answered: daily facts only in the MVP [DM2]; the load test is backlog B16 |

## 17. Open questions

What ADR 0007, ADR 0009 and the accepted decisions left open, and what settled it.

**Answered in step 1B.** ADR 0009 answers the earlier questions on platform reads, lookups before a setting, invitations, the operator login, member names, reading across workspaces, organisation admins, organisation-level audit, retention, the partition owner, reverse dependencies, agent run states, report runs, support identity, the edge worker's folder and who sends M2 and M3 (C2 to C11, C15, C17). The main thread answers the listeners, the processing queue and the two status codes (sections 2, 5, 7 and 11).

**Settled by ADR 0010** (accepted 20 Nov 2026), each answer by its memo ID; nothing in this list is open now:

1. **Source and column map · ADR 0010 (J8-Q5):** one map per source, pointing at it and versioned, with "copy from another source" for reuse; a change applies from the next load.
2. **Platform functions · ADR 0010:** `core.enqueue_platform_job` and `core.sweep_jobs` are platform functions, run only by the scheduler's role.
3. **Organisation chain · ADR 0010 (J21-Q6; rule 18):** the granting definer function writes both chain entries of a support grant; a partition drop is one event on the platform chain, `audit.platform_event`.
4. **F2's labels · ADR 0010 (F2-Q2):** one row per inbound email with its run, type and confidence, and `state` and `state_detail` computed by the API.
5. **Values · ADR 0010:** replay window 5 minutes, checkpoints 14 days, heartbeat 30 s and dead at 90 s, backoff 1, 5 and 30 minutes, fresh MFA within 10 minutes for the listed actions (sections 5, 7, 8, 10); timers are P110's; rate limits per tier still wait for the pilot.
6. **ClamAV · ADR 0010 (E3-Q2; rule 17):** it joins Docker Compose under a profile and scans every file before parsing, failing closed (section 12).
7. **Invitation preview · ADR 0010 (rule 8):** a definer function by token hash that tells valid, expired, used and not valid apart for the token holder, with the inviter's name from a narrow function shared with M1; 10 a minute per address of origin; `no-store`, no referrer.
8. **A new mailbox address · ADR 0010:** the edge accepts every address on the hosted domain and the API resolves it, so B5 needs no "setting up" state; addresses carry a random part.

**Approved by the user on 19 Nov 2026** [0007 · For the user; 0009 · For the user]: P30, the CellScribe team creates organisations with a command-line tool, and the install script when self-hosted, and P51 adds later organisation admins the same way in the MVP · P31, add `packages/tokens` · P32, support grants last 24 hours by default and 7 days at most · P33, an author may approve their own item, except a recipient-list change · P34, no hosted demo now · P36, add `apps/mail-edge` · P37, vendor support off by default when self-hosted, and only the diagnostic bundle when air-gapped · P38, Sentry's hosted service for the SaaS offering, with errors kept local when self-hosted · P40, the approver named for complaint replies may hold the Care agent, Reviewer or Manager role, and Managers approve when nobody is named.

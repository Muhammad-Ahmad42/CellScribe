# ADR 0007 · Architecture decisions for step 1B

- **Status:** accepted. Decided by the architect (Fable 5.2) in one consultation on 19 Nov 2026, from a brief written by the main thread (Opus 5.5), and recorded here by the main thread. Approved by the user with the step 1B report on 19 Nov 2026 (P29). Amended by ADR 0009.
- **Scope:** the frontend and backend architecture documents (06, 07) and the token source of the design system spec (05).
- **For the user:** P30 to P34, at the end of this record.

## Cross-cutting

| ID | Decision |
| --- | --- |
| X1 | Forced row-level security applies to the table owner too, so a SECURITY DEFINER function crosses workspaces only if its owner bypasses row-level security. A dedicated role `cs_definer` (NOLOGIN, BYPASSRLS) owns a short, listed set of definer functions. `cs_owner` stays without BYPASSRLS where migrations allow it. Every definer function sets `search_path`, has EXECUTE revoked from PUBLIC and granted only to the roles that need it, and is listed in the backend architecture |
| X2 | Every published view is created `WITH (security_invoker = true)`, so the caller's row-level security applies |
| X3 | `app.workspace_id` and `app.user_id` are set in one place, the dependency that opens a transaction, with `set_config(..., true)`. `core.current_workspace()` and `core.current_user_id()` return NULL when unset and never raise, so an unset context matches no rows |

## Backend

**B1 · Jobs under forced row-level security.** `core.job` has no row-level security and `cs_app` has no direct grant on it.
- Definer functions: `core.enqueue_job(...)` takes the workspace from `core.current_workspace()`, so a tenant transaction cannot enqueue for another workspace; `core.enqueue_platform_job(...)` for platform work; `core.claim_job(kinds, worker)`; `core.finish_job(...)`, which checks `locked_by` and a lock token.
- A claim is its own short transaction; the work runs in a second one with `SET LOCAL` taken from the job row.
- Tenants read job status through a `security_invoker` view or function filtered by workspace.
- Payloads hold IDs and parameters only, never tenant content. Long jobs send a heartbeat that extends the 15-minute lock, or they would be claimed twice.

**B2 · Memberships before the workspace is set.** A second setting, `app.user_id`. The policy on `core.membership` is `workspace_id = core.current_workspace() OR user_id = core.current_user_id()`.
- A bootstrap definer function `core.user_id_for_subject(issuer, subject)` maps the verified token to a user before any setting exists, and creates the user on first sign-in.
- Workers have no `app.user_id`, so the user branch matches nothing there; a test proves it.

**B3 · The tenant root and the organisation-level tables.** Row-level security with `app.user_id`:
- a workspace row is visible to its members and to its organisation's admins;
- an organisation row to its admins and to the members of its workspaces;
- a user row to the user and to admins of a shared organisation;
- commercial rows to organisation admins only.

Policies call STABLE definer helpers (`core.is_member`, `core.is_org_admin`, `core.shares_org_with`), because a policy that queries its own table recurses. `commercial.plan` is a global catalogue: readable by all, written only by migrations. Writes with no user present (creating an organisation, billing webhooks, licence renewal) go through narrow definer functions such as `core.provision_organisation`.

**B4 · Support access.** A `core.support_grant` table: workspace, grantee, granted by, reason, starts, ends, revoked at.
- `cs_support` policies are SELECT-only and need an active, unrevoked grant for the workspace in the setting.
- Support works only through the API, on a separate connection pool, never directly. `cs_support` has no grant on tables that hold secrets (integration key hashes, provider tokens).
- It writes audit events through the definer function `audit.record`. Reads are audited per request in the API, since the database cannot trigger on SELECT.

**B5 · Approvals.** One `workflow.approval` table with a typed subject:

| Subject | Points at |
| --- | --- |
| Note | `ai.note` |
| Reply, complaint reply, external reply | `agent.agent_run` |
| Report, compliance pack | `delivery.report` |
| P1 ticket (V1), change draft (V2) | `agent.agent_run` |
| Recipient-list change | a pending-change row in `delivery` |

- **Drafts.** The draft lives in a typed, versioned row, `agent.draft`, not only inside the checkpoint, so it can be shown, edited and audited. The approval records the content hash it approved, and the resume job refuses a mismatch.
- **Module independence.** Workflow imports neither the agent module nor delivery: each owning module registers `subject_type → decision job kind`, and workflow enqueues by kind.
- **Exactly once.** One pending approval per subject (a partial unique index). A decision is `UPDATE … WHERE status = 'pending'`, and the resume job's dedupe key is the approval ID. A rejection also enqueues a job, so the run ends or revises instead of hanging.
- **Expiry.** A platform sweep job expires pending approvals.

**B6 · Agent checkpoints.** Provisional until a half-day spike against the pinned library version proves it.
- Migrations create the library's checkpoint tables for one pinned version in schema `agent`, adding `workspace_id NOT NULL DEFAULT core.current_workspace()` and forced row-level security. The library's own setup routine is never called.
- A thin subclass of the library's saver changes only how a cursor is obtained: a short transaction with `SET LOCAL` and `search_path = agent`. A run never holds one transaction open across model calls.
- A contract test compares the library's DDL with our migration on every upgrade.
- Checkpoints are deleted a set number of days after a run ends, and with the tenant. Pickle serialisation is forbidden.

**B7 · The event feed.** An outbox, `core.event_outbox`, written in the same transaction as the change.
- Tenant-scoped with row-level security; `workspace_id` NOT NULL in the MVP; monthly partitions, pruned by dropping them. Each row stores `pg_current_xact_id()`.
- `NOTIFY` carries only `(workspace_id, outbox id)`, since notification channels have no row-level security.
- One broadcaster per API process, on a dedicated direct connection, reads rows per workspace under `SET LOCAL`. It passes only rows below the snapshot's xmin horizon, so a late commit is never skipped. It also polls every few seconds as a fallback.
- Events carry a type, a resource reference and a version, never content; clients refetch through the API, so the API's read checks stay the only gate.
- A `Last-Event-ID` older than the replay window gets a `reset` event. Webhook deliveries (V1) are jobs that read the outbox.
- The web tier's forwarder streams without buffering, with a heartbeat, on the Node runtime.

**B8 · ETags.** A `version integer` column on every resource changed with `If-Match`; a strong ETag `"<version>"`.
- An update is `UPDATE … SET version = version + 1 WHERE id = $1 AND version = $2`. No row updated gives 412; a missing `If-Match` gives 428.
- On an aggregate, such as a recipient list and its members, the version sits on the root and rises with any child change.

**B9 · Roles.** Keycloak gives identity and authentication only.
- Users are keyed by `(issuer, subject)`.
- Workspace roles and organisation admin come from `core.membership` and `core.org_admin`, read on every request, with no cache beyond the request.
- Invitations bind to a subject only when `email_verified` is true. The API reads `acr` and `amr` where an action needs MFA.
- Integration keys are hashed in our database with a workspace and scopes; they are not Keycloak clients. One realm in the MVP.
- V1 risk: directory groups mapped at sign-in only means a removal takes effect at the next sign-in. Bound the session lifetime, or plan SCIM.

**B10 · Module ownership.**

| Endpoint | Module |
| --- | --- |
| `GET /v1/me` | admin |
| `GET /events` | `core/` |
| `/v1/mcp` (V1) | agent |
| `/integrations` (V1) | delivery |
| `/issues` | analysis |
| `/sources` | intake |
| `/cells/{id}` | normalisation |
| `/usage`, `/licence` (V1) | commercial |

Two rules:
1. An allowed dependency order between modules is written in the backend architecture and enforced by an import linter. Where a path needs data from modules later in that order (`/issues`, `/cells/{id}`, `/sources`), the router composes several services; services never call each other in a cycle.
2. The action registry behind capabilities (F3) lives in `core.authz`. Each module declares its actions there, and `GET /v1/me` reads it. MCP tools call module services with the same permission checks as HTTP.

## Frontend

**F1 · The workspace in the URL.** `/w/[workspaceId]/…` with the workspace ID.
- `/` redirects to the last workspace (a cookie) or to the first membership.
- A workspace the person does not belong to renders Page not found, and the API answers 404, not 403, so workspaces cannot be discovered.
- Organisation screens live under `/org/[organisationId]/…`; account screens under `/account`.

**F2 · Stores.** Feature stores are created with `createStore` and provided through context under the workspace layout, keyed by `workspaceId` so they remount on a switch.
- The session store is context-provided at the root layout.
- A lint rule: no module-level store holds session or tenant data.
- MVP: data loads in client effects through store actions; server prefetch is a later optimisation.
- One SSE connection per workspace layout feeds an events store, which asks feature stores to refetch.

**F3 · Capabilities.** The API returns capabilities: action strings from the core registry, published as an enum in the contract so the web types are generated.
- Responses carry per-item `allowed_actions` where the answer depends on the item.
- Navigation visibility uses capabilities too. No comparison with a role name anywhere in `apps/web` (a lint rule).
- `/v1/me` is refreshed on a membership-changed event and on any 403.

**F4 · Release flags.** Flags arrive inside `GET /v1/me`, per workspace.
- Defaults come from the release tier in code; per-workspace overrides live in `core.feature_flag`.
- The API enforces them too: endpoints of a release that is off return 404.
- Flags are not entitlements: anything a plan gates comes from the licence, through capabilities.

**F5 · Mock services outside development.**
- The data source is a build-time value. Fixtures and mock services load behind that constant, so a live build does not ship them.
- A mock build refuses to start when a real API address or an OIDC secret is configured.
- The "Demo data" badge cannot be turned off.
- The development toolbar is kept out of production builds by a build check, not only by configuration.

**F6 · Token source.** A `packages/tokens` package is the right architecture. It holds one JSON source and generates CSS custom properties, literal values for emails (mail clients ignore custom properties) and a TypeScript object for the field app; copying values instead guarantees drift. It adds a package the master prompt's folder list does not name, so the user decides (P31). Fallback: the JSON source and generator under `apps/web/src/styles/tokens/`, with the others importing its output.

## The shape of `GET /v1/me`

Drafted by the main thread from B2, B9, F1, F3 and F4, so that the two architecture documents agree. The contract fixes it at step 2.5.

| Part | Fields |
| --- | --- |
| `user` | `id`, `display_name`, `email`, `locale` |
| `organisations[]` | `id`, `name`, `is_admin`, `capabilities[]` (organisation-level actions) |
| `workspaces[]` | `id`, `organisation_id`, `name`, `time_zone`, `role`, `capabilities[]`, `flags` (flag name → on or off) |

The role is returned for display only; the interface decides with capabilities. The last workspace is a web cookie (F1), and the session's expiry comes from the web tier (ADR 0005), so neither is in this response.

## For the user (all approved on 19 Nov 2026)

| ID | Question | Recommendation |
| --- | --- | --- |
| P30 | Who creates an organisation in the MVP (no source names a platform operator) | The CellScribe team, with a command-line tool in SaaS; the install script when self-hosted |
| P31 | Add `packages/tokens` (F6) | Add it |
| P32 | The longest a support grant may last (J21 gives no limit) | 24 hours by default, 7 days at most |
| P33 | Whether the author of an item may approve it | Allowed, except where a source forbids it (recipient-list changes) |
| P34 | A hosted demo on mock data (F5) | Not now; the architecture allows it later |

## Follow-ups

- The checkpoint spike (B6), before the agent schema's migration in Phase 4.
- The sweep job that expires pending approvals (B5), in Phase 5 with the workflow module.
- A bound on the session lifetime, or SCIM, before single sign-on in V1 (B9).

## Consequences

- More logic in the database: definer functions, policies with helpers, the outbox reader. Each definer function and published view is a security-review item.
- The web tier holds no rule: capabilities and flags come from the API, and the API enforces both.
- The backend architecture must write the module dependency order before the module list is final.

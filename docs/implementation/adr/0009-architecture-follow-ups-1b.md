# ADR 0009 · Follow-up architecture decisions for step 1B

- **Status:** accepted. Decided by the architect (Fable 5.2) in a second short consultation on 19 Nov 2026, on 17 questions raised by the frontend and backend architecture documents. Recorded by the main thread (Opus 5.5). It amends ADR 0007. Approved by the user with the step 1B report on 19 Nov 2026 (P29).
- **For the user:** P35 to P40, at the end of this record.

## Amendments to ADR 0007

| ID | Amendment |
| --- | --- |
| C1 | (a) Every tenant policy is scoped `TO cs_app`: permissive policies combine with OR, so an unscoped one would let `cs_support` read a workspace without a grant. A CI check fails on any policy on a tenant table with no `TO` role. (b) B2's user branch on `core.membership` is for reads only; membership writes go only through definer functions. (c) Tenants read job status only through a definer function that filters by the current workspace, returns status columns only and pins `search_path` |
| C2 | A scheduler role, `cs_scheduler`, holds EXECUTE on the platform functions; `cs_app` does not |
| C6 | One setting per transaction, not per request. It is set with `SET LOCAL` only and never changed within a transaction |
| C17b | An operator login, `cs_operator`, has EXECUTE on the provisioning functions only and no table grants. The API pools do not use it, and its credentials sit outside the application's runtime environment |

Database roles after this record: `cs_owner`, `cs_definer`, `cs_app`, `cs_support`, `cs_scheduler`, `cs_operator`.

## Decisions

**C2 · Platform fan-out.** `core.workspace_ids_for_platform()` returns the IDs of active workspaces only, and only `cs_scheduler` may run it. Each per-workspace job runs in its own transaction, under its own setting.

**C3 · Lookups before a workspace is set.** One narrow definer function per lookup:
- the inbound mail hook, by mailbox address;
- V1 integration keys, by key hash;
- V1 device tokens, by token hash.

Each is called only after the signature or secret is verified. Keys and tokens are looked up by hash only; the mailbox by its address. Unknown, revoked and expired look the same to the caller, and calls are rate-limited ahead of the function. It returns IDs and scopes only; the caller then sets the workspace.

**C4 · Invitations and new workspaces.**
- `core.accept_invitation(token_hash)` checks, inside the function, that the email is verified, that it matches the invited address, and that the token is unused and unexpired. It consumes the token and creates the membership in one step.
- The creator of a workspace becomes its admin member. An organisation admin without a membership sees the workspace on I1 and I2 only, and `workspaces[]` in `/v1/me` lists memberships only.
- An audited definer function lets an organisation admin assign a workspace admin, themselves included, without reading the workspace's data, so no workspace is left without an admin.

**C5 · Member names.** A definer function keyed by the current workspace returns `user_id` and display name only, for current and past members. Email stays behind member administration. Memberships are ended, never deleted, so names stay in approvals, the audit log and history.

**C6 · Reading across workspaces.** The `/v1/me` definer functions return flags and capabilities for the caller's own memberships only. The Workspaces page (DM11) runs one short transaction per workspace, with bounded concurrency and paging.

**C7 · Organisation-level audit.** A separate chain, `audit.org_event`, keyed by organisation, so `audit.event.workspace_id` stays NOT NULL and each workspace chain can be verified alone.
- An event goes on the chain of the scope whose data changed.
- A cross-scope action, such as an organisation admin assigning a workspace admin, or a support grant, goes on the workspace chain, with a reference from the organisation chain. The definer function that records the action writes both entries, so the person acting needs no organisation role.
- Provisioning is the organisation chain's first event.

**C8 · Partitions and retention.** Owner-owned definer functions create the next partitions and drop partitions past the longest retention; only `cs_scheduler` may run them.
- They take no table name or cutoff from the caller: they work from a fixed allow-list and compute the cutoff themselves.
- Audit tables follow the source's own rule: kept 7 years by default (3 to 10), with older years archived as signed files before any partition is dropped (Database and Interface Design · Retention).
- Any hold is honoured, and every drop is logged on the chain of each workspace whose rows it removed (C7).
- A shorter retention set by a workspace is enforced by batched DELETE under that workspace's setting.

**C9 · Reverse dependencies.** An earlier module never imports a later one; a lint in CI enforces it. Data flows back through:
- published read-only views;
- jobs or outbox events;
- registries in `core/` that later modules fill at start-up.

An earlier module may query a later module's view at run time, but its migrations never reference it. An absent capability provider means the MVP default set; a registered provider that fails means deny. The approval registry lives in `core/`, and ai requests an approval with an `approval_request` job enqueued in the same transaction as the step that needs it.

**C10 · Agent states.** A deviation from the source, recorded in the decisions file (D1).
- Received and gating are intake's states, on the message. The run starts at classifying, and a message blocked at the gate has no run.
- One waiting state with a `waiting_on` reason (approval or jobs). The resume job is idempotent.
- A failed or timed-out child job moves the run to failed or needs-attention; it never leaves it waiting.
- The timeline still shows received and gating, by composing the message and the run.

**C11 · Support staff.** Users in the same realm with no memberships, marked as support in `core.app_user`.
- Only the operator path (`cs_operator`) sets the mark, never the API.
- A support user cannot hold a membership; the database enforces it.
- The API checks the MFA claim on the token itself.

Whether vendor support exists at all in self-hosted and air-gapped installs is the user's decision (P37).

**C12 · Organisation flags.** `organisations[].flags` in `/v1/me`, from the same flag table with a scope of organisation or workspace (exactly one set). Licence gating stays a capability, not a flag.

**C13 · Role names in the interface.**
- `required_roles` is display text in the request's locale, returned only to members; non-members still get not-found.
- `/v1/me` returns a `start_route` per workspace, computed by the API from the registry, with Home as the fallback. This meets the inventory's start page per role.
- The web app never compares roles.

**C14 · Drafts across a session end.** The session is renewed silently before it ends, and the O14 warning stays. Keeping drafts in the browser after a session ends is the user's decision (P35). If approved:
- drafts hold only what the user typed: no fetched data, no secrets, no file contents;
- they are keyed by user, workspace and form, and discarded if a different user signs in;
- they have a size cap and a short lifetime;
- they are cleared on sign-out, workspace switch and save.

**C15 · Verification and reset emails.** Keycloak sends M2 and M3, with an email theme in Keycloak's own template language, generated from the React Email source, and a CI check for drift. Translations live in Keycloak message bundles, and self-hosted installs document a second SMTP configuration. Confirmed in Phase 4.

**C16 · Browser errors.** A same-origin tunnel route in the web tier that only forwards. It has a server-side DSN, a size cap, a rate limit and scrubbing: no form values, no workspace data, no session replay. Errors stay local when self-hosted or air-gapped. Whether Sentry's hosted service may receive them for the SaaS offering is the user's decision (P38).

**C17a · The mail edge worker.** The hosted mailbox's edge worker goes in a new folder, `apps/mail-edge`, which the user must approve (P36). It holds no business logic: it verifies, signs and forwards to the inbound hook, so there is still one data path.

## The shape of `GET /v1/me`, updated

| Part | Fields |
| --- | --- |
| `user` | `id`, `display_name`, `email`, `locale` |
| `organisations[]` | `id`, `name`, `is_admin`, `capabilities[]`, `flags` |
| `workspaces[]` | `id`, `organisation_id`, `name`, `time_zone`, `role` (display text), `capabilities[]`, `flags`, `start_route` |

## For the user (all approved on 19 Nov 2026)

| ID | Question | Recommendation |
| --- | --- | --- |
| P35 | Keep unsent drafts in the browser across a session end (C14) | Yes, with the conditions above |
| P36 | Add `apps/mail-edge` for the edge worker (C17a) | Add it |
| P37 | Vendor support in self-hosted and air-gapped installs (C11) | Self-hosted: off by default; the customer's admin may create a support user and grant access. Air-gapped: the diagnostic bundle only |
| P38 | Sentry's hosted service for the SaaS offering (C16) | Yes, as the Architecture names it (Integrations: errors and traces, client data scrubbed); self-hosted keeps errors local |
| P39 | Two readings of the master prompt: plural route segments for collections only, singular for single pages (`/settings`, `/account`); and features never import each other, shared code moves to `components/` or `lib/` | Accept both readings |
| P40 | Who approves a complaint reply. Four sources name a "care lead", and the role table lets no care agent approve | The approver named for complaint replies in J10 may hold the Care agent, Reviewer or Manager role; when nobody is named, Managers approve |

## Follow-ups

- A CI check that fails on a tenant policy with no `TO` role (C1).
- A CI lint for the module import order (C9).
- The Keycloak email theme generated from React Email, with a drift check (C15), in Phase 4.

## Consequences

- Six database roles, each with its grants listed in the backend architecture.
- More definer functions; each one is listed in 07b and is a security-review item.
- The web app gets everything it shows about access (capabilities, flags, start route, role display text) from the API.

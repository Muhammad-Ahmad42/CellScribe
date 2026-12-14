# ADR 0030 · Token checks, capabilities and request enforcement (batch 4.3, part 2a)

- **Status:** proposed with the batch 4.3 part 2a report, 10 Dec 2026. The two package changes (PyJWT with its `crypto` extra; `httpx2` moved to the runtime) were approved by the user on 10 Dec 2026.
- **Scope:** the identity and enforcement core of 07 §5 in `apps/api/src/cellscribe/core/`: token verification, user mapping, the membership step, the capability registry, the fresh two-step check, release flags, the error table (B97, the API side of B93), the pool reset and the start-up login check (B100), and B102's trust rule. Part 2b (`GET /v1/me`, `core.workspace_zone`, flags output, B105 and B107's database part) follows. No migration was added.
- **Checked on 10 Dec 2026, 12:33 UTC:** versions, licences and upload times with the PyPI JSON API; PyJWT 2.15.1's `decode`, `PyJWK` and security notes and SQLAlchemy 2.1's `PoolEvents.reset` with Context7.

## Packages

| Package | Pinned | Licence | Uploaded | Where | Why |
| --- | --- | --- | --- | --- | --- |
| pyjwt[crypto] | 2.15.1 | MIT | 28 Sep 2026 | runtime | Verifies RS256 and ES256 access tokens; 2.13 bound the header `alg` to `PyJWK.algorithm_name` (GHSA-jq35-7prp-9v3f) |
| cryptography | 51.0.1 (locked, through the extra) | Apache-2.0 OR BSD-3-Clause | 4 Dec 2026 | runtime | RSA and EC signature checks for PyJWT |
| cffi | 2.1.1 (locked) | MIT-0 | 3 Aug 2026 | runtime | Needed by cryptography |
| pycparser | 3.12 (locked) | BSD-3-Clause | 22 Oct 2026 | runtime | Needed by cffi |
| httpx2 | 2.18.1 (moved from dev) | BSD-3-Clause | 7 Dec 2026 | runtime | Fetches Keycloak's key set; the test client keeps using it |

All are permissive. Nothing else was added.

## Decisions

1. **Settings** (`core/identity/settings.py`, `core/config.py`). Every value is required except the platform provider list, which the brief gives as empty by default. Lists are comma-separated.

| Variable | Meaning | Development value (for `infra/env.example`) |
| --- | --- | --- |
| `CELLSCRIBE_OIDC_ISSUER` | The pinned issuer, matched exactly | `http://localhost:8180/realms/cellscribe` |
| `CELLSCRIBE_OIDC_JWKS_URL` | The key set address; never taken from a token | `http://localhost:8180/realms/cellscribe/protocol/openid-connect/certs` |
| `CELLSCRIBE_OIDC_AUDIENCE` | Required in `aud` | `cellscribe-api` |
| `CELLSCRIBE_OIDC_CLIENTS` | Allowed `azp` values | `cellscribe-web` (the field client joins with the field batch; security review L3) |
| `CELLSCRIBE_OIDC_LEEWAY_SECONDS` | Clock-skew leeway, 0 to 300 | `30` |
| `CELLSCRIBE_OIDC_JWKS_CACHE_SECONDS` | Key set cache lifetime, 60 to 86,400 | `300` |
| `CELLSCRIBE_OIDC_MFA_ACR_VALUES` | `acr` values that mean a second factor; `0` and `1` are refused | empty: the second factor is read from `amr` (security review M1) |
| `CELLSCRIBE_OIDC_PLATFORM_PROVIDERS` | Brokered provider aliases CellScribe controls (B102); may be empty or absent | empty |
| `CELLSCRIBE_TRUSTED_FORWARDERS` | Networks whose `traceparent` is accepted (B93); required, may be empty | `127.0.0.1/32,::1/128` |

2. **Token check** (`core/identity/`). Size at most 8,192 bytes; `alg` RS256 or ES256 only (so `none`, HS* and confusion are refused before any key is read); `kid` required; `typ`, when present, `JWT` or `at+jwt`; any `crit` refused; `jku`, `x5u` and `jwk` are never read. The key comes from the cache only and must carry the token's algorithm. PyJWT checks the signature, the exact issuer, the audience, `exp`, `nbf` and `iat` with the leeway, and requires `exp`, `iat`, `iss`, `aud`, `sub`; the code then requires `azp` in the allowed list and a non-empty `email` (because `core.user_id_for_subject` refuses an empty one). `email_verified` counts only when it is literally `true`. `acr`, `auth_time` and `amr` are optional; `amr` is coded for but not relied on. Every refusal is the same 401 `/problems/unauthenticated` with `WWW-Authenticate: Bearer`; the reason is logged, never the token.
3. **Key set cache** (`core/identity/key_cache.py`, `key_set.py`). Fetched with a 3 s timeout, no redirects, no proxy settings from the environment, at most 64 KiB and 20 signing keys (`use` other than `sig` skipped). An unknown `kid` refetches at once, then at most once per 30 s; the same limit applies to refetches after expiry. When Keycloak is down, the last keys serve for 10 minutes past the lifetime, then tokens are refused.
4. **User mapping** runs `core.user_id_for_subject` in its own transaction with no settings, before any membership read. Services receive `SignedIn` (user ID and frozen `IdentityClaims`).
5. **Membership step** (`core/access/membership.py`, `workspace.py`). A transaction with only `app.user_id` reads the current membership through the user branch, with `core.is_member` so a deactivated person matches nothing, and reads the caller's flag overrides through `core.me_flags()`. No row gives 404. The route's work runs in `WorkspaceContext.transaction()`, which calls `open_transaction` with the workspace from that membership. A malformed `{ws}` is 404 (B97).
6. **Checks a route declares**: `require(capability, release=…, fresh_check=…)` for workspace routes and `require_organisation(…)` for `/v1/organisations/{org}/…` (standing from `core.is_org_admin` and `core.is_in_organisation`, 404 when neither). Order: membership 404, release 404, capability 403 with `required_roles` (English display text, roles in registry order), fresh check 403 `/problems/mfa-required` with `max_age_minutes`. A route that names an organisation capability on a workspace path, or a fresh check the registry does not mark, fails at import.
7. **Registry** (`core/authz/`). The names are the contract's `Capability` enum; the grants copy 07b §4 and the web's table. Capabilities of a later release are withheld (`RELEASE_TIER = mvp` in `core/releases.py`). `roles.read` goes to everyone in the organisation, as the web gives it. The test compares the names with `capability.yaml` (plain text parsing) and the grants with `tests/web_grants.py`, a fixture derived on 10 Dec 2026 from `capability-grants.ts` by expanding `readers()` and `to()`; the role display text is compared with the web's `ROLE_DISPLAY`, and the flag names with `flag-name.yaml`.
8. **Fresh two-step check.** A second factor is an `acr` in `CELLSCRIBE_OIDC_MFA_ACR_VALUES` or an `amr` holding `mfa`, `otp`, `hwk`, `swk` or `sms`; `auth_time` must be no older than the window and at most 1 minute ahead. The contract's `MfaRequired` response supplies the problem type; the detail follows its examples.
9. **Release flags.** A flag is on by its release default (V1 and V2 flags off in the MVP tier, `self_hosted` off unless installed) unless `core.feature_flag` overrides it for the workspace, or for the organisation on an organisation flag.
10. **Errors.** 422 and 500 joined the status table; no 5xx carries `detail` or `errors`; `ProblemError` carries headers and extras; framework text is replaced by fixed field messages, at most 20 errors, pointers at most 200 characters; `StarletteHTTPException` details are dropped and only `Allow`, `Retry-After` and `WWW-Authenticate` pass. Every answer has `X-Content-Type-Options: nosniff` and `Cache-Control: no-store` (unless set), and any `server` or `x-powered-by` header from the app is dropped. The trace ID is taken from `traceparent` only when the peer address is in `CELLSCRIBE_TRUSTED_FORWARDERS`.
11. **SQLSTATE table** (`core/database_errors.py`): `CS400` → 400 `/problems/validation`; `CS403` → 403 `/problems/forbidden`; `CS404` → 404 `/problems/not-found`; `CS409` → 409; `CS410` → 410; contract types by message where the contract has one (`last-workspace-admin` with B107's text "Every workspace keeps a workspace admin. Make someone else its admin first.", `invitation-invalid`, `invitation-used`, `invitation-expired`, `support-grant-exists`, `support-grant-ended`, `organisation-admin-deactivation` → `/problems/organisation-admin`); anything unknown is 500 with no detail.
12. **Pool reset and login check** (B100). The engine sets `pool_reset_on_return=None` and a `reset` listener rolls back, runs `RESET ALL` and commits, so a session-level `set_config('app.…', …, false)` never reaches the next checkout (the test fails without the listener). At start-up the lifespan refuses a login that is a superuser, has BYPASSRLS, or is a member of `cs_owner` or `cs_definer`, logging which, never the credentials.
13. **B102.** `may_accept_invitation_by_email` is true only for `email_verified = true`, the pinned issuer, and either no `identity_provider` claim or one on the platform list. The realm has no brokered provider yet: **company sign-in (J5) must add an `identity_provider` claim mapper to every brokered login**, or a tenant's provider would look like a local account.

## For the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | Which `acr` value means a second factor | (a) part 1's realm maps a level of assurance with a second factor to `acr` `2` and the API lists `2`; (b) rely on `amr` (needs Keycloak's AMR mapper, not yet confirmed); (c) both | (c): list the realm's MFA `acr` and keep the `amr` fallback |
| 2 | Values picked here: 30 s leeway, 300 s cache, 30 s refetch limit, 10 min stale grace, 3 s timeout, 8 KiB tokens, 64 KiB key sets, 20 keys, 20 field errors | (a) keep; (b) change any | (a) |
| 3 | Mapping of `42501` (row security or append-only refusal), `55P03`, `40001`, `40P01` | (a) `42501` → 403 with no detail, the three others → 503 with `Retry-After: 1`; (b) `42501` → 404, retryable ones → 409 | (a): `42501` can only follow a code fault, since the workspace comes from the membership |
| 4 | Which capabilities the registry marks for the fresh check | (a) `members.manage`, `sso.manage`, `api_keys.manage`, `integrations.manage`, `agent_settings.manage` at 10 minutes and `support_grants.manage` at 5, each applied by the write routes that declare it; the rest of 0010's list (mailbox credentials, retention, audit archive, deleting a workspace, removing an organisation admin) is declared by those routes when they are built; (b) mark every capability that covers any listed action | (a), since reads under the same capability need no check |
| 5 | Also refusing a login that holds `cs_definer` (beyond B100's wording) | (a) keep; (b) drop | (a): `cs_definer` has BYPASSRLS |
| 6 | Workspace capabilities of a later release are withheld, as the web's presets do | (a) keep; (b) grant by role regardless of release | (a) |

## Consequences

- **Run command:** start Uvicorn with `--no-server-header` (Uvicorn adds its own `server` header after the app) and with `--forwarded-allow-ips` set to the forwarder's address or `--no-proxy-headers`; otherwise Uvicorn rewrites the peer address from `X-Forwarded-For` and the trace-ID trust check sees the browser's address. `apps/api/CLAUDE.md`'s run command should gain the new variables and these flags (not edited here).
- `create_app()` with no arguments loads the access runtime from the environment and checks the login at start-up; tests pass `Settings` and, where needed, a runtime loader.
- The API now opens the `cs_app` pool at start-up; the readiness check still waits for part 2b or later.
- Support staff (the `cs_support` pool) and caller kinds with no user (mail hook, keys, devices) have no dependency yet.
- `infra/env.example` needs the nine variables above (merged by the main thread).

## Part 2b (10 Dec 2026)

No package was added. PostgreSQL 18's `transaction_timeout` and `idle_in_transaction_session_timeout` were checked with Context7.

1. **`GET /v1/me`** (`modules/admin/`: `router.py`, `service.py`, `repository.py`, `schemas.py`), mounted by `create_app()`. One transaction sets only `app.user_id` and reads the following. No new definer function was needed:
   - the caller's own `core.app_user` row;
   - organisations where `core.is_in_organisation`, with `core.is_org_admin`;
   - current memberships with `core.is_member`, so ended memberships and deactivated people are left out;
   - overrides from `core.me_flags()`.

   Capabilities come from the registry in registry order. Flags list every flag of the scope, at its release default unless overridden. Role text is English. Organisations and workspaces are sorted by name, then ID.
2. **Start route** (`core/authz/start_route.py`). The API copies the web mock's rule: Home when the role holds `loads.read`, `reports.read`, `approvals.read` or `issues.read`. Otherwise it returns `/field-visits` when `field` is on and `visits.read` is held. Otherwise it returns Home.
3. **Contract check without YAML.** `tests/contract_text.py` reads the schemas' `required` and `properties` lists and the `me-mvp-release` example as plain text. `tests/test_me.py` checks these against the contract:
   - each model's fields;
   - the body's keys at every level;
   - the Manager and Viewer capability lists;
   - both flag maps.

   The models forbid extra keys. `start_route` uses the contract's pattern through Pydantic's `python-re` engine, because the default engine has no look-ahead.
4. **`core.workspace_zone`** (`p3_24`, P287):
   - columns: `workspace_id`, `time_zone` (1 to 64 characters), `effective_on`, `set_by`, `set_at`;
   - key: (`workspace_id`, `effective_on`);
   - forced row-level security, applied by `secure_tenant_table`;
   - `cs_app` may SELECT, INSERT and UPDATE it, with no DELETE because it is a history;
   - support may read it;
   - a row-audit trigger keyed by `effective_on`. It is attached in the migration, not through `ROW_AUDITED`, because `p3_23` loops over that map.
5. **B105.** The bootstrap sets two timeouts on each login (`ALTER ROLE … SET`). Values are **proposed**:

   | Login | Idle in transaction | Whole transaction |
   | --- | --- | --- |
   | `cs_app` | 10 s | 120 s |
   | `cs_support` | 10 s | 60 s |
   | `cs_scheduler` | 30 s | 300 s |
   | `cs_operator` | 60 s | 900 s |
   | `cs_migrator` | 60 s | off (migrations may build large indexes) |

   `p3_25` replaces `FOR UPDATE` with `FOR NO KEY UPDATE` in `core.set_deactivation` (three locks) and in `core.apply_membership` (one lock). It rebuilds both functions from their earlier bodies.
6. **B107.** `p3_26`: `core.set_support_user` raises `user-not-found` with `CS404` for an unknown person.

**What the N1 test shows.** Both parts hold, for different writes:

- **Offboarding is no longer blocked.** An audit insert takes a key-share lock on the workspace row, through its foreign key. A `FOR UPDATE` on that row is refused (`55P03`, proven), while `FOR NO KEY UPDATE` passes. `set_deactivation` now completes while another login holds an open audited transaction in a sibling workspace.
- **Same-workspace audited writes still wait, until the idle timeout ends the holder.** The holder keeps the workspace's chain-head row lock. Another audited write on the same chain therefore still waits. The idle timeout ends the holder after 10 s, and the waiting `change_membership` then completes (proven: 5 to 20 s). This serialisation by the chain head is by design. The fix for it is B105's third part: services append their audit events late in the transaction.

**End-to-end proof** (scratch compose project `cellscribe-mecheck`, random credentials, everything removed afterwards):

- The bootstrap and migrations reached `p3_26`, and the timeouts show in `pg_db_role_setting`.
- Two realm users were created through the admin API.
- A token was obtained through `cellscribe-web`'s browser flow: the authorization endpoint with S256 PKCE, the login form, then the code exchange with the client secret. Claims: `iss` pinned, `aud` `cellscribe-api`, `acr` `1`, `amr` `["pwd"]`. Keycloak marks its login cookies Secure, so the script sent them by hand over `http://localhost`.
- The organisation, workspace and membership were seeded with the 4.2 harness helpers.
- Results:
  - `GET /v1/me` returned 200 with the organisation (`roles.read`) and the workspace (Manager, start route `/w/{id}`).
  - No token: 401. A changed signature: 401.
  - The user with no membership: 200 with `organisations` and `workspaces` both empty.
  - A made-up `/v1/workspaces/{ws}/check` route: 200 for the member, 404 for the non-member, 404 for an unknown workspace.

**Open (for the user):**

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 7 | `support_grants[]` in `/v1/me` (07 §6, 0010 J21-Q6) is not in the contract's `Me` schema | (a) The contract keeper adds `support_grants: [{workspace_id, organisation_id, workspace_name, ends_at}]`, then the API serves it. (b) Support staff find their grants through a separate endpoint | (a), with the support pool work |
| 8 | The contract gives `GET /v1/me` an `ETag` header from the profile's version, but `core.app_user` has no `version` column | (a) Add `version` to `core.app_user` with `PATCH /v1/me`, and send the ETag then. (b) Derive it from a hash of the profile | (a). Not sent now |
| 9 | The timeout values above | Keep them, or raise `cs_app`'s 120 s for workers that run under `cs_app` | Keep them. Long work commits in chunks |
| 10 | The start route copies the web mock's rule | Keep it, or move the rule into the registry as data | Keep it until the field app's pages exist |

## Security review fixes (10 Dec 2026)

From `reviews/4.3/security.md`. No package and no migration was added.

- **M1.** Question 1 is settled by the review: the second factor is read from `amr`, not `acr`. `IdentitySettings` refuses the `acr` values `0` and `1`, and the development value of `CELLSCRIBE_OIDC_MFA_ACR_VALUES` is empty. The realm's one-time-code step now carries the reference value `otp` (ADR 0029). Proven on a throwaway stack: an OTP sign-in gives `amr` `["pwd", "otp"]` and passes the fresh check (200); a password sign-in gives `["pwd"]` and gets 403 `/problems/mfa-required`; a re-authentication from the SSO cookie gives `acr` `0`, `amr` `[]` and the same `auth_time`, so it can never pass the check.
- **L1.** `alg`, `kid` and `typ` must be text before any lookup; a list or an object is a 401, not a 500. Refusal reasons quote the header value with `repr`, so a line break stays escaped.
- **L2.** A key-set entry PyJWT cannot load is skipped and the others are kept; a body that is not JSON or nests too deeply is a key-set error; `refresh` catches every error, logs its type and keeps the last keys.
- **Also:** `exp`, `iat` and `nbf` must be numbers. PyJWT accepted a numeric string for `exp` (seen in the reviewer's probe).
- **L3.** The development value of `CELLSCRIBE_OIDC_CLIENTS` is `cellscribe-web` only. The API still takes a list.
- **L5.** `signed_in` stores `may_accept_invitation_by_email(claims, settings)` as `email_verified`, so a tenant provider's verified email is stored as unverified.
- **L6.** On return to the pool the reset runs `RESET ROLE`, `RESET ALL`, `DISCARD TEMP`, `UNLISTEN *` and `pg_advisory_unlock_all()`, each on its own (not `DISCARD ALL`, which needs autocommit and deallocates the driver's prepared statements).
- **L7.** The start-up check also refuses a login that belongs, directly or through other roles, to any role with superuser or BYPASSRLS, or to `pg_read_server_files`, `pg_write_server_files` or `pg_execute_server_program`.
- **L8 (part).** The bootstrap revokes `CONNECT` and `TEMPORARY` on the CellScribe database from PUBLIC; each login keeps its own `CONNECT`. Proven: the `keycloak` login gets "permission denied for database".
- **Error table.** `25P03`, `25P04` and `57014` join the retryable states (503 with `Retry-After: 1`), and so does a lost connection: an operational error with no SQLSTATE, class `08`, or `57P01` to `57P03`.
- **Fresh-check guard.** `require` and `require_organisation` return check objects that carry what the route declared (`core/access/declared.py`). `tests/test_route_guard.py` walks every route of the app and fails when a write route (POST, PUT, PATCH, DELETE) under a capability the registry marks skips the fresh check.
- **Logs.** `create_app()` attaches one JSON-lines handler at INFO to the `cellscribe` logger (`core/logs.py`): time, level, logger and message, escaped. Token refusals now appear with their reason and never the token. Tagging lines with trace, job and workspace IDs (07 §15) comes with the tracing work.

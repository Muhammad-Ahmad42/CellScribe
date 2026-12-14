# Batch 4.3 · security review · 10 Dec 2026

By the `security-reviewer` (Opus 5.5), read-only, on its own throwaway stack (compose project `cs-review43`, random credentials, torn down): the bootstrap and migrations to `p3_26`, the API with ADR 0030's development values, real tokens from Keycloak's browser flow with PKCE for 8 people (one with a one-time code), two organisations and three workspaces. Probe scripts: `/tmp/claude-1000/s/484919492557/scratchpad/review43/probes/`.

**First verdict: fail, 10 open findings (0 critical, 0 high, 1 medium, 9 low). After the fixes: 0 open in 4.3; L8's verifier and L9 are carried (see the fix record).** Nothing let a person reach another workspace or organisation, forge a token, or use a token from another client or realm.

| # | Level | Finding | Outcome |
| --- | --- | --- | --- |
| M1 | Medium | The fresh two-step check never sees a second factor: the realm's one-time-code step carries no reference value, so an OTP sign-in gives `amr` `["pwd"]` like a password sign-in. It fails closed today, but setting `acr` "1" as a two-step value would let any password sign-in through | **Fixed**, checked |
| L1 | Low | A token header whose `alg` is a list or an object gives a 500 with a traceback; the `alg` text reaches the log with its line breaks | **Fixed**, checked |
| L2 | Low | A malformed key-set entry raises errors the cache does not catch: requests fail and the whole set stops refreshing | **Fixed**, checked |
| L3 | Low | Field-app tokens are issued silently from the web sign-in session and accepted on every route; any app that registers the field app's scheme could get them | **Fixed** in the realm, proven live |
| L4 | Low | Keycloak's built-in `admin-cli` still takes password grants in the realm: password guessing and account lockout outside the browser flow | **Fixed** in the realm, proven live |
| L5 | Low | B102's helper has no caller: the raw `email_verified` is stored | **Fixed**, checked |
| L6 | Low | The pool reset leaves `SET ROLE`, temporary tables, session advisory locks and `LISTEN` on the connection | **Fixed**, checked |
| L7 | Low | The start-up login check names only `cs_owner` and `cs_definer`, not any role with superuser or BYPASSRLS or the server-file roles | **Fixed**, checked |
| L8 | Low | Keycloak's database password goes in plain text in its init script; the `cellscribe` database still lets PUBLIC connect, so the `keycloak` login reads function sources and names | Revoke **fixed**; the verifier is B113, 8.1 |
| L9 | Low | `workspace_zone.set_by` accepts any person, and a made-up ID shows whether a user exists | B117, with the J6 route (5.8) |

## Verdicts on the builders' proposals

- Lifetimes (300 s tokens, 30 min idle, 12 h sessions, 24 h verify and 1 h reset links): accept.
- Refresh-token rotation off: accept for now; turn it on with reuse 0 before the session wiring ships (6.1).
- Common-password list at release: accept, with its licence recorded (B110).
- Invited accounts through a service account: accept, limited to creating users with required actions, never setting passwords (B111).
- Keycloak events on with admin representations off; the quick-login check kept: accept.
- The `acr` question (ADR 0030, question 1): reject `acr` values; use `amr` with the one-time-code reference value (M1).
- The picked values (leeway, cache, limits): accept.
- Error mapping: accept `42501` → 403 with no detail and `55P03`, `40001`, `40P01` → 503 with `Retry-After: 1`; also map `25P03`, `25P04`, `57014` and lost connections to 503.
- Fresh check declared per route: accept, with a test that fails when a write route under a marked capability skips it.
- Refusing `cs_definer` at start-up: keep, widened as in L7.
- Withholding later-release capabilities: accept. Timeouts: accept.

## What held

Algorithm attacks (`none`, HS256 with the public key, PS256, RS/ES mismatch); header tricks (`jku`, `x5u`, embedded `jwk`, `b64`, `crit`, odd `kid`, deep or array headers); issuer, audience as a string or a list, `azp`, `sub`, `email`, time claims and leeway; a string `email_verified`; ID, refresh, `admin-cli` and account-console tokens refused; 50 random key IDs caused one fetch. Every non-member case answered 404 with the same timing as a random ID; release 404 before capability 403; `required_roles` to members only. `/v1/me` leaked nothing in 8 cases. Problem answers, headers, docs off and forwarder trust as designed. Exact redirects, S256 required, every other grant refused, no roles in tokens, the issuer pinned against forged host headers, the secret from the environment, OTP enforced and counted by the lockout. The email theme escapes the address and leaves template text inert. `workspace_zone`'s row-level security and audit; `FOR NO KEY UPDATE` still serialises every pair the 4.2 review relied on. No advisories against the new packages; all licences allowed. CI holds dummy values only.

## Fix record

The `backend-builder` (Opus 5.5) fixed M1 and L1 to L8's revoke on 10 Dec 2026, plus the extra 503 mappings, a test that fails when a write route under a marked capability skips the fresh check, JSON log lines for refused tokens (no token in them) and numeric time claims (PyJWT had taken `exp` as a numeric string). No migration and no package were added. The main thread reran every check and read the token, pool, login and fresh-check code.

| # | Proof |
| --- | --- |
| M1 | The realm's one-time-code step carries `otp`; `IdentitySettings` refuses `acr` "0" and "1". Live: an OTP sign-in gave `amr` `["pwd","otp"]` and passed (200); a password sign-in got 403 `mfa-required`; an SSO re-auth gave `acr` "0", `amr` `[]` and the old `auth_time` |
| L1 | `alg`, `kid` and `typ` must be text; the logged reason is quoted. The reviewer's probe now gets 401 where it got 500 |
| L2 | Each bad key entry is skipped and the good one kept; parsing and refresh failures never reach a request. All five of the reviewer's cases now refused cleanly |
| L3 | The field client is disabled and out of the development client list. Live: its authorization request got 400, also with a web SSO cookie |
| L4 | `admin-cli` has every grant off. Live: 7 password grants refused with `unauthorized_client`; the lockout count stayed at 0 |
| L5 | The stored `email_verified` comes from the invitation-trust helper; the `identity_provider` mapper is on both clients |
| L6 | The reset also runs `RESET ROLE`, `DISCARD TEMP`, `UNLISTEN *` and unlocks advisory locks; the test fails against the old reset |
| L7 | Any superuser or BYPASSRLS role, and the server-file roles, refused at start-up |
| L8 | PUBLIC has no CONNECT or TEMPORARY on the database. Live: the `keycloak` login is refused there and still reaches its own database |

Checks after the fixes: ruff, format and strict mypy clean (185 files); 165 unit and 166 database tests pass; 517 email tests pass; rule checks 8255 files, 0 problems. No second review was run: the fixes are small, each has a test or a live proof, and the main thread reviewed the code.

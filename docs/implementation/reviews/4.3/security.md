# Batch 4.3 · security review · 10 Dec 2026

By the `security-reviewer` (Opus 5.5), read-only, on its own throwaway stack (compose project `cs-review43`, random credentials, torn down): the bootstrap and migrations to `p3_26`, the API with ADR 0030's development values, real tokens from Keycloak's browser flow with PKCE for 8 people (one with a one-time code), two organisations and three workspaces. Probe scripts: `/tmp/claude-1000/s/484919492557/scratchpad/review43/probes/`.

**First verdict: fail, 10 open findings (0 critical, 0 high, 1 medium, 9 low).** Nothing let a person reach another workspace or organisation, forge a token, or use a token from another client or realm.

| # | Level | Finding | Outcome |
| --- | --- | --- | --- |
| M1 | Medium | The fresh two-step check never sees a second factor: the realm's one-time-code step carries no reference value, so an OTP sign-in gives `amr` `["pwd"]` like a password sign-in. It fails closed today, but setting `acr` "1" as a two-step value would let any password sign-in through | Open, fix in 4.3 |
| L1 | Low | A token header whose `alg` is a list or an object gives a 500 with a traceback; the `alg` text reaches the log with its line breaks | Open, fix in 4.3 |
| L2 | Low | A malformed key-set entry raises errors the cache does not catch: requests fail and the whole set stops refreshing | Open, fix in 4.3 |
| L3 | Low | Field-app tokens are issued silently from the web sign-in session and accepted on every route; any app that registers the field app's scheme could get them | Open, fix in 4.3 by configuration |
| L4 | Low | Keycloak's built-in `admin-cli` still takes password grants in the realm: password guessing and account lockout outside the browser flow | Open, fix in 4.3 by configuration |
| L5 | Low | B102's helper has no caller: the raw `email_verified` is stored | Open, fix in 4.3 (must close before B103) |
| L6 | Low | The pool reset leaves `SET ROLE`, temporary tables, session advisory locks and `LISTEN` on the connection | Open, small, fix in 4.3 |
| L7 | Low | The start-up login check names only `cs_owner` and `cs_definer`, not any role with superuser or BYPASSRLS or the server-file roles | Open, small, fix in 4.3 |
| L8 | Low | Keycloak's database password goes in plain text in its init script; the `cellscribe` database still lets PUBLIC connect, so the `keycloak` login reads function sources and names | Revoke in 4.3; the verifier in 8.1 |
| L9 | Low | `workspace_zone.set_by` accepts any person, and a made-up ID shows whether a user exists | Carry to the J6 time-zone route (5.8) |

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

Filled in when the fixes are checked.

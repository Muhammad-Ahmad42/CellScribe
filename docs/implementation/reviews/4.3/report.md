# Batch 4.3 report · sign-in, token checks and capabilities · 10 Dec 2026

**Built, checked and reviewed.** Nothing is committed. Following your instruction of 10 Dec 2026 to work on auto, batch 4.4 starts now without waiting; every decision below is built as recommended and can still be changed.

## 1. What was done

- **Keycloak realm as code** (`infra/keycloak/realm/`): one realm, `cellscribe`, with the issuer pinned; the web client (confidential, PKCE, exact redirects, secret from the environment); the field client defined but disabled until the field batch; `admin-cli` closed; no roles in tokens; an audience mapper and `amr` with password and one-time-code references; P45's password and lockout rules; email verification, no self-registration. Keycloak keeps its data in its own PostgreSQL database and role (P277).
- **Email theme for M2 and M3** generated from `packages/emails` into Keycloak's template language, with a drift check in the package tests (B22). Proven by Keycloak sending both to Mailpit with the CellScribe frame and the "24 hours" and "60 minutes" wording.
- **Token checks** (`apps/api/src/cellscribe/core/identity/`): RS256 and ES256 only, the pinned issuer, audience, client, times with leeway, a size limit, a key set cache that refetches once on an unknown key and survives a short Keycloak outage. Every refusal is the same 401.
- **Access** (`core/access/`): the user is created on first sign-in; a workspace route reads the membership first, so a non-member, a deactivated person or an unknown workspace gets 404; the work runs under the workspace taken from the membership.
- **Capability registry** (`core/authz/`): the contract's names, grants matching the web's, 403 with `required_roles` for members only, release flags giving 404, and the fresh two-step check for role changes, sign-in settings and support grants.
- **`GET /v1/me`** (`modules/admin/`): the person, their organisations and current workspaces with capabilities, flags and start route. Proven against the real realm with a token from the browser flow.
- **Errors and hardening:** every database error code mapped (503 with `Retry-After` for lock, serialisation and connection failures), no detail on 5xx, capped validation errors, `nosniff`, `no-store`, no `server` header, trace IDs trusted only from listed forwarders, JSON log lines for refused tokens.
- **Database:** `core.workspace_zone` (P287), per-login timeouts and lighter locks (B105), `set_support_user` answers 404 for an unknown person (B107), the pool reset and start-up login check (B100), PUBLIC's CONNECT revoked.
- **Packages** (approved 10 Dec 2026): `pyjwt[crypto]` 2.15.1 (MIT, with cryptography 51.0.1, Apache-2.0 or BSD) and `httpx2` 2.18.1 (BSD) moved to runtime. No advisories against them.
- **Found on the way:** 75 email snapshot tests had been failing since the 8 Dec colour cleanup; regenerated after checking that only four colour values differed.
- **Security review:** failed first with 1 medium and 9 low findings; all fixed in 4.3 except two carried ones (`security.md`).

## 2. Evidence

- `apps/api`: ruff, format and strict mypy clean (185 files); 165 unit and 166 database tests pass, 0 fail.
- `packages/emails`: 517 tests pass, including the theme's drift check.
- Rule checks: 8255 files, 0 problems.
- Live runs on throwaway stacks, all torn down: the realm imports and the issuer stays pinned against forged host headers; M2 and M3 reach Mailpit; `/v1/me` answers 200 for a member, 401 without a token or with a changed signature, an empty list for a person with no membership, 404 for a non-member's workspace; an OTP sign-in passes the fresh check and a password sign-in does not; the field client and `admin-cli` password grants are refused.
- Records: ADR 0029 (realm and theme), ADR 0030 (token checks, capabilities, `/v1/me`), `reviews/4.3/security.md`.

## 3. Decisions (built as recommended; say if you want one changed)

| Decision | Options | Built |
| --- | --- | --- |
| Second factor for sensitive actions | (a) `amr` with the one-time-code reference; (b) `acr` levels | (a); `acr` "0" and "1" are refused as second-factor values |
| Token and session lifetimes | (a) 300 s access tokens, 30 min idle, 12 h sessions, 24 h verify and 1 h reset links; (b) 900 s tokens | (a) |
| Refresh-token rotation | (a) off now, on with reuse 0 before the session wiring (B115); (b) on now | (a) |
| Common-password list | (a) a public list with its licence at release (B110); (b) none | (a) |
| Accounts for invited people | (a) the API creates the Keycloak user through a narrow admin client, never setting passwords (B111); (b) an invitation-aware sign-up page | (a) |
| Keycloak events | (a) login events 30 days, admin events on without representations; (b) off | (a) |
| `Auto-Submitted` on M2 and M3 | (a) accept that Keycloak cannot add it; (b) a custom mail sender | (a) |
| Mail settings per install | (a) placeholders for SMTP host, port, sender and TLS in the realm file; (b) fixed values | (a) |
| First and last name required by Keycloak | Decide with A2's live wiring (6.1) | Left as Keycloak's default |
| Values the specs did not give | 30 s leeway, 300 s key cache, 30 s refetch limit, 10 min stale grace, 3 s timeout, 8 KiB tokens, 20 field errors | Kept |
| Database errors | (a) `42501` → 403 with no detail; lock, serialisation and connection failures → 503 with `Retry-After: 1`; (b) all 500 | (a) |
| Fresh check | (a) declared per route, with a test that fails when a marked write route skips it; (b) per capability | (a); a start-up check follows in Phase 5 (B116) |
| Start-up login check | Refuses superuser, BYPASSRLS, `cs_owner`, `cs_definer`, any role with those powers and the server-file roles | Built |
| Later-release capabilities | (a) withheld, as the web presets do; (b) shown | (a) |
| Per-login timeouts | `cs_app` 10 s idle and 120 s per transaction; support 10 s and 60 s; scheduler 30 s and 300 s; operator 60 s and 900 s; migrator 60 s and none | Kept; long work commits in chunks |
| Start route | (a) the web mock's rule copied to the API; (b) data in the registry | (a) until the field pages exist |
| `support_grants[]` and the ETag on `/v1/me` | The contract has neither yet | B108 and B109, in 5.8 |
| Log format | (a) JSON lines, tags added with tracing; (b) plain text | (a) |

## 4. Problems found in the sources or the reference

- 07 §6 asks `/v1/me` for `support_grants[]`, which the contract's `Me` schema lacks (B108); the contract lists an ETag that `core.app_user` cannot yet produce (B109).
- Keycloak cannot meet two parts of P45 and A7 until the login theme: "sign out other devices" is unticked by default, and a locked account sees "Invalid username or password" (B112).
- Keycloak keeps earlier verify and reset links valid after a resend (M2-Q5, M3-Q5); the specs' other link rules hold.
- The 8 Dec colour cleanup left the email snapshots stale; nothing caught it because no browser or email test ran then.

## 5. Next step

**Batch 4.4**, started now: the job worker and scheduler, the live event stream with replay, file storage with signed links, idempotency and ETags (10b §1), with B94, B99, B103, B104, B106 and B114. Two runs, one after the other; about 1 to 2 days of work.

## 6. Files created or changed

- `infra/`: `keycloak/realm/cellscribe-realm.json`, `keycloak/themes/cellscribe/email/` (generated), `postgres/initdb/10-keycloak.sh`, `compose.yaml`, `env.example`
- `packages/emails/`: `src/keycloak/` (five files), `test/keycloak-theme.test.ts`, `test/kit/` (two files), `components/email-header.tsx`, `emails/verify-email.tsx`, `emails/password-reset.tsx`, `package.json`, the ten regenerated snapshots
- `apps/api/`: `pyproject.toml`, `uv.lock`, `CLAUDE.md`; `src/cellscribe/core/identity/`, `core/access/`, `core/authz/`, `core/releases.py`, `core/logs.py`, `core/problems.py`, `core/error_handlers.py`, `core/field_errors.py`, `core/database_errors.py`, `core/http_hardening.py`, `core/config.py`, `core/db/` (`engine.py`, `bootstrap.py`, `pool_reset.py`, `login_check.py`), `modules/admin/`, `main.py`, migrations `p3_24` to `p3_26`, tests (unit and integration)
- `.github/workflows/ci.yml` (two variables in the compose check)
- `docs/implementation/`: ADR 0029, ADR 0030, ADR 0027 and 0028 status lines, `02d` §24, `reviews/4.3/`, `backlog.md` (B22, B100, B102, B107 done; B93 and B105 in part; B108 to B117 new), `PROGRESS.md`
- Removed: `apps/api/src/cellscribe/modules/admin/.gitkeep`; moved out: a stray `apps/api/ids.json` from the 4.2 review

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Realm, theme, token checks, access, registry, `/v1/me`, review fixes | Opus 5.5 (`backend-builder`, five runs) | Main thread reran every check; security review |
| Security review | Opus 5.5 (`security-reviewer`) | Main thread |
| Orchestration, records, this report | Sonnet 5.5 until the model change, then Opus 5.5 (main thread) | Checks rerun |

No Fable consultation.

## Tool directives used

One new: the `#!/bin/sh` line in `infra/postgres/initdb/10-keycloak.sh`, which the shell needs. The other listed directive was already there (`apps/web/src/lib/store/lint-rules.test.ts:1`).

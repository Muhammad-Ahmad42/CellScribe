# ADR 0029 · Keycloak realm as code and the M2 and M3 email theme (batch 4.3, part 1)

- **Status:** proposed with the batch 4.3 part 1 report, 10 Dec 2026.
- **Scope:** the `cellscribe` realm as a JSON import, its compose wiring (its own PostgreSQL database and user, P277; the hostname pin, B93), and the Keycloak email theme for M2 and M3 generated from `packages/emails`, with its drift check (0009 · C15, backlog B22). The API side (token checks, `/v1/me`, capabilities) is ADR 0030.
- **Checked on 10 Dec 2026** against the image of ADR 0027 (`quay.io/keycloak/keycloak:26.8.2`, digest unchanged), with Context7 (Keycloak 26.8.1 docs: realm import and its environment placeholders, hostname v2, session and action-token timeouts, password policies, the AMR mapper, `send-verify-email`) and with the running server's own `/admin/serverinfo` (mapper IDs `oidc-audience-mapper`, `oidc-amr-mapper`, `oidc-acr-mapper`; policy IDs `length`, `maxLength`, `notEmail`, `notUsername`, `passwordBlacklist`).

## Context

P2 and ADR 0005 make Keycloak the sign-in server, with Next.js as a confidential client holding the session. 0007 · B9 keeps one realm for every organisation and gives Keycloak identity and authentication only. P45 sets the account-security values, 0010 the session clocks (idle 30 minutes, longest 12 hours), 06c §5.3 the field app's public PKCE client, and 0009 · C15 has Keycloak send M2 and M3 from a theme generated from the React Email source.

## Decisions

### The realm (`infra/keycloak/realm/cellscribe-realm.json`)

1. **One realm, `cellscribe`,** imported at start (`start-dev --import-realm`, the folder mounted read-only at `/opt/keycloak/data/import`). Keycloak skips the import when the realm exists, so an edit to the file reaches a running stack only after the realm is deleted (or the Keycloak database is dropped).
2. **Issuer pinned:** `KC_HOSTNAME=http://localhost:8180` with `KC_HOSTNAME_STRICT=true`. Proven: with a forged `Host` header the discovery document still names `http://localhost:8180/realms/cellscribe`.
3. **No users and no secrets in the export.** The web client's secret is the placeholder `${CELLSCRIBE_KEYCLOAK_WEB_CLIENT_SECRET}`, resolved by Keycloak from the container's environment at import; compose requires it with `${NAME:?…}`.
4. **`cellscribe-web`:** confidential, client-secret authentication; standard flow only (no implicit, no direct grant, no device or CIBA grant, no service account, no token exchange); PKCE S256 required; exact redirect URIs `http://localhost:3100/auth/callback` and `http://localhost:8088/auth/callback`; post-logout redirects to `/sign-in` on both; no web origins.
5. **`cellscribe-field`:** disabled until the field batch (security review L3, below); when enabled: public, standard flow only, PKCE S256 required, exact redirect URI `cellscribe-field://auth/callback`, no direct grant, no secret, no refresh token (the device token takes over after enrolment, 06c §5.3).
6. **Claims.** Both clients use only the client scopes `basic`, `acr`, `profile` and `email`: no `roles`, `web-origins`, `microprofile-jwt` or `offline_access`, so no role or permission reaches a token (B9). Each client has an audience mapper (`included.custom.audience: cellscribe-api`, access token only) and the AMR mapper. Proven in an access token from each client:

| Claim | Value seen | Source |
| --- | --- | --- |
| `iss` | `http://localhost:8180/realms/cellscribe` | hostname pin |
| `aud` | `"cellscribe-api"` (a string when it is the only audience; the API must accept a string or a list) | audience mapper |
| `azp` | `cellscribe-web` (`cellscribe-field` once that client is enabled) | Keycloak |
| `sub` | the user's stable ID | `basic` |
| `auth_time` | seconds since the epoch | `basic` |
| `acr` | `"1"` after a password sign-in (Keycloak gives `"0"` when only an older SSO cookie vouches) | `acr` |
| `amr` | `["pwd"]` | AMR mapper plus the password step's reference value (decision 7) |
| `email`, `email_verified` | the address, `true` | `email` |
| `name`, `preferred_username`, `given_name`, `family_name` | from the profile; `preferred_username` is the email | `profile` |
| also present | `exp`, `iat`, `jti`, `typ` (`Bearer`), `sid`, `scope` (`openid email profile`) | Keycloak |
| absent | `realm_access`, `resource_access`, `allowed-origins`, `groups` | by design |

7. **`amr` needs a reference value.** Keycloak 26.8 emits `amr` only for authenticator executions that carry one; the default browser flow has none, so the mapper alone gives `[]`. The realm therefore defines its own browser flow, `cellscribe browser` (cookie, identity-provider redirector, then the username-and-password form with the reference `pwd`, then the default conditional one-time-code step), and sets it as the realm's browser flow. Keycloak still creates its other default flows beside it.
8. **Account security (P45).** Password policy `length(12) and maxLength(128) and notEmail and notUsername`, no composition rule, no expiry (proven: 11 and 129 characters and the email are refused; twelve lowercase letters are accepted). Email as the login (`registrationEmailAsUsername`, `loginWithEmailAllowed`), no duplicate emails, email verification required, no self-registration, reset allowed, no "remember me", organisations off. Brute-force protection: 5 failures lock for 15 minutes (`failureFactor` 5, wait increment and maximum wait 900 s, strategy `MULTIPLE`), the count resets after 12 hours (`maxDeltaTimeSeconds` 43200), never permanently. Proven: after 5 wrong passwords Keycloak reports the user locked (`disabled: true`, one temporary lockout) and refuses the right password.
9. **Lifetimes.** Access token 300 s. SSO idle 1,800 s and longest 43,200 s, the same as the web tier's clocks (0010), so Keycloak never ends a session the web tier still holds. Verify link 86,400 s and reset link 3,600 s through the per-action overrides (`actionTokenGeneratedByUserLifespan.verify-email` and `.reset-credentials`); the general user-action lifespan stays 300 s and the admin one 43,200 s (Keycloak's defaults).
10. **Mail:** `mailpit:1025` on the compose network, no TLS or login (development only), from "CellScribe" `notifications@mail.cellscribe.example` (05c §4, the fixtures' address), no Reply-To. `emailTheme` is `cellscribe`.
11. **Events:** login events kept 30 days and admin events on, without representations (**proposed**, below).
12. **No login theme in this batch.** A1 to A7 still show Keycloak's own pages with the realm's display name; the Keycloakify theme of P2 is later work.

### Compose (`infra/compose.yaml`, `infra/env.example`, `infra/postgres/initdb/10-keycloak.sh`)

13. Keycloak uses PostgreSQL: database `keycloak`, login role `keycloak`, password from `CELLSCRIBE_KEYCLOAK_DB_PASSWORD`. The postgres service runs `10-keycloak.sh` from `/docker-entrypoint-initdb.d` on its first start. The script reads the password with psql's `\getenv`, so it appears in no command line, creates the role and the database only when they are missing, and revokes PUBLIC's rights on the new database. Keycloak waits for PostgreSQL to report healthy. Its dev-file volume `keycloak-data` is gone.
14. New variables, names only in `env.example` and given as `ci` in the CI job's compose config check: `CELLSCRIBE_KEYCLOAK_DB_PASSWORD`, `CELLSCRIBE_KEYCLOAK_WEB_CLIENT_SECRET`. Ports, digests, hardening and the health check are unchanged.

### The email theme (`infra/keycloak/themes/cellscribe/email/`)

15. **Generated, not written.** `src/keycloak/` in `packages/emails` builds the theme. The test kit renders M2 and M3 with every message replaced by a token as long as its English text and the link replaced by a sentinel, with the header's mark turned off. It then turns each token into a `msg()` call and the sentinel into `${link}`. The token length keeps the preheader's padding identical to React's. `pnpm run theme:keycloak` writes the files through Vitest's file snapshots (`--update`). This needs no new dependency: Node cannot run the `.tsx` templates on its own.
16. **Files:** `theme.properties` (`parent=base`, `locales=en`), `messages/messages_en.properties`, and `html/` and `text/` copies of `email-verification.ftl` and `password-reset.ftl`. Every other email (`executeActions`, `email-update-confirmation` and the rest) comes from the base theme.
17. **Placeholders:** the link is `${link}`; the address is `user.email`; the lifetime is `linkExpiration` in minutes, which M2 turns into hours (`(linkExpiration / 60)?round?c`) and M3 uses as is, so the copy reads "24 hours" and "60 minutes" as M2-Q3 and M3-Q2 recommend. The subject uses Keycloak's own keys (`emailVerificationSubject`, `passwordResetSubject`). The other copy uses `cellscribe…` keys taken from `messages/en.json`, with numbered placeholders and doubled apostrophes (Java MessageFormat).
18. **Escaping:** HTML templates declare `output_format="HTML"`, so every `msg()` value and the link are escaped; nothing uses `no_esc`. The generator refuses a render that already holds template syntax.
19. **Brand as text only** (0010 · E-A3): `EmailHeader` gained an optional `hasLogo` for its `cellscribe` variant. M2 and M3 pass it through, it defaults to the logo, and their previews and snapshots are unchanged.
20. **Drift check:** `test/keycloak-theme.test.ts` (part of `pnpm run test`, so CI's web job runs it; also `pnpm run theme:keycloak:check`). It fails when a committed file differs from the regeneration (proven by a hand edit). It also fills the templates from the bundle with the fixtures' values and compares the result with React's render: equal, apart from the apostrophe's entity (`&#x27;` from React, `&#39;` from FTL).

## What Keycloak cannot do (26.8.2)

- **`Auto-Submitted` header:** the SMTP settings take no custom headers, so M2 and M3 go without it (05c §4 asks for it). It would need a custom email sender provider.
- **Common-password check without a file:** `passwordBlacklist` exists but needs a list placed in `data/password-blacklists/`; Keycloak ships none. Not set (proposal 1).
- **Earlier links stay valid:** after a resend, an earlier verify link still verifies, and after a second reset request the first reset link still opens the form (M2-Q5, M3-Q5). Each works once, until it expires.
- **The admin endpoint's own lifetime:** `PUT /users/{id}/send-verify-email` uses the admin lifespan (12 hours) unless the call passes `lifespan`. The email then truthfully says "12 hours". M2 sent by the sign-in step says "24 hours", and so does the admin call with `lifespan=86400`.
- **`execute-actions-email`** sends `executeActions.ftl` ("Update Your Account") from the base theme, not M2 or M3; nothing in the product uses it.
- **"Sign out other devices":** Keycloak's update-password page shows it unchecked by default. Saving with it ticked ended the other session (proven), but a person who leaves it unticked keeps their other sessions, against P45. It is fixed only by the login theme (M3-Q3: kept on and hidden).
- **A7's "locked" message:** while a lockout lasts, Keycloak's default page says "Invalid username or password." even for the right password. It cannot tell the person they are locked without the login theme.
- **The logo:** Keycloak cannot attach an inline image, so M2 and M3 carry the name as text (E-A3 already said so).

What Keycloak does as the specs want: a scanner that opens the M2 link without the person's browser session gets a "Confirm validity of e-mail address" page and verifies nothing (proven, M2-Q4). Opening the M3 link only shows the form; the link is spent when the form is saved, and opening it afterwards gives "Action expired" (proven, M3-Q5). A reset request for an unknown address sends nothing and shows the same page (proven, M3 criterion 9).

## Proposals for the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | Common passwords (P45) | (a) Ship a public list of common passwords (needs a download and its licence) as a `.bloom` file under `infra/keycloak/password-blacklists/`. (b) Check against a breach service from the login theme. (c) Leave it off in development | (a), in the release work, with the list's licence recorded |
| 2 | How invited people get a Keycloak account while self-registration is off | (a) The API creates the user through Keycloak's admin API (a service-account client limited to managing users) when an invitation is accepted. (b) An invitation-aware registration flow in the login theme | (a), decided with A2's live wiring |
| 3 | Access token lifetime | 300 s (picked; Keycloak's default) or 900 s | 300 s: the web tier renews it |
| 4 | Refresh-token rotation (`revokeRefreshToken`) | off (picked) or on with reuse 0 | Off until the web tier's renewal is single-flight; then on |
| 5 | Web redirect and sign-out paths | `/auth/callback` and `/sign-in` (picked) or others chosen with the session work | Keep them; the session work adopts them |
| 6 | The field app's redirect | `cellscribe-field://auth/callback` (picked) until P93 fixes the scheme | Keep until P93 |
| 7 | Keycloak events | Login events for 30 days and admin events (picked), or off | On |
| 8 | Quick-login check (two failures within 1 s lock for 60 s; Keycloak's default, kept) | Keep or turn off | Keep, and give A7 the same "locked" wording |
| 9 | The "sign out other devices" box (M3-Q3) | Keep it on and hidden in the login theme, or a custom required action | The login theme |
| 10 | `Auto-Submitted` on M2 and M3 | Accept its absence, or write a custom sender provider | Accept it |
| 11 | Sender and SMTP per install | Placeholders for host, port, from address and TLS in the realm file, or set per install in the admin console | Placeholders, when the self-hosted bundle is built |
| 12 | The user profile's first and last name (Keycloak requires both by default) | Keep them, or make them optional and keep A2's single display name in the API | Decide with A2's live wiring |

## Consequences

- **Proven on 10 Dec 2026** with a throwaway copy of the compose setup (project `cellscribe-kccheck`, random credentials in a scratch file, everything removed afterwards):
  - The init script created the role and the database, the realm imported, and Keycloak became healthy.
  - The import holds no users, and the web client's secret equals the environment's.
  - The direct grant, an unregistered redirect URI and `plain` PKCE were each refused.
  - Mailpit received M2 (sign-in step and admin call) and M3 (reset flow) in the CellScribe frame, from "CellScribe", with no image. Their text matches the specs' plain-text parts apart from the link.
- **An existing stack needs a step:** the init script runs only on an empty PostgreSQL volume. On a volume made in 4.1 or 4.2, run `docker compose exec postgres /docker-entrypoint-initdb.d/10-keycloak.sh` once before starting Keycloak. The old `keycloak-data` volume can then be removed.
- **Editing the copy** of M2 or M3 in `messages/en.json`, or their components, now also needs `pnpm run theme:keycloak` in `packages/emails`, or CI fails.
- The `keycloak` role can still connect to the `cellscribe` database through PUBLIC's default `CONNECT`, with no table rights. Revoking PUBLIC's `CONNECT` there belongs to the database roles of ADR 0028. (Done by the security review fixes below.)

## Security review fixes (10 Dec 2026)

From `reviews/4.3/security.md`. An edit to the realm file reaches a running stack only after the realm is deleted (decision 1).

- **M1, the one-time code in `amr`.** The `auth-otp-form` step of `cellscribe conditional second factor` now has the authenticator config `cellscribe one-time code reference` with `default.reference.value` `otp`, beside the password step's `pwd`. An OTP sign-in gives `amr` `["pwd", "otp"]`; a password sign-in still gives `["pwd"]`. The API reads the second factor from `amr` and lists no `acr` values (ADR 0030). **A later WebAuthn step must carry the reference value `hwk`**, or the fresh check will not see it.
- **L3, the field client.** `cellscribe-field` is disabled (`enabled: false`) and left out of the API's development client list until the field batch. Proven: its authorization request is refused (400), also for a browser that holds a web SSO cookie. The field batch must, before turning it on:
  - issue field tokens only on the enrolment route, and refuse them on every other API route (the device token takes over, 06c §5.3);
  - ask the person again: `prompt=login` (or a consent step) so a token is never issued silently from the web session;
  - replace the custom scheme with a claimed https redirect (an app link or universal link) per P93, so another app cannot take the code.
- **L4, `admin-cli`.** The realm file now defines Keycloak's built-in `admin-cli` client with every grant off (`directAccessGrantsEnabled: false`, standard flow off, public, no full scope). Proven: a password grant through it answers 400 `unauthorized_client`, and seven such attempts (one right password, six wrong) left the person's brute-force count at 0. The master realm's own `admin-cli`, used to administer Keycloak, is unchanged.
- **L5, the `identity_provider` claim.** `cellscribe-web` (and the disabled field client's definition) has a user-session-note mapper `identity provider` that puts Keycloak's `identity_provider` note into the access token. A local sign-in has no note, so the claim is absent (proven); a brokered sign-in will carry its alias, which B102's rule checks against the platform list.
- **L8, part.** The CellScribe bootstrap revokes PUBLIC's `CONNECT` and `TEMPORARY` on its database (ADR 0030). Proven: the `keycloak` login gets "permission denied for database \"cellscribe\"" and still reaches its own database. **The plaintext password in `infra/postgres/initdb/10-keycloak.sh` (`CREATE ROLE … PASSWORD %L`) stays until 8.1**, which replaces it with a SCRAM verifier made outside the server.

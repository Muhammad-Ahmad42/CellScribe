# ADR 0005 · The session lives in the web tier

- **Status:** accepted on recommendation with the user's "go" on 19 Nov 2026 (decision P23). The master prompt recommended this pattern and asked for it to be confirmed in Phase 1 (section 4, Identity).
- **Touches:** decision P2 (sign-in pages served by Keycloak) in `02-conflicts-and-decisions.md`.

## Context

The sources describe a browser app that sends OIDC bearer tokens from Keycloak straight to the API (Database and Interface Design · API design · Conventions). With Next.js in front, the tokens can stay on the server.

## Decision

1. **Sign-in** is the OIDC authorisation code flow between Next.js, as a confidential client, and Keycloak. Keycloak serves the sign-in pages.
2. **The session** is an encrypted cookie set by Next.js: httpOnly, Secure, SameSite=Lax. It holds the tokens. No script in the browser can read it, and no token reaches the browser.
3. **API calls.** The browser calls only its own origin. A route handler in Next.js forwards each call to FastAPI with the access token as a bearer, and renews the token when it is close to expiry. Axios is set up with this same-origin base address.
4. **Live updates.** The Server-Sent Events stream goes through the same forwarder.
5. **Enforcement stays in the API.** FastAPI verifies the token on every call. The path only names the workspace: the API accepts it when the token's subject is a member, and sets the row-level-security value from that membership, never from unchecked request input (Architecture · Runtime services; Database and Interface Design · Tenant isolation). The web tier decides nothing.
6. **Forged requests.** Calls that change state are accepted by the forwarder only from the same site, with an origin check. Tightened in batch 2.5 (ADR 0014, decision 13): the same origin, with the fixed request header `X-CellScribe-Request: 1` that the app's one Axios instance sends; a call without it, or from another origin, is refused.
7. **Other clients** do not use the web tier: the field app (device token bound to a user), integration keys and the MCP server call the API directly.
8. **Session end.** The forwarder knows when the session expires, so the app can warn (O14) and show Session expired (A6). A lost session returns 401, which the Axios interceptor turns into the same state. Typed input is kept in the browser.

## Options weighed

| Option | For | Against |
| --- | --- | --- |
| Tokens in the browser, as the source drew it | Simplest; the API is the only server | Any script on the page can read the tokens |
| Session in the web tier (chosen) | Tokens never reach the browser; one origin; fits Next.js | Next.js holds session code and a client secret |
| Session set by the API itself | Next.js stays thinner | The API takes on browser concerns, and both must share a site |

## What this is not

Holding a session and forwarding calls is plumbing. It adds no business rule to the web tier, so ADR 0003 still holds.

## Open points

- The OIDC client library for Next.js: `openid-client`, approved at step 2.1 (P130, ADR 0011); its version is pinned when the session is wired to Keycloak.
- Where the cookie encryption key and the client secret live in the self-hosted bundle.
- Phase 3 runs on mock services with no Keycloak: a mock session service supplies the signed-in person, and the development toolbar picks the role.

## Consequences

- The self-hosted bundle gives the web container a Keycloak client secret.
- The forwarder must pass through `Idempotency-Key`, `If-Match`, `ETag`, `Retry-After` and problem+json bodies unchanged.
- Rate limits in the API see the forwarder's address unless the caller's address is passed on in a trusted header.

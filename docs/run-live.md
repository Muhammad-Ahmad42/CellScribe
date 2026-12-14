# Running CellScribe on the live API

For engineers who start the stack. The web app signs in through Keycloak and talks to the FastAPI service; nothing is mocked. Run every command from the repository root unless it says otherwise.

## What runs where

| Part | Address | Started with |
| --- | --- | --- |
| PostgreSQL | 127.0.0.1:55440 | compose |
| Keycloak | http://localhost:8180 | compose |
| Mailpit (Keycloak's mail) | http://localhost:8025 | compose |
| API | http://127.0.0.1:8000 | uvicorn |
| Worker and scheduler | none | Python processes |
| Web app | http://localhost:3100 | `next dev` |

Open the web app as `http://localhost:3100`, not `127.0.0.1`: the Keycloak client accepts the redirect `http://localhost:3100/auth/callback`, and the session cookie belongs to the host you browse.

## 1. Settings

Copy `infra/env.example` to `infra/.env` and fill in every name; the file is never committed. Export the same values in each shell that starts a part (`set -a; . infra/.env; set +a`). Values that must agree:

- `CELLSCRIBE_OIDC_CLIENT_SECRET` (web) equals `CELLSCRIBE_KEYCLOAK_WEB_CLIENT_SECRET` (Keycloak's `cellscribe-web` client).
- `CELLSCRIBE_OIDC_ISSUER` is `http://localhost:8180/realms/cellscribe`; the API and the web app use the same value. `CELLSCRIBE_OIDC_CLIENTS` is `cellscribe-web`.
- `CELLSCRIBE_API_URL` is `http://127.0.0.1:8000` (server only, never sent to the browser).
- `CELLSCRIBE_PUBLIC_URL` is `http://localhost:3100`.
- `CELLSCRIBE_SESSION_SECRET` is at least 32 random characters; it encrypts the session cookie.
- `CELLSCRIBE_DEV_USER_PASSWORD` is the password of the seeded sign-in users, at least 12 characters.
- Development values for the other `CELLSCRIBE_OIDC_*` names are in ADR 0030; the storage, scanner, hook, upload and gate names are listed in `apps/api/CLAUDE.md`.

### Settings for AI notes, mail and administration

- **AI notes (Gemini).** Set `CELLSCRIBE_MODEL_MODE=gemini`, your key in `CELLSCRIBE_MODEL_API_KEY`, the model in `CELLSCRIBE_MODEL_PRIMARY` (for example `gemini-2.5-flash-lite`), its price per million tokens in `CELLSCRIBE_MODEL_PRICES` (for example `{"gemini-2.5-flash-lite": {"input": "0.10", "output": "0.40"}}`), `CELLSCRIBE_AI_CURRENCY=USD` and a daily budget in `CELLSCRIBE_AI_DAILY_BUDGET`. Without these, each note uses the fixed template and the facts table; nothing else changes.
- **Mail.** For Mailpit, set `CELLSCRIBE_MAIL_HOST=127.0.0.1`, `CELLSCRIBE_MAIL_PORT=1025`, `CELLSCRIBE_MAIL_SECURITY=none`, a sender in `CELLSCRIBE_MAIL_FROM`, and `CELLSCRIBE_WEB_ADDRESS=http://localhost:3100`. Sent reports, alerts and agent replies appear at `http://localhost:8025`.
- **Scanner.** The API and the worker need the three `CELLSCRIBE_SCANNER_*` names. With `--profile scan`, ClamAV listens on `127.0.0.1:3310`.
- **Keycloak sync.** Set `CELLSCRIBE_KEYCLOAK_SYNC_CLIENT_ID=cellscribe-identity-sync`, a long random `CELLSCRIBE_KEYCLOAK_SYNC_CLIENT_SECRET` and `CELLSCRIBE_KEYCLOAK_ADMIN_URL=http://localhost:8180`. Compose refuses to start Keycloak without the secret. Keycloak imports the realm only when it is missing, so an existing Keycloak needs the `cellscribe-identity-sync` client added once, or a fresh Keycloak volume.
- **Creating workspaces.** Set `CELLSCRIBE_MAILBOX_DOMAIN` (the hosted mailbox domain) and `CELLSCRIBE_DATA_REGION`.

## 2. Compose

```
cd infra && docker compose up -d postgres keycloak mailpit
```

Wait until Keycloak is healthy (`docker compose ps`, about a minute and a half). It imports `infra/keycloak/realm/cellscribe-realm.json`, which holds the `cellscribe-web` client (authorization code with PKCE, redirect `/auth/callback`). Add `--profile scan` if you want ClamAV for uploads.

## 3. Database: bootstrap, migrations, seed

From `apps/api`, with the settings exported (details in `apps/api/CLAUDE.md`):

```
uv sync
PYTHONPATH=src uv run python -m cellscribe.core.db.bootstrap
uv run alembic upgrade head
PYTHONPATH=src uv run python -m cellscribe.seed
```

The bootstrap runs once per database. The seed needs `CELLSCRIBE_ENVIRONMENT=development`, and a second run adds nothing.

## 4. Sign-in users

The seed creates four people, each with a placeholder identity `seed:<id>` and no password. Keycloak has no users until you add them. From the repository root:

```
node scripts/dev/keycloak-seed-users.mjs
```

It creates one Keycloak user per seeded person (email as the user name, the person's id as the Keycloak user id, email verified, password `CELLSCRIBE_DEV_USER_PASSWORD`). It also needs `CELLSCRIBE_KEYCLOAK_ADMIN_USER` and `CELLSCRIBE_KEYCLOAK_ADMIN_PASSWORD`. The seed writes each person's id as their sign-in subject, so the Keycloak user and the seeded account match with no further step.

A database seeded before 14 Dec 2026 still holds the old `seed:` subjects. Fix it once:

```
cd infra && docker compose exec -T postgres psql -U "$CELLSCRIBE_POSTGRES_USER" -d cellscribe \
  -c "UPDATE core.app_user SET idp_subject = id::text WHERE idp_subject LIKE 'seed:%'"
```

| Sign in as | Where |
| --- | --- |
| `layla.haddad@example.com` | workspace admin in the first workspace and administrator of the organisation. Start here. |
| `muhammad.aziz@example.com` | manager in the first workspace, viewer in the second |
| `bilal.ahmed@example.com` | manager in the first workspace |
| `sami.rahman@example.com` | workspace admin in the second workspace |

The password is the value you set in `CELLSCRIBE_DEV_USER_PASSWORD`.

## 5. API, worker and scheduler

Three shells, each in `apps/api` with the settings exported:

```
CELLSCRIBE_ENVIRONMENT=development CELLSCRIBE_API_DOCS=true \
  uv run uvicorn --factory cellscribe.main:create_app --app-dir src --host 127.0.0.1 --port 8000 \
  --no-server-header --no-proxy-headers
PYTHONPATH=src uv run python -m cellscribe.worker
PYTHONPATH=src uv run python -m cellscribe.scheduler
```

`http://127.0.0.1:8000/v1/me` answers 401 without a token; that is correct.

## 6. Web app

From `apps/web`:

```
NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=live pnpm run dev
```

Open `http://localhost:3100/sign-in`, type the email and any password, and press Sign in. The page sends you to Keycloak, where you type the real password; the email goes along as a hint. After sign-in you return to the page you asked for. Leaving `NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE` unset in production, or setting it to `mock`, keeps the demo build.

## 7. Field app

The field app (`apps/field`) talks to the API itself, with no web tier between. It signs in with the Keycloak client `cellscribe-field` (public, PKCE S256, no secret, no refresh token, 10-minute access token) and then uses its own device token.

API settings, beside those in section 1:

- `CELLSCRIBE_FIELD_CLIENT_ID=cellscribe-field`, with `CELLSCRIBE_FIELD_SERVER_NAME` and `CELLSCRIBE_FIELD_MIN_APP_VERSION` (for example `1.0.0`). Without them `GET /v1/public/field-config` answers 404.
- `CELLSCRIBE_OIDC_CLIENTS=cellscribe-web,cellscribe-field`, so the API takes the field client's tokens.

Keycloak imports the realm only when it starts on an empty database. A running Keycloak needs the client once: in the admin console, realm `cellscribe`, enable the client `cellscribe-field` (or import it from `infra/keycloak/realm/cellscribe-realm.json`). Its redirect URIs are `cellscribe-field://auth/callback`, and Expo's development address `exp://127.0.0.1:8081/--/auth/callback` (add yours if Metro runs on another address).

On an Android emulator, let it reach your machine's API and Keycloak at `localhost`, then build and start the app:

```
adb reverse tcp:8000 tcp:8000 && adb reverse tcp:8180 tcp:8180
cd apps/field
EXPO_PUBLIC_DATA_SOURCE=live EXPO_PUBLIC_DEFAULT_SERVER=http://localhost:8000 npx expo run:android
```

The seed has no field engineer. As a workspace admin, turn on the `field` flag, give one person the field engineer role, and issue them a one-time code on J16 (Devices). Sign in on the phone as that person, type the code, and the phone enrols. Another role meets "Only field engineers can enrol a phone".

## What the web tier does

- `GET /auth/sign-in`, `GET /auth/callback` and `GET /auth/sign-out` run the code flow with PKCE and end the Keycloak session. They are served by `/api/auth/*` through a rewrite.
- The tokens never reach the browser. They sit in an encrypted, HttpOnly, SameSite=Lax cookie (`cs_session_0` and following parts) and are renewed with the refresh token.
- `/api/v1/**` and `/api/signed-files/**` go to the API with the access token as a bearer. Method, body, query, `If-Match`, `Idempotency-Key`, `Last-Event-ID` and problem+json errors pass through; the event stream and uploads are streamed. Every answer carries `Session-Expires-At` and `Session-Limit-At`.
- `POST /api/session/active` moves the 30-minute idle clock; the 12-hour limit never moves. `POST /api/session/sign-out` ends the session.
- State-changing calls need the `X-CellScribe-Request: 1` header (the web client sends it) or a matching `Origin`.

## If something fails

- 503 from `/api/...` or `/auth/...`: a web setting is missing, or the session secret is under 32 characters.
- Keycloak says "Invalid redirect URI": you browsed another host than `localhost:3100`.
- 409 on `/v1/me` after sign-in: the database was seeded before 14 Dec 2026 and step 4's fix was skipped.
- 401 right after sign-in: the API's `CELLSCRIBE_OIDC_*` values differ from Keycloak's, or the clock is off by more than the leeway.

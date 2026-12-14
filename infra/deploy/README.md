# Deploying CellScribe

For the operator of a SaaS host or a self-hosted install. This is the package only: the images, the production compose files and the self-hosted tarball. Where it runs is not decided yet.

## What is in the package

| Part | Where |
| --- | --- |
| API image (API, worker, scheduler, migrations in one image) | `apps/api/Dockerfile` |
| Web image (Next.js standalone, port 3100) | `apps/web/Dockerfile`, built from the repository root |
| Production stack | `infra/deploy/compose.prod.yaml` and `compose.data.yaml` |
| Edge proxy with automatic TLS | `infra/deploy/proxy/Caddyfile` |
| Variable names | `infra/deploy/stack.example`, `infra/deploy/settings.example` |
| Self-hosted tarball | `node scripts/deploy/package.mjs --version 1.2.3` |
| Licence signing | `scripts/deploy/sign-licence.py` |

The API image starts what its first argument names: `api` (default), `worker`, `scheduler`, `bootstrap`, `migrate` (Alembic only) or `prepare` (bootstrap, then migrate). Every container runs as user 10001, drops all capabilities, forbids new privileges and uses a read-only root filesystem (PostgreSQL, the API family, the web app and the proxy; Keycloak and ClamAV write inside their own paths and keep a writable layer).

## Build the images

From the repository root:

```
docker build -t cellscribe-api:1.2.3 apps/api
docker build -f apps/web/Dockerfile -t cellscribe-web:1.2.3 .
```

`NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE` is fixed at build time and defaults to `live`. Pass `--build-arg NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=mock` for a demo image.

## The three files you write

None of the files is committed; write them beside the compose file with mode 0600. Variable names only are listed in the repository.

- `stack.vars`: the names in `stack.example`. Compose reads it for interpolation: the public host names, the version tag, the PostgreSQL and Keycloak secrets, the operator database password (only the migration container receives it), the web session secret and the web client secret.
- `worker-settings`: the names in `worker-settings.example` (the Keycloak sync client id and secret). Only the worker container reads it; the API refuses to start if either variable reaches it. `CELLSCRIBE_WORKER_SETTINGS_FILE` in `stack.vars` is its path.
- `cellscribe.settings`: the names in `settings.example`. The API, worker, scheduler and migration containers read it. The compose file fixes the database host and name, storage root, scanner address, the Keycloak admin address and the licence path itself.

Rules that must hold:

- `CELLSCRIBE_KEYCLOAK_WEB_CLIENT_SECRET` in `stack.vars` is the secret of Keycloak's `cellscribe-web` client; the web container uses the same value.
- `CELLSCRIBE_OIDC_ISSUER` in `cellscribe.settings` is `https://<auth host>/realms/cellscribe`, the same as the web container sees.
- `CELLSCRIBE_TRUSTED_FORWARDERS` names the proxy's address on the `backend` network.
- `CELLSCRIBE_SETTINGS_FILE` in `stack.vars` is the path of `cellscribe.settings`.
- `CELLSCRIBE_SESSION_SECRET` is at least 32 random characters.

## First install

1. Load or build the images (see above), and set `CELLSCRIBE_VERSION` to the tag.
2. Write `stack.vars`, `worker-settings` and `cellscribe.settings`.
3. Open the realm file `infra/keycloak/realm/cellscribe-realm.json` and replace the development redirect URIs and web origins of `cellscribe-web` (and `cellscribe-field`) with `https://<public host>/auth/callback` before the first start. Keycloak imports the realm only when its database is empty.
4. Put the licence file in `infra/deploy/licence/licence.json` (self-hosted only, see below).
5. Start:

```
docker compose --env-file stack.vars -f compose.prod.yaml up -d --wait
```

The `migrate` service runs first: it creates the database roles and the `vector` extension (it needs the PostgreSQL superuser, which only this service receives), then applies the migrations. The API, worker and scheduler start after it finishes. Point three DNS names at the host: the public host, the auth host and the API host (used by the phone app). Caddy fetches the certificates on its own; ports 80 and 443 must reach it.

6. Create the first people and workspaces with the operator command described in `apps/api/CLAUDE.md`. The development seed refuses to run in production.

## Upgrade

1. Take a backup (below).
2. Load the new images and change `CELLSCRIBE_VERSION`.
3. Run:

```
docker compose --env-file stack.vars -f compose.prod.yaml up -d --wait
```

`migrate` runs again before the API restarts. Migrations are written expand then contract, so the old API keeps working while they run, but start a new version only after a backup. To roll a release back, restore the backup and start the old tag; migrations are not run backwards in production.

## Migrations by hand

```
docker compose --env-file stack.vars -f compose.prod.yaml run --rm migrate migrate
```

## Backup hooks

The backup scripts and their restore drill are built in `infra/backup` (batch 8.3). They need two things from this stack:

- the `postgres` service, reachable on the `backend` network (a dump runs as `docker compose exec postgres pg_dump` or from a container attached to that network);
- the `storage` volume (uploaded files), which belongs in the same backup as the database.

Keycloak keeps its data in the `keycloak` database of the same PostgreSQL, so one dump covers both. Run the backup before every upgrade and on a schedule, and test a restore before you rely on it.

## Self-hosted notes

- Build the tarball: `node scripts/deploy/package.mjs --version 1.2.3 --with-images`. It writes `build/deploy/cellscribe-1.2.3.tar.gz` (compose files, proxy, realm, themes, ClamAV and PostgreSQL settings, the backup folder, these docs, `images.txt` and a `manifest.json` with a hash of every file) and, with `--with-images`, `cellscribe-images-1.2.3.tar` for `docker load`. No secret and no licence is ever copied into it.
- Air-gapped installs load the images with `docker load -i` and need no registry. ClamAV must still receive signature updates; mirror them into the `clamav-data` volume.
- Mail needs an SMTP relay the install can reach (`CELLSCRIBE_MAIL_*`). Without one, M10 and the sign-in mails cannot be sent.
- The model: set `CELLSCRIBE_MODEL_MODE` and its related names. With none, notes use the fixed template and the facts table.

## The signed licence

Self-hosted installs carry a licence file signed with an Ed25519 key that stays with the vendor.

```
python3 scripts/deploy/sign-licence.py keygen --dir ./keys
python3 scripts/deploy/sign-licence.py sign --key ./keys/licence-signing.key --licence-id L-1 \
  --customer "Example Telecom" --expires-at 2027-12-31 --limit workspaces=3 --limit seats=25 \
  --feature self_hosted_model --out infra/deploy/licence/licence.json
```

Put the content of `keys/licence-public.key` in `CELLSCRIBE_LICENCE_PUBLIC_KEY` in `cellscribe.settings`. The API reads `/run/licence/licence.json` (mounted from `infra/deploy/licence`) and reports one of four states: `valid`, `expired`, `invalid` (bad signature, malformed payload or missing key) and `missing`. The limits and features come from the signed payload; changing any byte of it makes the licence invalid. Keep the private key offline.

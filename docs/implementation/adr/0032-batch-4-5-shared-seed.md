# ADR 0032 · The shared seed (batch 4.5)

- **Status:** proposed, built on auto at the user's instruction of 10 Dec 2026, so every choice below is the recommended option, recorded as proposed.
- **Scope:** one seed file written from the web fixtures, `python -m cellscribe.seed` to load it, and the test that the live reads return the mock answers' shapes (build plan row 4.5).
- **Packages:** none added. The export is a Vitest snapshot file, the loader uses psycopg and Pydantic already pinned.

## Context

The web app's fixtures hold the reference morning's organisation, workspaces, people, memberships, pending invitations and F4's eight jobs. The API now has the tables for them and two reads (`GET /v1/me`, F4's jobs API). One set of records has to feed the mock and the database, or the two drift.

## Decisions

| # | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | The web fixtures stay the only source. `apps/web/src/dev/seed/` imports them and `pnpm run seed:export` writes `infra/seed/cellscribe-seed.json` (the same snapshot pattern as `theme:keycloak`). `pnpm run seed:check`, and `pnpm test`, fail when the file differs from the fixtures | (a) export from the fixtures; (b) a hand-kept Python copy; (c) Python as the source and the web reads it | (a): no values typed twice, drift fails a test. The code sits in `src/dev/` because the lint boundaries allow mock and feature imports only there |
| 2 | The file holds `clock`, `organisations`, `workspaces`, `people`, `memberships`, `org_admins`, `invitations`, `jobs` and `expected` (the mock answers). `data_region` is `eu` for both workspaces: the fixtures have none and the contract says it comes from the deployment | (a) a fixed value in the export; (b) read from the environment by the loader | (a), proposed; change it in `seed-directory.ts` |
| 3 | The loader refuses unless `CELLSCRIBE_ENVIRONMENT` is `development` or `test`, connects as the database owner with the bootstrap's variables, writes everything in one transaction with the fixtures' keys and `ON CONFLICT DO NOTHING`, so a second run adds nothing and writes no event | (a) as built; (b) through the definer functions only | (a): the functions make their own IDs and stamp `now()`, so they cannot keep the fixtures' keys or ages. The tables are written as the owner; one `seed.loaded` event goes on each workspace chain and on the platform chain, and only when a row was added |
| 4 | People get the subject `seed:<uuid>`, the issuer from `CELLSCRIBE_OIDC_ISSUER`, a verified email and no password. Keycloak accounts are linked later (B111) | (a) as built; (b) create Keycloak users now | (a) |
| 5 | The clock: every fixture time moves by now minus `clock`; `--literal` writes them as they are. The API's own clock is untouched | (a) shift by default; (b) literal by default | (a): the ages and expiries the screens show match the mock |
| 6 | Invitations: only `waiting` ones, with no token hash. Nobody can accept them; the `send` job of 5.6 issues real ones | (a) as built; (b) a made-up token | (a) |
| 7 | Jobs: the fixtures' IDs (already decimal digits, written with `OVERRIDING SYSTEM VALUE`, the sequence moved past them); a kind code per label (`load_file`, `analyse_day`, `write_notes`, `receive_file`, `process_email`, `build_report`, proposed names for the Phase 5 modules to adopt or rename); a step code per step text; the file and target in the payload. A running job holds a lock made at load time; a failed one has the failure text F4 reads | (a) as built; (b) leave the jobs for Phase 5 | (a) |
| 8 | The test loads the seed into a second database of the test container, calls `/v1/me` and F4's jobs routes with tokens from the tests' key set (`sub` is `seed:<uuid>`) and compares with `expected` | (a) as built | (a) |
| 9 | `expected.me` holds the v1 fixtures (`managerV1`, `orgAdmin`) and the MVP-tier ones (`managerMvp`, `orgAdminMvp`). The API serves the MVP tier, so the MVP ones must be equal, and the v1 ones may differ in capabilities and flags only | (a) both | (a) |

## Counts

1 organisation, 2 workspaces, 4 people, 5 memberships, 1 organisation admin, 2 invitations, 8 jobs.

## Known differences between the mock and the live reads

Each is named in `test_seed_jobs.py` or `test_seed.py`; the test fails if a listed difference disappears or a new one appears.

| Read | Field | Why | Ends when |
| --- | --- | --- | --- |
| `/v1/me` | capabilities and flags of the v1 fixtures | the API serves the MVP release tier | the tier moves to v1 |
| jobs | `label` | the registry has no Phase 5 kind, so every job reads "Background job" | each module registers its kinds |
| jobs | `step` | shown only when the kind's registry entry has the text | same |
| jobs | `file`, `target` | the list does not read the payload yet (`null`); the payload holds both | the owning modules fill them |
| jobs | running jobs' `started_at` | it is the lock time, which the seed sets to the load time; after 90 seconds with no heartbeat a seeded running job reads as waiting | never: seeded locks are not held by a worker |
| jobs | order inside a state | the API orders by ID; the mock by time, and the fixture IDs are not in time order | the fixture IDs are renumbered, or the contract orders by time |
| jobs | failure `trace_id` | the fixture has 8 characters, the API reads 32 hex; the seed pads with zeros and the test compares the prefix | the fixture trace is lengthened (its text appears in tests and F4's spec) |
| jobs summary | `files_in_progress` | needs `file` | as `file` |
| jobs summary | `checked_at` | the time of the read | never |

## Mismatches for the backlog

- Job fixture IDs are not in time order, so the mock and the API disagree on the order within a state.
- The failure trace in the fixtures (8 characters) is not a value the API can produce (32 hex).
- Workspace fixtures carry no `data_region`, `operator_name` or `region`; the seed leaves the last two empty.
- `core.workspace_zone` (the zone history) is not seeded; the provisioning function does not write it either.
- `core.org_admin` is read from the people fixtures (`is_org_admin`); the fixtures have no organisation-level record of it.

## Consequences

- Each Phase 5 module adds its records to the export and the loader, and its reads to the comparison.
- The seed writes no password and no token, and runs only in development and test.
- No tool directive added.

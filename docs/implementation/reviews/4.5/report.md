# Batch 4.5 report · seed data shared with the frontend fixtures · 11 Dec 2026

**Built, checked and reviewed. It ends Phase 4.** Nothing is committed. Following your instruction of 10 Dec 2026 to work on auto, the next step starts without waiting. Every decision below is built as recommended and can still be changed.

## 1. What was done

- **One source for both.** The web fixtures stay the source. `apps/web/src/dev/seed/` imports them and `pnpm run seed:export` writes `infra/seed/cellscribe-seed.json`. `pnpm run seed:check`, which also runs in `pnpm test`, fails when the file no longer matches the fixtures. This is the same pattern as the Keycloak email theme.
- **The loader**, `python -m cellscribe.seed` (`apps/api/src/cellscribe/seed/`):
  - refuses unless `CELLSCRIBE_ENVIRONMENT` is `development` or `test`;
  - connects as the database owner and writes everything in one transaction with the fixtures' own IDs, so a second run adds nothing;
  - writes one `seed.loaded` audit event per workspace and one on the platform chain, through the audit functions.
- **The fixtures' clock.** Every time moves by now minus the fixtures' reference morning (18 Nov 2026, 08:40 in Riyadh), so the ages and expiries the screens show match the mock. `--literal` keeps the times as they are. The API's own clock is untouched.
- **Accounts.** Seeded people have the subject `seed:<id>` and no password. Linking them to Keycloak accounts is B111.
- **Contents:** 1 organisation, 2 workspaces, 4 people, 5 memberships, 1 organisation admin, 2 pending invitations (with no token) and 8 jobs.
- **Proof that the mock and live reads match:**
  - `GET /v1/me` for Muhammad Aziz and Layla Haddad equals the mock's answers for the MVP tier.
  - F4's job list and summary match the mock apart from nine named differences. The test fails if a difference disappears or a new one appears.
- **Added in review:** a test that every audit chain of the seeded database passes the nightly check.

## 2. Evidence

- `apps/api`:
  - ruff and format are clean (286 files) and strict mypy is clean (285 files).
  - **236 unit and 242 database tests pass, 0 fail.** The batch added 6 unit and 14 database tests.
  - The chain check added in review makes 243 database tests. The seed tests were rerun with it and pass, 15 of 15.
- `apps/web`: typecheck, lint and `seed:check` pass. The seed and jobs fixture tests pass (5).
- Rule checks: 8370 files, 0 problems.
- No browser run. No container left running.
- Records: ADR 0032 and the seed command in `apps/api/CLAUDE.md`.

## 3. Decisions (built as recommended; say if you want one changed)

| Decision | Options | Built |
| --- | --- | --- |
| Where the shared data lives | (a) the web fixtures, exported to one JSON file with a drift check; (b) a new shared package both sides read | (a): no fixture moves, and no package is added |
| How the seed writes | (a) as the database owner, straight into the tables, keeping the fixtures' IDs and ages; (b) through the definer functions | (a): the functions make their own IDs and stamp the current time |
| Clock | (a) shift every time to today; (b) literal times | (a), with `--literal` |
| Seeded accounts | (a) `seed:<id>` subjects, no password, Keycloak linked later (B111); (b) Keycloak users now | (a) |
| Pending invitations | (a) no token, so nobody can accept them; (b) a made-up token | (a) |
| `data_region` | The fixtures have none; seeded as `eu` | `eu` (B130) |
| Job kind codes | `load_file`, `analyse_day`, `write_notes`, `receive_file`, `process_email`, `build_report` | Proposed names; the Phase 5 modules adopt or rename them (B130) |
| Release tier in the comparison | (a) compare with the MVP-tier fixtures and allow the v1 ones to differ in capabilities and flags only; (b) v1 only | (a): the API serves the MVP tier |

## 4. Problems found in the sources or the reference

- F4's fixture job IDs are not in time order, so the mock and the API order jobs differently within a state. The fixture's failure trace (`7f3a91c2`) is 8 characters, while the API reads 32 hex (B129).
- The workspace fixtures have no `data_region`, `operator_name` or `region`. The organisation-admin role exists only as a flag on the users fixture (B130).
- The v1 fixtures of `/v1/me` cannot match the live API until its release tier moves to v1.

## 5. Next step

**Phase 5 · Backend modules, batch 5.1: intake** (10b §2). It covers mailboxes, the gate, files and the hosted mailbox's edge (P36), serving E3, E4, F7 and J7. Opus builds it, with a security review. 3 to 4 days.

The contract keeper updates the contract first. Before building, I will list:
- any new package (file parsing, the mail edge), with its licence;
- any outside account the hosted mailbox needs.

Those wait for your yes, as your auto instruction says.

## 6. Files created or changed

- `apps/web/`:
  - `src/dev/seed/` (seven files: types, directory, invitations, jobs, expected, build, and the file test);
  - `package.json` (`seed:export`, `seed:check`).
- `infra/seed/cellscribe-seed.json` (generated).
- `apps/api/`:
  - `src/cellscribe/seed/` (seven files);
  - tests: unit `test_seed_rules.py`; integration `test_seed.py`, `test_seed_jobs.py`, `seed_tools.py`, `seed_compare.py`, `conftest.py`;
  - `CLAUDE.md`.
- `docs/implementation/`: ADR 0032, `reviews/4.5/report.md`, `backlog.md` (B129 and B130), `PROGRESS.md`.

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Export, loader, tests, ADR 0032 | Sonnet 5.5 (`backend-builder`, one run), as the plan sets | Opus 5.5 main thread: read the loader and its SQL, added the audit-chain test, reran every check |
| Records, this report | Opus 5.5 (main thread) | Checks rerun |

No Fable consultation.

## Tool directives used

None added. The three listed are older: `apps/api/src/cellscribe/tests/integration/test_processes.py:35`, `apps/web/src/lib/store/lint-rules.test.ts:1` and `infra/postgres/initdb/10-keycloak.sh:1`.

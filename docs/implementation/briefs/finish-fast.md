# Finish fast: the remaining work in parallel waves

Written on 14 Dec 2026 at the user's instruction: run everything that can run in parallel at the same time, and keep reviews to a minimum ("dont work to much in the review we need to fast the things"). This brief replaces the per-batch review and QA steps for the rest of the build. CLAUDE.md, the master prompt, the hooks and ADR 0034's file ownership still apply.

## Rules for this run

1. **Tests, not reviews.** No per-batch security review or QA run. Each part's gate is its own typecheck, lint and unit tests, plus the database tests it touches. One short security pass runs at the end (wave 3); B167 becomes that pass.
2. **Parallel by default.** Every part of a wave starts at the same time, one specialist per part, each owning only the folders its brief names. Only the orchestrator changes shared files: `apps/api/src/cellscribe/main.py` (`ROUTERS`), `job_kinds.py`, `core/events/registry.py`, `infra/env.example`, `pnpm-workspace.yaml`, `packages/contracts/**` after the contract gate, and the field app's root and tab layouts.
3. **Models.** The orchestrator runs on Opus 5.5 at high effort. Backend and web builders run on Sonnet 5.5 at medium. Field-app builders run on Opus 5.5 (the user's instruction of 14 Dec 2026), with short briefs. No Fable.
4. **Builder briefs.** Short and decisive. Files change only through Write and Edit. Bash runs only single plain commands: no heredocs, pipes, `&&` chains, `python -c` or `sed`.
5. **Asks.** At the start, put every new package any wave needs into one question to the user, and build the parts that need none meanwhile. Never push, delete files, read `.env` files or work around a hook.
6. **Paperwork.** A five-line report per wave in `reviews/finish-fast/`, PROGRESS.md's "Now" updated once per wave, the traceability matrix and the specs once at the end. A local commit after each wave with a conventional message, never a push.
7. **After the release.** V2 (D13, D14, K10 to K12 and 5.9's V2 part), the iOS app, and 8.2's full performance and accessibility audits.

## Wave 0 · Collect and save (orchestrator)

- Read PROGRESS.md, `phase-5-board.md` and the backlog. Find the parts other sessions started on 14 Dec 2026: B160, B163, B164, B165, B166, 6.2, 5.9's device endpoints (`modules/devices`), and the phone's change validation and test sessions (`features/validation`, `features/session`). Redo none of them. If a session is still writing, leave its folders alone and take them over in wave 1.
- Record this brief's rules under "Way of working" in PROGRESS.md, and change B167 to wave 3's pass.
- Run the API, web and field-app tests once. Fix only what breaks the build.
- Make a local commit of everything.

## Wave 1 · Gates and independent tracks (all at once)

| Part | Who | Owns | Waits for |
| --- | --- | --- | --- |
| G1 · Contract for 5.9's V1 operations | `api-contract-keeper` | `packages/contracts/**` | wave 0 |
| G2 · Migrations for 5.9's V1 tables (`p59_` chain), applied up, down and up once | `database-specialist` | the `p59_` migrations and their tests | wave 0 |
| F1 · 7.2: K1 sign-in and enrolment and K9 settings on the live device endpoints | builder on Opus | `features/enrolment`, `features/settings`, `lib/session`, `lib/http` | the device endpoints |
| F2 · 7.3: the encrypted store and the sync engine, K2, K3 and K8 | builder on Opus | `lib/sync`, `features/sync`, `features/visits` | none |
| F3 · 7.5: K5, K6 and K7 on demo data | builder on Opus | `features/session`, `features/validation` | none |
| F4 · 7.4: the Kotlin telephony module and K4, checked on the emulator | builder on Opus | `modules/telephony`, `features/radio` | none |
| R1 · 8.3: traces, metrics, logs, error reports and backups | `backend-builder` | new folders named in its brief under `apps/api` and `infra/` | none |
| R2 · 8.4: container images for the API, worker, scheduler and web, a production compose file, the self-hosted package and the signed licence | `backend-builder` | `infra/deploy/**` and the image files | none; the host waits for the user |

## Wave 2 · 5.9's V1 modules (after G1 and G2, all at once, Sonnet)

Wave 2 waits only for G1 and G2. The phone-app parts F1 to F4 and the release parts R1 and R2 keep running through it, so the web, the phone app and the backend are built at the same time.

The orchestrator first gives each V1 operation of the contract to exactly one track. The split below is the starting point.

| Track | Screens | Owns |
| --- | --- | --- |
| T1 · Engineer views | D2 Worklist, D3 Episode, D5 Cell page, O15, O16 | a new folder under `modules/analysis` |
| T2 · Network and changes | D6, D8, D9, D10 | new `modules/network`, `modules/changes` |
| T3 · Knowledge | D11 Ask CellScribe, D12 Knowledge base | new `modules/knowledge` |
| T4 · Manager | H1, H2, H3 | new `modules/manager` |
| T5 · Platform | J5, J15, J17, J18, J19 | `modules/admin`, `modules/commercial` |
| T6 · Field and sites | J9, J16, K13, K14 | `modules/field`, `modules/devices` |
| T7 · Outside sends and packs | G3, O6 | the parts of `modules/delivery` and `modules/workflow` its brief names |

As each track finishes, one `frontend-builder` (Sonnet) per web feature folder moves that feature's services from the mock files to the Axios files behind its flag. Stores and components do not change.

## Wave 3 · Check (all at once)

- **S1 to S4 · the short security pass.** Four read-only `security-reviewer` runs, one per area: tenancy (no workspace reads another's rows, the V1 tables included); sign-in and sessions on the web and the phone; mail sent outside (the email agent, reports, O6); uploads. Each reports only high and critical findings, each with its file and a failing case.
- **E1 · 6.3 smoke flows** on the local stack (`qa-engineer`): the morning flow, the email agent, approvals and report delivery, one test each, plus B159.
- **A1 · one automated run:** serious accessibility violations and routes over the size budget only.

## Wave 4 · Fix and close

- Fix high and critical findings only, one builder per area, and recheck only that spot. Everything else goes to the backlog.
- Run the tests once, make a local commit, write the final report, and update PROGRESS.md, the traceability matrix and the specs.

## Waiting on the user (no wave waits for these)

- The Gemini key in `infra/.env`.
- Two Android phones with different chipsets, for 5.R, K4 on a real phone and 7.6.
- An Expo account, for 7.6's builds.
- Where to host, for 8.4's deployment.
- A yes to download the model weights for J17's self-hosted model.

## Done when

- Waves 0 to 4 are reported and committed locally.
- Every V1 screen works on the live API behind its flag.
- The phone app works on the live API in the emulator.
- The security pass leaves no open high or critical finding.
- The deployment package builds.

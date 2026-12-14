# CellScribe

Telecom KPI analysis and reporting for LTE and 5G radio teams. It reads the KPI exports operators already produce, computes issues in code, lets AI write grounded notes whose numbers are checked against the facts, and keeps an engineer in control of everything that is sent.

The full working rules are in `CELLSCRIBE_MASTER_PROMPT.md`. This file is the short version. When they differ, the master prompt wins.

## Where things stand

- Phase, step, next step and open decisions: `docs/implementation/PROGRESS.md` (printed at session start).
- Deferred items: `docs/implementation/backlog.md`.
- The plan and the specs: `docs/implementation/` (screen specs in `screens/`, decisions in `adr/`).
- The sources: `docs/sources/INDEX.md`. The design reference: `docs/design/README.md`.

## Source-of-truth order

1. The user's latest instruction, then `docs/implementation/02-conflicts-and-decisions.md` and `docs/implementation/adr/`.
2. Look and feel: the design export in `reference/`, summarised in `docs/design/`. For Midnight, the redesign of 27 Nov 2026 in `docs/design/redesign/` ranks above the export (P243, ADR 0023).
3. Scope and behaviour: Screen Inventory → Product plan → System Architecture → Database and Interface Design → requirement documents → master design instruction.

When sources disagree or something is undecided, record it with options and a recommendation, then ask. Never settle a conflict silently. Anything not in a source is marked **inferred** (a confirmed function cannot work without it) or **proposed** (needs approval).

## Phases and gates

- Work only on the current step. At its end, write the report, update `PROGRESS.md` and stop until the user says "go" or names the next batch.
- No application code in Phases 0 and 1. Code starts in Phase 2, one approved batch at a time.
- Ask before installing anything, adding a dependency outside the approved batch, downloading media, or deleting files.
- Commit locally at the end of an approved batch with a conventional commit message. Never push.
- Check current library versions and APIs with the documentation tools before writing config or code, and record them in an ADR.

## Model routing

Two models only, and never a silent substitute. Since 11 Dec 2026 (the user's instruction, ADR 0034) Fable is not used; this replaces the three-model rule of section 9.9 of the master prompt and ADR 0002.

| Model | Role | Does |
| --- | --- | --- |
| Opus 5.5 | Orchestrator, main thread | Planning, contracts between parts, integration, hard debugging, the security review of the security batches, final approval of every batch |
| Sonnet 5.5 | Specialists | Building (`backend-builder`, `frontend-builder`), migrations and their gate (`database-specialist`), the contract (`api-contract-keeper`), tests and verification (`qa-engineer`), extraction |

- The main thread runs on Opus 5.5. It plans, sets the contracts between parts, integrates, and decides whether a batch is done; it hands building and verification to Sonnet specialists.
- Phase 5 runs by the execution protocol in ADR 0034 and the board `docs/implementation/phase-5-board.md`: a brief per batch, a migration gate and a contract gate, then independent parts in parallel in one working copy with file ownership, then integration and an independent check.
- The `security-reviewer` (Opus 5.5, read-only) reviews batches 5.1, 5.4, 5.5, 5.7 and 5.8; the others get the `qa-engineer`'s check.
- Each subagent names its model in its definition. A built-in agent type is used only with one of the two models named in the call.
- Sonnet makes no architectural decision and Opus makes no unapproved one; both stop and escalate.
- No task is done until it is verified and reviewed.
- If a model is unavailable, stop and tell the user.
- Effort: the main thread at high, builders and QA at medium, extraction at low (each agent file sets its own). Each batch starts in a new session from a short brief.

## Folders

| Path | Holds |
| --- | --- |
| `reference/` | Read-only: the design export, extracted boards, screenshots |
| `docs/sources/` | Read-only originals and their generated Markdown copies |
| `docs/design/` | Tokens, components, patterns, values without tokens |
| `docs/implementation/` | Plan, specs, ADRs, progress, reviews |
| `apps/web` | Next.js UI (thin layer, no business logic) |
| `apps/api` | FastAPI and workers |
| `apps/field` | Expo field app (V1) |
| `apps/mail-edge` | Edge worker for the hosted mailbox: verifies, signs, forwards (P36) |
| `packages/contracts` | OpenAPI contract and generated types |
| `packages/emails` | Email templates M1 to M10 |
| `packages/tokens` | Design tokens: one JSON source for the web app, emails and field app (P31) |
| `infra/` | Docker Compose, Keycloak realm, proxy |
| `scripts/` | Reference extraction, source conversion, media pipeline, rule checks |

## Data path in the web app

Data reaches a screen by one path only.

- While the frontend is built: fixtures → mock service file → Zustand store → component.
- Once the backend exists: FastAPI → Axios → service file → Zustand store → component.

Only service files import Axios. Store actions call services. Components read stores through selector hooks and never import a service, Axios or a fixture. Filters stay in the URL; form input stays in React Hook Form. Moving a feature to the live API changes only which service file it uses.

## Code rules

1. **Comments.** No comments in code. Every code or config file that supports comments ends with exactly one short comment line saying what the file does. No docstrings, no commented-out code, no TODOs (they go to the backlog). Tool directives only when there is no clean fix, each listed in the batch report.
2. **Size.** One component per file. Files under 150 lines where possible, 200 at most (250 for tests and fixtures). Functions under 40 lines. Split by responsibility.
3. **Separation.** Route files only compose. Presentational components take props and raise events. No business rules in the web tier.
4. **Reuse.** Search the kit before writing a component. A component used by two features moves to `components/`.
5. **Styling.** Tailwind utilities only (ADR 0008): no CSS Modules, and plain CSS only in `src/styles/`. Tokens only: no hex values, pixel sizes or durations outside the token files, including inside arbitrary values. No inline styles except computed chart geometry. No `!important` and no important modifier. Logical utilities only (`ms-`, `pe-`, `start-`, `text-start`).
6. **Types.** TypeScript strict with no `any`, Zod at the boundaries, Pydantic models in the API. Generated contract types are never edited by hand.
7. **Naming.** kebab-case files, PascalCase components, camelCase functions, snake_case Python, plural route segments. Screen IDs appear in spec names and test titles, not in identifiers.
8. **Errors.** The API returns problem+json. The UI maps every error to a shared state. No stray console output.
9. **Security.** Secrets live only in `.env` files, which Claude never reads or writes; variable names go in `env.example`. Permissions are enforced in the API and reflected in the UI. Email HTML is sanitised before display.
10. **Copy.** Plain, short, sentence case. CellScribe is the only brand. Two words are forbidden in UI copy, emails and documents; they are spelled out in section 6.10 of the master prompt and enforced by the copy check.
11. **Accessibility.** WCAG 2.2 AA in both themes, a visible focus ring, full keyboard use, reduced motion and reduced transparency respected.
12. **Performance.** Largest contentful paint under 2.5 s, layout shift under 0.1, under 300 KB of JavaScript per route (gzip, first visit; P147), 360 KB signed in with data (P169), at most two stacked blurred layers.

## Commands

Available now:

```
node scripts/checks/run-checks.mjs --all        rule checks on the whole repository
node scripts/checks/run-checks.mjs <files>      rule checks on some files (add --directives to list tool directives)
node scripts/checks/self-test.mjs               tests the rule checks
node scripts/checks/prove-hooks.mjs             tests every hook with sample inputs
node scripts/reference/extract-reference.mjs    unpacks the design export
node scripts/reference/capture-screenshots.mjs  takes the reference screenshots
node scripts/reference/compare-boards.mjs       checks the clean boards against the prototype
python3 scripts/sources/docx_to_markdown.py docs/sources docs/sources/markdown
```

Added in step 2.1 (web) and Phase 4 (API); the names are fixed here so the hooks can find them:

```
pnpm run dev | typecheck | lint | test          in each JavaScript package
uv run ruff check . | uv run mypy . | uv run pytest -q    in apps/api
```

## Hooks

The hooks in `.claude/hooks/` run on their own; do not work around them.

- `guard-bash` blocks destructive commands, global installs, downloads piped into a shell, and anything naming a `.env` file. Deleting project files outside build folders asks the user; `.gitkeep` placeholders may be removed once a folder holds a real file.
- `guard-paths` blocks edits to `reference/`, `docs/sources/` (except `INDEX.md`), lock files, generated files, `.env` files and paths outside the repository.
- `after-edit` formats and lints the edited file, runs the rule checks and blocks on a violation. Fix it at once.
- `stop-gate` runs the rule checks plus typecheck, lint and unit tests of the touched packages before a turn can end.
- `session-start` prints the progress. `pre-compact` appends a snapshot to `PROGRESS.md`; keep its Snapshots section last.

## Definition of done for a batch

- Every screen matches its spec; the six designed screens match their reference screenshots in both themes.
- Every applicable state can be reached through the scenario switcher.
- The breakpoints 1920, 1440, 1280, 1024, 768 and 390 behave as specified.
- Typecheck, lint, unit tests, flow tests and accessibility checks pass with no serious violations.
- The comment, size and token rules pass on every file.
- The specs, `PROGRESS.md` and the traceability matrix are updated.
- The design reviewer, and the security reviewer where relevant, have no open failures.

## Report at the end of every step

1. What was done, one line per item.
2. Evidence: screenshots or diff images (paths), test and check results.
3. Decisions the user must make, each with options and a recommendation.
4. Problems found in the sources or the reference.
5. The proposed next step, with its scope and size.
6. Files created or changed.

Then stop.

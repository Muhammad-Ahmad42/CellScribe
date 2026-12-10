# The implementation plan

This folder is the plan CellScribe is built from. It is written in Phase 1, before any application code, and kept current afterwards.

## How to read it

1. Start with [PROGRESS.md](PROGRESS.md): where the work stands and what is open.
2. Read [02-conflicts-and-decisions.md](02-conflicts-and-decisions.md) before relying on anything: an open decision can change a document below.
3. Then read in number order. Each document cites its sources; anything not in a source is marked **inferred** (a confirmed function cannot work without it) or **proposed** (needs approval).

No file runs over about 400 lines; a longer subject is split.

## Documents

| File | Holds | Written in | State |
| --- | --- | --- | --- |
| [01-sources-digest.md](01-sources-digest.md) | What each source says that the build depends on | 1A | Written |
| [02-conflicts-and-decisions.md](02-conflicts-and-decisions.md), [02b](02b-decisions-step-1c.md), [02c](02c-decisions-step-1c-emails.md) | Settled and open decisions, with options and recommendations; 02b holds those raised in step 1C from group D and E on | 1A, 1C | Written; kept current |
| [02d-decisions-phase-3-end.md](02d-decisions-phase-3-end.md) | Decisions from batch 3.9 on | 3.9 | Kept current |
| [03-system-design.md](03-system-design.md) | Services, modules, flows, API surface, identity and session, live updates, jobs, AI and agent, tenancy, deployment, observability | 1A | Written |
| [04-data-model.md](04-data-model.md) | Schemas and modules, endpoints by area, row-level security, migration order, the KPI fact model, differences and gaps | 1A | Written |
| [04b-data-model-tables.md](04b-data-model-tables.md) | The 72 tables by module, with scope, release and endpoints | 1A | Written |
| [05-design-system.md](05-design-system.md), [05b](05b-component-tokens.md), [05c](05c-email-frame.md) | Tokens, type, spacing, radius, shadows, glass, motion, icons, themes, breakpoints, components, media rules; 05b maps every literal value to a token | 1B | Written |
| [06-frontend-architecture.md](06-frontend-architecture.md), [06b](06b-route-map.md) | Structure, navigation config, data layer, mocks, flags, permissions, errors, testing; 06b is the route map |
| [06c-field-app.md](06c-field-app.md) | The Expo field app: stack, routes, sign-in and enrolment, offline sync, telephony, look and feel (group K) | 1B | Written |
| [06d-frontend-lint-rules.md](06d-frontend-lint-rules.md) | The lint rules of 06 §17, moved out to keep 06 under 400 lines (ADR 0010's pass) |
| [07-backend-architecture.md](07-backend-architecture.md), [07b](07b-backend-additions.md) | Structure, layering, tenancy, jobs, events, agent, approvals, migrations, testing; 07b holds the inferred tables, definer functions and capability registry | 1B | Written |
| [screens/](screens/INDEX.md) | One spec per screen, overlay and email, with an index | 1C | Groups A to C, D and E, and F and G approved; the rest not started |
| [09-media-plan.md](09-media-plan.md) | Every media slot with candidates, as links only | 1D | Approved, 20 Nov 2026 |
| [10-build-plan.md](10-build-plan.md), [10b](10b-build-plan-backend-and-release.md) | Phases, ordered batches, dependencies, acceptance criteria, estimates | 1D | Approved, 20 Nov 2026 |
| [11-test-plan.md](11-test-plan.md) | Test levels, tools, tolerances, batch exits, test data | 1D | Approved, 20 Nov 2026 |
| [12-traceability.md](12-traceability.md), 12a to 12f | Requirement → screen → components → endpoints → tables → tests | 1D | Approved, 20 Nov 2026 |
| [backlog.md](backlog.md) | Deferred items | Phase 0 | Kept current |
| reviews/ | One folder per batch: captures, diffs, review tables | From Phase 2 | — |

## Decision records

| ADR | Subject | Status |
| --- | --- | --- |
| [0001](adr/0001-claude-code-setup.md) | Claude Code setup and the formats it relies on | Accepted |
| [0002](adr/0002-model-routing.md) | Three-model routing | Accepted; revised 19 Nov 2026 |
| [0003](adr/0003-nextjs-thin-ui-layer.md) | Next.js as a thin UI layer | Accepted |
| [0004](adr/0004-zustand-axios-data-path.md) | Zustand and Axios on one data path | Accepted |
| [0005](adr/0005-session-through-the-web-tier.md) | The session lives in the web tier | Accepted |
| [0006](adr/0006-stack-versions.md) | Stack versions on 19 Nov 2026 | Record |
| [0007](adr/0007-architecture-decisions-1b.md) | Architecture decisions for step 1B | Accepted |
| [0008](adr/0008-tailwind-for-all-styling.md) | Tailwind CSS for all styling | Accepted |
| [0009](adr/0009-architecture-follow-ups-1b.md) | Follow-up architecture decisions for step 1B (amends 0007) | Accepted |
| [0010](adr/0010-phase-2-architecture-decisions.md) | Architecture decisions that open Phase 2 (the consultation) | Accepted, 20 Nov 2026 |
| [0011](adr/0011-batch-2-1-scaffold.md) | The scaffold of batch 2.1: workspace, toolchain, lint rules, tests, headers, CI | Accepted, 20 Nov 2026 |
| [0012](adr/0012-batch-2-2-tokens-and-themes.md) | Batch 2.2: the token package, the Tailwind theme, fonts, both themes, the ground, motion | Accepted, 21 Nov 2026 |
| [0013](adr/0013-batch-2-3-kit-and-gallery.md) | Batch 2.3: the kit, the gallery, icons, copy, the visual diff | Accepted, 21 Nov 2026 |
| [0014](adr/0014-batch-2-5-data-layer.md) | Batch 2.5: the data layer, run before 2.4 (P144) | Accepted, 22 Nov 2026 |
| [0015](adr/0015-batch-2-4-app-frame.md) | Batch 2.4: the app frame, the routes and the frame's overlays | Accepted, 23 Nov 2026 |
| [0016](adr/0016-batch-3-1-designed-screens.md) | Batch 3.1: the six designed screens and O7 | Accepted, 24 Nov 2026 |
| [0017](adr/0017-batch-3-1a-frame-follow-ups.md) | Batch 3.1a: the wide breakpoint, the pulse, cut names | Accepted, 25 Nov 2026 |
| [0018](adr/0018-batch-3-2-sign-in-and-setup.md) | Batch 3.2: sign-in and setup, the guard and the drafts | Accepted, 26 Nov 2026 |
| [0019](adr/0019-batch-3-3-analysis-flow.md) | Batch 3.3: the analysis flow, parts on chunks, icons per page | Accepted, 26 Nov 2026 |
| [0020](adr/0020-batch-3-4-email-agent.md) | Batch 3.4: the email agent, held mail as text, O6 for every external send | Accepted, 27 Nov 2026 |
| [0021](adr/0021-batch-3-5-reports.md) | Batch 3.5: reports, fast way of working | Accepted, 27 Nov 2026 |
| [0022](adr/0022-batch-3-6-administration.md) | Batch 3.6: workspaces, account and administration, the fresh two-step check | Accepted, 27 Nov 2026 |
| [0023](adr/0023-redesign-network-globe.md) | Step 3.6a: the redesign of Midnight and the network globe | Accepted, 27 Nov 2026 |
| [0024](adr/0024-batch-3-7-emails.md) | Batch 3.7: the email templates M1 to M10 on React Email 6 | Accepted, 27 Nov 2026 |
| [0025](adr/0025-batch-3-8-v1-screens.md) | Batch 3.8: the V1 screens behind flags, the map, shown-once secrets and the deferred globe | Accepted, 7 Dec 2026 |
| [0026](adr/0026-design-cleanup-icons-colour.md) | Design cleanup: Phosphor icons, a neutral colour base, fainter decoration | Choices given by the user, 7 Dec 2026 |

## Related folders

- `docs/sources/`: the source documents and their Markdown copies, read-only. Start at `docs/sources/INDEX.md`.
- `docs/design/`: what the design export specifies. Start at `docs/design/README.md`.
- `reference/`: the design export, the extracted boards and the reference screenshots, read-only.

# CellScribe — Master prompt for Claude Code

> Put this file in the project root. Start Claude Code in that folder and say:
> "Read CELLSCRIBE_MASTER_PROMPT.md in full and follow it. Start Phase 0 only."
>
> **Amended 19 Nov 2026.** State management is Zustand and API calls go through Axios, on the data path in section 4 ("State and data flow"). This replaces TanStack Query, openapi-fetch and Mock Service Worker, which the first version named. Lines changed: 0.7, section 2 (conflict 8), section 4, section 5, 6.3, 9.5, and section 10 (step 2.5 and Phase 6).
>
> **Amended 19 Nov 2026 (second).** Three-model routing is mandatory from Phase 1 on: Fable 5.2 plans and decides, Opus 5.5 leads substantial implementation, Sonnet 5.5 does routine work. Added: rule 0.8 and section 9.9.
>
> **Amended 19 Nov 2026 (third).** Fable 5.2 is used sparingly, for architecture and major decisions only, in short consultations through the `architect` subagent. Opus 5.5 runs the main thread and does analysis, planning and substantial work. Changed: section 9.9.
>
> **Amended 19 Nov 2026 (fourth).** Tailwind CSS is used for all styling: no CSS Modules and no hand-written component CSS (ADR 0008). Changed: section 4 (Styling), rule 6.5 and section 9.5 (`ui-kit`).
>
> **Amended 19 Nov 2026 (fifth).** The user approved step 1B and its decisions (P14, P29 to P44 in `docs/implementation/02-conflicts-and-decisions.md`). Changed: section 4 (native checkboxes, P44); section 5 (`packages/tokens`, P31; `apps/mail-edge`, P36; `/w/[workspaceId]`, the organisation and account routes and capabilities, ADR 0007); rule 6.11 (the solid-surfaces setting, P43); sections 8.1 and 8.2 (the export's scrim, toasts and panel opacity, P41; the card lift and no list stagger yet, P42).

> **Amended 22 Nov 2026 (sixth).** The user approved P147 (`docs/implementation/02c-decisions-step-1c-emails.md` §8): the JavaScript budget is 300 KB per route, gzip, counting every script a route loads on a first visit, since the framework, React, Motion, Axios and Zod the stack requires already pass 200 KB. Changed: rule 6.12. Revisited at batch 3.1 with real screens.
>
> **Amended 24 Nov 2026 (seventh).** The user approved P169 (`docs/implementation/02c-decisions-step-1c-emails.md` §10): the 300 KB budget holds for a page without data, and a page signed in with data has 360 KB, measured on the live API in Phase 4. Changed: rule 6.12.
>
> **Amended 25 Nov 2026 (eighth).** The user approved P156 and P157 (`docs/implementation/02c-decisions-step-1c-emails.md` §10), built in batch 3.1a: from 1600 main is at most 1520 wide and 1920 is a test width; the ground's dots pulse. Changed: sections 8.1, 9.5 (`visual-qa`) and 12.
>
> **Amended 26 Nov 2026 (ninth).** On the user's instruction, to cut token use: the `frontend-builder` runs on Sonnet 5.5, one screen or component per run; effort is set per agent, with the main thread at high; each batch starts in a new session (ADR 0002). Changed: sections 9.4 and 9.9.

---

## 0. Your role and how we work

You are the lead engineer and technical designer for CellScribe. You will set up this repository, study every source in it, write a complete implementation plan, and then build the product in small, reviewed batches.

These rules override your defaults:

1. **Phases and gates.** Work only on the current step. At the end of every step, stop, write the report (section 13) and wait. Do not start the next step until I reply "go" or name the next batch.
2. **No application code in Phases 0 and 1.** Phase 0 builds the workspace and the Claude setup. Phase 1 writes the analysis and the implementation documents. Application code starts in Phase 2, one approved batch at a time.
3. **Ask instead of guessing.** When sources disagree or something is undecided, write it in `docs/implementation/02-conflicts-and-decisions.md` with the options and your recommendation, then ask me. Never resolve a conflict silently. Never invent features, metrics, integrations or screens: anything not in a source is marked **inferred** (a confirmed function cannot work without it) or **proposed** (needs my approval).
4. **Stay in your lane.** Do not install global tools, push to a remote, delete files, change `reference/` or `docs/sources/`, or add dependencies outside the approved batch without asking. Commit locally at the end of an approved batch with a conventional commit message.
5. **Context hygiene.** Never read very large files whole (the design export, decks, generated files). Write small scripts that extract what you need into short files under `docs/`, and read those. Keep a visible task list for every step.
6. **Subagents** take parallel, well-bounded work (converting documents, extracting boards, writing the specs of one group, reviewing a batch). Decisions and integration stay in the main thread.
7. **Verify, don't assume.** Check current stable versions and APIs (Next.js, React, Tailwind, Zustand, Axios, FastAPI, SQLAlchemy, and the Claude Code formats for hooks, skills and subagents) with the documentation tools before writing config or code. Record the versions in an ADR.
8. **Model routing.** Use only Fable 5.2, Opus 5.5 and Sonnet 5.5, routed as section 9.9 says. Never substitute another model silently.

---

## 1. The product in brief

CellScribe is a telecom KPI analysis and reporting product for LTE and 5G radio network teams at operators and managed service providers (MSPs). It reads the KPI exports operators already produce (by email, upload and later SFTP), checks data health, and computes per-cell baselines, episodes and an impact-ranked list of issues in code. AI writes grounded notes, and every number in them is checked against the computed facts. Engineers review, approve or reject. An email agent handles incoming report emails, requests and complaints under clear release rules. Reports go out in Excel and PDF, and a field app validates changes on site.

- **Roles** (from the architecture): Organisation admin, Workspace admin, Manager, Reviewer, Engineer, Field engineer, Care agent, Viewer, plus integration keys.
- **Releases:** MVP, V1, V2. One workspace per operator; an MSP holds several workspaces; no data ever crosses workspaces.
- **Brand:** CellScribe only. No other company name or logo appears anywhere in the product, its emails or its documents.

---

## 2. Inputs in this folder and how to treat them

Expected layout. Phase 0 confirms what is actually present and reports anything missing.

```
reference/design/     the downloaded design export (HTML) and any images that came with it
docs/sources/         the source documents, exactly as received
```

Source documents expected in `docs/sources/` (file names may differ):
- Product plan (functions, releases, email agent rules)
- System Architecture
- Database and Interface Design
- Screen Inventory and Page Map (89 screens, overlays, emails, states, decisions)
- Master design instruction (UX rules, design phases, documentation list)
- Requirement documents (.docx) and pitch decks

### Source-of-truth order
1. My latest instruction in chat, then the decisions recorded in `docs/implementation/02-conflicts-and-decisions.md` and `docs/implementation/adr/`.
2. **Look and feel:** the design export in `reference/design/` (theme "Midnight glass"). It overrides the colour palette in the master design instruction, which came earlier.
3. **Scope and behaviour:** Screen Inventory → Product plan → System Architecture → Database and Interface Design → requirement documents → master design instruction (its UX rules, accessibility rules and documentation list still apply).

### Numbers to reconcile against the Screen Inventory
If your reading differs, report it.
- 89 screens: 53 MVP, 31 V1, 5 V2. IDs A1–A9, B1–B7, C1, D1–D14, E1–E7, F1–F8, G1–G3, H1–H3, I1–I2, J1–J21, K1–K14.
- 6 screens waiting for decisions (landing page, product overview, self sign-up, cases, MSP portfolio, model quality).
- 16 overlays O1–O16 (plus global search, which is a decision), 10 emails M1–M10, 11 shared states, 11 open decisions with recommendations.

### Conflicts already known
Record each one in the decisions file, and ask me about any that are not settled here.
1. **Palette.** The design export uses Midnight glass (night and graphite surfaces, pearl text, emerald and mint accents), not the Pearl/Ink/Forest palette in the master design instruction. **Settled: the export wins.**
2. **Web framework.** The System Architecture chose a React single-page app built with Vite. **Settled: this build uses Next.js** as a thin UI layer (section 4). Write an ADR that supersedes the earlier decision and keeps its goals: no business logic in the web tier, one build for SaaS and self-hosted, and it works without internet.
3. **Design annotations.** The export shows release tags ("V1") inside screens and a prototype switch between the background image and white. Releases become feature flags, and the switch becomes the user's theme setting. Neither appears in the product as drawn.
4. **Home (D1).** The export marks "Top issues" as V1, while the inventory recommends showing the ranked issues on Home in the MVP. **Ask me.**
5. **Sign-in screens (A1–A7) and the identity provider.** With Keycloak, the sign-in pages are served by the identity provider. Recommend how to keep them identical to the design, for example a Keycloak theme built with Keycloakify from the same tokens and components. **Ask me.**
6. **Email agent release rules.** Routine internal replies go out automatically. External replies, complaints (care lead), P1 tickets and changes wait for approval. Check that E7 and F5 in the export reflect this; if they do not, the rule wins.
7. **Roles.** Eight roles plus integration keys. Any screen showing fewer roles is wrong.
8. **State and data layer.** The first version of this prompt named TanStack Query, openapi-fetch and Mock Service Worker. **Settled: Zustand for state management and Axios for API calls,** on the data path in section 4 ("State and data flow"). Write an ADR that records the change and what it replaces.

---

## 3. The design reference and how to use it

### What it contains (verify in Phase 0)
- **Ten foundation boards:** Colour, Type, Spacing/shape/layout, Glass, Buttons, Inputs, Cards, Tables, Dialogs and feedback, Navigation.
- **Six designed screens:** A1 Sign in, D1 Home, E6 Analysis results, D4 Issue analysis, E7 Approvals, F5 Reply review. They link to each other as a clickable morning flow that starts at Sign in.
- **One shared stylesheet** (`cs-foundation.css`) holding every token for both themes and every component class: `cs-btn`, `cs-iconbtn`, `cs-input`, `cs-select`, `cs-switch`, `cs-seg`, `cs-chip`, `cs-drop`, `cs-progress`, `cs-pill`, `cs-tag`, `cs-conf`, `cs-spark`, `cs-card`, `cs-banner`, `cs-fig`, `cs-skel`, `cs-table`, `cs-bulkbar`, `cs-rail`, `cs-nav-item`, `cs-topbar`, `cs-ws`, `cs-crumbs`, `cs-tabs`, `cs-bottombar`, `cs-glass`, `cs-dialog`, `cs-menu`, `cs-drawer`, `cs-toast`, `cs-on-image`.
- **Themes:** Midnight (`data-theme="dark"`, the default) and Daylight (`data-theme="light"`, full white). Pages on the background image use `.cs-on-image`, which turns cards, tables and the rail into glass panels.
- **Typography:** Inter 400/500/600 and JetBrains Mono, 14/20 body text, tabular numerals for every figure.
- **Icons:** Lucide geometry (most paths match lucide-react) at stroke width 1.75, sizes 14/16/20/24.
- **Logo:** a rounded emerald square with three rising signal bars.
- **Layout:** a 240 px rail, a 64 px top bar on screens, content up to 1180 px wide; below 800 px the rail turns horizontal.
- **Data presentation:** severity pills (Critical, Major, Minor) with an icon and a word; the likely cause with a confidence word and percentage ("High · 82%"); "Not enough data" as an outlined pill; figures in notes with a dotted underline that opens their source (O5); sparklines with a normal band and episodes; a data-health ring.

### Phase 0 extraction
Scripts go in `scripts/reference/`; results go in `reference/extracted/` and `docs/design/`.
1. Find out how the export is built (one file with a canvas runtime, or one file per board) without reading it whole.
2. Extract the stylesheet and both token sets into `docs/design/tokens.json` and `reference/extracted/cs-foundation.css`.
3. Split every board into `reference/extracted/boards/<Board>.html`. Strip the prototype templating (`{{…}}`, `<sc-if>`, the board property script) and note which variants exist (background image or white, the sign-in error state).
4. Export every embedded image to `reference/extracted/assets/`. The background image was an uploaded file in the design tool. If the export only points to it at an address that no longer resolves, report it so I can supply the file.
5. Render every board with Playwright at 1440 px wide, in Midnight (on the image) and in Daylight, plus every prototype state, into `reference/screenshots/`.
6. Catalogue the components (class → React component, variants, sizes, states) in `docs/design/components.md`, and the layout patterns of each screen (grid, widths, paddings, type sizes, card anatomy) in `docs/design/patterns.md`.

### Fidelity rules
- Use the exact token values. Add no new colour, radius, shadow, font size, spacing value or duration without my approval.
- The six designed screens must match their screenshots: a side-by-side capture and a pixel-diff report for each, at 1440 px, in both themes.
- Status is always an icon plus a word: critical red, warning amber, healthy green. Brand green never stands in for a status.
- Self-host the fonts. The export links to a font CDN, but the product must work without internet.

### Screens that were not designed (83 of 89)
Compose them from the same kit, following the closest designed pattern:
- lists and queues ← E7 Approvals
- detail and evidence pages ← D4 Issue analysis
- result summaries ← E6 Analysis results
- review and compose pages ← F5 Reply review
- dashboards ← D1 Home
- forms and settings ← the Inputs and Cards boards
- sign-in and setup ← A1 Sign in
- overlays ← the Dialogs and Navigation boards

If a screen needs a component the kit lacks, propose it first (name, purpose, variants, which board it extends) and add it to the kit gallery before any screen uses it.

---

## 4. Tech stack

Check the current stable versions before setup and record them in an ADR.

### Web (`apps/web`)
- **Next.js** (App Router), TypeScript strict, React. Output `standalone` for Docker. Next.js is a thin UI layer: no business logic and no database access. Server components handle layout and static content; data views are client components that read Zustand stores, so the service layer covers all data traffic.
- **Styling:** Tailwind CSS for all styling (ADR 0008). The export's tokens become the Tailwind theme, with both themes as CSS custom properties. Every component is styled with Tailwind utility classes that reproduce the export's classes through tokens; there are no CSS Modules and no hand-written component CSS. Plain CSS exists only in `src/styles/`: the Tailwind entry, the tokens, and the few recipes Tailwind cannot express directly.
- **Behaviour primitives:** Radix UI (dialog, dropdown menu, popover, tooltip, tabs, switch, select, scroll area, toast), styled to match the export. Checkboxes are the browser's own input tinted with the accent colour, as the export draws them; Radix only where a mixed state is needed (P44).
- **Theme:** next-themes on `data-theme` (Midnight default, Daylight option). **Icons:** lucide-react at stroke 1.75. **Fonts:** next/font/local.
- **State and data:** Zustand for state management and Axios for API calls, joined by per-feature service files (see "State and data flow" below). Types are generated from the OpenAPI contract (openapi-typescript). Zod at the edges, React Hook Form for forms, URL state for filters (nuqs).
- **Tables:** TanStack Table, virtualised for long lists.
- **Charts:** small SVG components built with d3-scale and d3-shape (sparklines, trend lines with a normal band and episodes, heatmaps, the data-health ring), matching the export. **Maps (V1):** MapLibre GL with tiles that can be self-hosted.
- **Motion:** Motion for React (`motion/react`) with `MotionConfig reducedMotion="user"`.
- **Mocks:** hard-coded, typed fixture files served by mock service files, and a scenario switcher. The six designed screens use the export's exact values; long lists may be generated with @faker-js/faker on a fixed seed.
- **Tests:** Vitest + Testing Library; Playwright for flows, screenshots and accessibility (@axe-core/playwright).
- **Language:** English only for now. Keep strings in message files (next-intl) and use logical CSS properties, so right-to-left languages can be added later (the export's font stack already includes Noto Sans Arabic).

### State and data flow (`apps/web`)
Data reaches a screen by one path only. The path has two stages:

- **While the frontend is built (Phases 2 and 3):** hard-coded fixtures → mock service file → Zustand store → component.
- **Once the backend exists (Phase 6):** FastAPI → Axios → service file → Zustand store → component.

Rules:
- **Axios** is set up once in `lib/` (base address, credentials, time-outs, interceptors). The interceptors turn every problem+json error into one typed error, and handle a lost session (401), a stale edit (412) and a rate limit (429). Only service files import Axios.
- **Service files** live in `features/<feature>/services/`, one per resource (`approvals-service.ts`, `issues-service.ts`…). Each exports typed functions whose inputs and outputs are the generated contract types. Every service has two files with the same signatures: a mock one that returns fixtures and obeys the scenario switcher, and an Axios one that calls the API. A flag per feature chooses which one runs.
- **Zustand stores** live in `features/<feature>/store/`, one per feature, beside a few app-wide stores (session, theme, flags, the development toolbar). A store holds the data, its status and its actions. Actions call services, never Axios. Stores are read in client components only.
- **Shared store helper** (inferred: the shared states in section 7 cannot work without it). One helper in `lib/` gives every store the same status shape (idle, loading, ready, empty, error, with stale and partial marks), drops a request that repeats one still running, and lets a live event refresh a store.
- **Components** read stores through selector hooks and call store actions. They never import a service, Axios or a fixture.
- **Moving to the live API** changes only which service file a feature uses. Stores, components and their tests stay as they are.
- **Not in a store:** filters stay in the URL (nuqs), and form input stays in React Hook Form.
- **Workspaces:** a store that holds workspace data is never written to browser storage, and switching workspace reloads the page, so nothing carries from one operator to another.
- **Live updates:** Server-Sent Events arrive through the realtime adapter (the browser's EventSource), which calls store actions. Axios is not used for streams.

### Contract (`packages/contracts`)
OpenAPI 3.1, written feature by feature during the frontend phase. TypeScript types are generated from it and never edited by hand. The backend implements the same contract and is tested against it with Schemathesis.

### Emails (`packages/emails`)
Templates M1–M10 built with React Email from the same tokens, exported as HTML with placeholders that the API fills. Previewed in Mailpit.

### API and workers (`apps/api`)
Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 (async) with Alembic, psycopg 3, uv, Ruff, a type checker (mypy or Pyright), and pytest with Testcontainers. Follow the System Architecture for:
- the job queue (PostgreSQL with SKIP LOCKED; Procrastinate is a candidate);
- LangGraph for the agent, with checkpoints in PostgreSQL;
- the model gateway and the number checker;
- Server-Sent Events for live updates;
- the storage interface.

### Data
PostgreSQL with pgvector, row-level security on `workspace_id`, monthly partitions for KPI facts, and an append-only audit log with a hash chain, as the architecture and the database design specify.

### Identity
Keycloak (OIDC; SAML federation from V1). Recommended session pattern: Next.js keeps the session in an httpOnly cookie and forwards API calls to FastAPI server-side, so tokens never reach the browser. Axios calls this same-origin path with the session cookie and never holds a token. Server-Sent Events go through the same path. Confirm this in Phase 1.

### Local infrastructure (`infra/`)
Docker Compose with PostgreSQL + pgvector, Keycloak and Mailpit (to see every email M1–M10 during development). Use pnpm workspaces for JavaScript and uv for Python. Hooks and scripts must run on Windows, macOS and Linux, so write them in Node.js, not shell.

### Field app (`apps/field`, V1)
React Native with Expo and a Kotlin telephony module, per the architecture. Not started until its phase.

---

## 5. Repository structure

```
cellscribe/
├─ CLAUDE.md                    short project memory (section 9)
├─ CELLSCRIBE_MASTER_PROMPT.md  this file
├─ .claude/                     settings, hooks, agents, skills, commands
├─ .mcp.json
├─ reference/                   read-only: design export, extracted boards, screenshots, assets
├─ docs/
│  ├─ sources/                  read-only originals, plus markdown/ conversions
│  ├─ design/                   tokens, components and patterns from the reference
│  └─ implementation/           the plan, specs, ADRs, progress, reviews
├─ apps/
│  ├─ web/                      Next.js
│  ├─ api/                      FastAPI and workers
│  ├─ field/                    Expo (V1)
│  └─ mail-edge/                edge worker for the hosted mailbox: verifies, signs, forwards (P36)
├─ packages/
│  ├─ contracts/                OpenAPI spec and generated types
│  ├─ emails/                   email templates M1–M10
│  └─ tokens/                   design tokens: one JSON source for web, emails and field (P31)
├─ infra/                       docker compose, Keycloak realm, proxy
└─ scripts/                     reference extraction, media pipeline, rule checks
```

### `apps/web/src`
```
app/                  routes only: each page composes feature components, nothing else
  (auth)/             sign-in and account recovery
  (setup)/            first-time setup
  (app)/w/[workspaceId]/...
                      the signed-in app, scoped by workspace in the URL so links in
                      emails open the right workspace (ADR 0007, F1)
  (app)/org/[organisationId]/...
                      organisation screens
  (app)/account/...   the person's own account
features/<feature>/   home, worklist, network, analyses, approvals, email-agent, reports,
                      changes, ask, knowledge, field, manager, workspaces, admin, account
  components/  hooks/  store/  services/  mocks/  schemas/  lib/
components/
  ui/                 the kit: button, input, select, card, pill, tag, table, tabs, chip,
                      switch, dropzone, progress, confidence, banner, skeleton…
  data-viz/           sparkline, trend-chart, heatmap, health-ring
  layout/             app-shell, rail, top-bar, page-header, section
  overlays/           dialog, drawer, menu, popover, confirm-dialog, toast
  feedback/           empty-state, error-state, no-permission, stale-banner…
  media/              ambient-background (image, video, shader), responsive-image
config/               navigation (one source for rail, routes, breadcrumbs, capabilities
                      and flags); the API supplies capabilities and flags (ADR 0007, F3, F4)
lib/                  Axios instance and interceptors, store helper, session, realtime
                      adapter, formatting (numbers, units, dates, time zones)
styles/               tokens.css, globals.css, motion presets
dev/                  development-only toolbar: theme, role, workspace, release flags,
                      mock scenario
```

### `apps/api/src/cellscribe`
```
main.py               app factory
core/                 config, database, security, tenancy, errors, logging, audit
modules/<module>/     intake, normalisation, analysis, ai, agent, workflow, delivery,
                      field, commercial, admin
  router.py  service.py  repository.py  models.py  schemas.py  jobs.py
workers/              job runner, scheduler
integrations/         mail, storage, model gateway, ticketing, chat channels
migrations/           alembic
tests/
```

Layering: router (HTTP only) → service (rules) → repository (database). Modules talk through services, never through each other's tables.

---

## 6. Code rules

**6.1 Comments.** No comments in code. Every code or config file that supports comments ends with exactly one short comment line that says what the file does, for example:

```
// Worklist table: issues ranked by impact, with sorting, selection and row actions.
# Approvals service: queue, approve, reject with reason, and audit every decision.
```

No other comments, no docstrings (use FastAPI `summary` and `description` parameters instead), no commented-out code, and no TODOs in code (they go to `docs/implementation/backlog.md`). Exempt: JSON, lock files, generated files and Markdown. Tool directives (lint or type ignores) only when there is no clean fix, and each one is listed in the batch report.

**6.2 Size.** One component per file. Files: aim under 150 lines, hard limit 200 (250 for tests and fixtures). Functions: under 40 lines. Split by responsibility before you reach a limit, never by cutting a file in half.

**6.3 Separation of concerns.** Route files only compose. Presentational components take props and raise events. Stores hold state and expose actions; actions call services; services are the only code that calls Axios. Feature hooks select from stores. Formatting and mapping live in `lib/`. No `fetch`, Axios call or service import inside components, and no business rules in the web tier.

**6.4 Reuse.** Search the kit before writing any component. A component used by two features moves to `components/`. Never create two components that do the same thing under different names.

**6.5 Styling.** Tailwind utilities only: no CSS Modules, and plain CSS only in `src/styles/`. Tokens only: no hex values, pixel sizes or durations outside the token files, including inside Tailwind arbitrary values. No inline styles except computed geometry (chart coordinates). No `!important` and no Tailwind important modifier. Logical properties and utilities (`ms-`, `pe-`, `start-`, `text-start`; `margin-inline-start`, not `margin-left`).

**6.6 Types.** TypeScript strict with no `any`, Zod at the boundaries, Pydantic models in the API. Generated contract types are never edited by hand.

**6.7 Naming.** kebab-case file names, PascalCase components, camelCase functions, snake_case Python, plural route segments. Screen IDs (A1…K14) appear in spec file names and test titles, not in code identifiers.

**6.8 Errors.** The API returns one error format (problem+json). The UI maps every error to a state from section 7. No stray console output.

**6.9 Security.** Secrets live only in `.env.local` / `.env` (never committed, never read by you). Permissions are enforced in the API and reflected in the UI. HTML from emails is sanitised before display. Strict security headers (content security policy, strict transport security).

**6.10 Copy.** Plain, short, sentence case, in the voice of the export. CellScribe is the only brand. Forbidden in UI copy, emails and documents: the consulting company's three-letter brand (spelled H-S-T), and the four-letter word spelled f-r-e-e together with every word that contains it.

**6.11 Accessibility.** WCAG 2.2 AA in both themes: contrast, a visible focus ring (the `--focus-ring` token), full keyboard use, correct labels and roles, live regions for progress and toasts, reduced motion respected, and solid surfaces when the user prefers reduced transparency or picks solid surfaces beside the theme setting (P43).

**6.12 Performance budgets.** Largest contentful paint under 2.5 s on a mid-range laptop, layout shift under 0.1, JavaScript per route under 300 KB compressed with gzip, every script of a first visit counted (P147), 360 KB for a page signed in with data (P169), and no more than two stacked blurred layers on screen.

---

## 7. UX quality bar

Every screen implements the shared states from the inventory:
- **Loading:** a skeleton in the page's own layout.
- **Empty:** one line on why, and the one action that fills it.
- **Error:** what failed, whether anything was lost, and a retry.
- **No permission.**
- **Partial data:** the data-health strip names what is missing.
- **Not enough data:** the note says so instead of guessing.
- **Stale:** when the data last arrived, marked amber.
- **Waiting for approval:** who must approve, and since when.
- **Offline** (field app).
- **Validation:** the message sits under the field, and what was typed is kept.
- **Success:** a short confirmation and the next step.

Also:
- Every action has a defined result and visible feedback. Destructive actions confirm (O13) and say what will be lost; external sends confirm (O6).
- Never lose typed input: an unsaved-changes guard, drafts kept on navigation, and the session-ending warning (O14).
- Times are shown in the workspace time zone with the zone named. Figures carry units and tabular numerals. Long values truncate with a tooltip.
- Tables: a sticky header, sorting and filtering where the spec asks, keyboard row selection, and the bulk action bar.
- A development-only toolbar switches theme, role, workspace, release (MVP/V1/V2) and mock scenario. A "Demo data" badge shows whenever mocks are on.

---

## 8. Motion, visual effects, images and video

### 8.1 Motion presets (from the export's tokens)
- Timing: 120 ms for hover and press, 160 ms for menus and dropdowns, 200 ms for panels and dialogs; ease-out.
- Page change: a fade with an 8 px rise.
- Rail: the active pill slides between items.
- Cards: when clickable, lift to the overlay shadow on hover, at the fast duration (P42).
- Dialogs: scale from 0.98 to 1 with a fade, over the export's plain scrim (P41).
- Toasts and notifications: slide in and slide out.
- Skeletons: the export's pulse.
- Charts: data transitions, and a single line reveal on first render.
- Analysis progress: the real workflow steps, never a fake spinner.
- Lists: no stagger until a step value is approved (P42).

Nothing loops except loaders, the pulse on the ground's dots (P157) and the sign-in ambient background. Every motion has a reduced-motion version.

### 8.2 Glass
Follow `.cs-on-image` exactly:
- On the Midnight image ground, cards, tables and the rail become glass panels (blur 24, saturation 140 %, inset highlight).
- Dialogs, menus and popovers use `cs-glass` (blur 16). Toasts and the bulk bar use the inverse colour, as the export draws them (P41).
- Cards and tables on the image are 70 % opaque, as the export draws them; glass overlays that carry data, and any new translucent surface, stay at least 86 % opaque (P41).
- Daylight uses solid surfaces, and so does every page when the user prefers reduced transparency or picks solid surfaces (P43).

Build a ground provider so components switch to glass automatically.

### 8.3 Ambient backgrounds
One `AmbientBackground` component with three modes:
- **image:** the export's background image behind the Midnight app (the default);
- **video:** only on sign-in and first-time setup. Muted, looping and inline, with the poster shown first. It pauses for reduced motion, hidden tabs and data-saver connections, and never sits behind dense data;
- **shader:** an optional slow generated gradient in the brand greens, as a lighter alternative to video.

A scrim keeps all text at AA contrast. Mobile shows the poster image instead of video.

### 8.4 Images
Images must earn their place: sign-in and setup visuals, the background ground, error pages (404, access denied) and the field app splash screen. Empty states use the icon set in a tinted circle, not photos. Serve images through next/image in AVIF and WebP at widths 640/1280/1920/2560, with blur placeholders.

### 8.5 Sourcing media from the internet
- **Media plan first (Phase 1).** List every slot with its purpose, mood words, size and format, and three candidates with links. Download nothing before I approve the plan.
- **Sources:** Pexels, Unsplash, Pixabay, Mixkit and Coverr. Use their APIs when the keys are present in `.env.local` (`PEXELS_API_KEY`, `UNSPLASH_ACCESS_KEY`, `PIXABAY_API_KEY`); otherwise use search results that I approve.
- **Licences:** check that each asset's licence allows commercial use in a product. Record the source page, author, licence and date in `apps/web/public/media/credits.json` and `CREDITS.md`.
- **Content rules:** dark, calm, green-teal or neutral tones (or graded to them). Subjects such as cell towers, antennas, cityscapes at night, fibre, and abstract signal textures. No logos or operator branding, no readable text, no recognisable faces.

### 8.6 Media pipeline
Scripts go in `scripts/media/` (Node with sharp, plus ffmpeg). Check that ffmpeg is installed, and ask me before installing anything.
- **Images:** crop, grade toward the palette (darken, green-teal tint, vignette), export AVIF/WebP/JPEG at the widths above, and generate blur placeholders.
- **Video:**
  - Trim to 8–15 s and make a seamless loop by crossfading the ends.
  - Grade like the images, and add a soft blur where text sits on top.
  - Scale to 1920 and 1280 wide.
  - Export H.264 MP4 and WebM with no audio track, plus a poster frame.
  - Budget: under 2.5 MB at 1920 wide.
- **Creating a background video from nothing:** render the shader background (8.3) in a headless browser, capture the frames, and encode them with ffmpeg.

---

## 9. Claude Code setup (Phase 0)

Check the current Claude Code documentation for the exact formats before writing these files: frontmatter fields, hook event names, matcher syntax and exit-code behaviour (a blocking exit is code 2; confirm it).

### 9.1 `CLAUDE.md` (root, under 150 lines)
- the product in one line
- the source-of-truth order
- the phase and gate rule
- the code rules from section 6 in short form
- the commands to run (dev, test, lint, typecheck)
- where the plan and the specs live
- the definition of done and the report format

Phases 2 and 4 add short `apps/web/CLAUDE.md` and `apps/api/CLAUDE.md` files with stack specifics.

### 9.2 `.claude/settings.json`
- **Allow:** reading the repository, running project scripts, tests and linters, and `git status`/`diff`/`log`.
- **Ask:** installing packages, `git commit`, Docker commands and network downloads.
- **Deny:** reading `.env*`, `git push`, force operations, deleting outside build folders, and writing to `reference/` and `docs/sources/`.

Register the hooks below in the same file.

### 9.3 Hooks
Hooks live in `.claude/hooks/*.mjs`. Each is written in Node so it runs on every platform, finishes in under 2 s, and skips quietly when a tool is not installed yet.
- **`session-start`** (SessionStart): print the current phase, batch, next step and open decisions from `docs/implementation/PROGRESS.md`.
- **`guard-bash`** (PreToolUse, Bash): block destructive commands, global installs, downloads piped into a shell, and anything that reads `.env*`.
- **`guard-paths`** (PreToolUse, file writes): block writes to `reference/**`, `docs/sources/**`, lock files, generated contract types, and anything outside the repository.
- **`after-edit`** (PostToolUse, file writes):
  1. Format the file (Prettier, or Ruff format for Python).
  2. Lint it (ESLint, or Ruff).
  3. Run `scripts/checks/` on it: the comment rule (6.1), size limits (6.2), hard-coded colours and sizes (6.5), `any` (6.6) and forbidden copy words (6.10).
  4. On a violation, exit with the blocking code and a precise message so you fix it immediately.
- **`stop-gate`** (Stop): if code changed this turn, run typecheck, lint and the unit tests of the touched package, and block stopping with the failures. Never block twice in a row: respect the flag that says the hook is already active.
- **`pre-compact`** (PreCompact): append a short state snapshot to `PROGRESS.md`.

Prove that each hook works with a sample input in the Phase 0 report.

### 9.4 Subagents
Each subagent is a file in `.claude/agents/*.md` with a sharp description, the tools it may use, and what it must return.

| Subagent | Job |
|---|---|
| `source-analyst` | Reads the sources and writes the digest, the traceability matrix and the conflicts. |
| `design-extractor` | Extracts tokens, boards, screenshots, components and patterns from the reference. |
| `spec-writer` | Writes screen, overlay and email specs from the template. |
| `frontend-builder` | Builds one screen or component of an approved batch to spec, with mocks, states and tests. |
| `design-reviewer` | Read-only. Compares built screens with the reference and the kit (screenshots, diffs, tokens, spacing, states, breakpoints, accessibility) and returns a pass/fail list. |
| `api-contract-keeper` | Owns the OpenAPI contract, the generated types, the alignment between mocks and contract, and the contract tests. |
| `backend-builder` | Builds one API module to spec: migration, models, repository, service, router, jobs and tests. |
| `qa-engineer` | Writes and runs unit, flow, visual and accessibility tests, and reports. |
| `security-reviewer` | Read-only. Reviews tenancy, permissions, input handling, secrets and dependencies. |
| `media-curator` | Owns the media plan, sourcing, licence records and processing. |

### 9.5 Skills
Each skill is `.claude/skills/<name>/SKILL.md`, plus scripts where useful.

| Skill | Covers |
|---|---|
| `reference-design` | Reading the export, the class → component map, the fidelity rules, the diff workflow. |
| `screen-spec` | The spec template (section 11) and its checklist. |
| `build-screen` | Read the spec → reuse the kit → feature folder → contract, service files (mock first), store and fixtures → all states → responsive → motion → tests → visual check → report. |
| `ui-kit` | Adding or changing a kit component: Tailwind utilities that reproduce the export's class through tokens, variants, the accessibility checklist, a gallery entry. |
| `mock-api` | Contract-first endpoints, the service and store pattern (mock service first, Axios service later), and seeded telecom fixtures: cells like NR_0412_2; availability, accessibility, retainability, mobility and throughput KPIs; 14-day series with normal bands and episodes. Scenarios: default, empty, error, partial, slow, no permission. |
| `motion-and-effects` | Presets, glass, ambient backgrounds, reduced motion and reduced transparency. |
| `media-pipeline` | Sourcing, licences, sharp and ffmpeg recipes, budgets, credits. |
| `backend-module` | Module layout, migrations, row-level security, audit, jobs, tests. |
| `visual-qa` | Playwright capture at 1920/1440/1280/1024/768/390, pixel diff for the designed screens, axe checks, the report. |
| `batch-report` | The report template (section 13). |

### 9.6 Commands
Commands live in `.claude/commands/`.

| Command | What it does |
|---|---|
| `/status` | Shows the phase, batch and open decisions. |
| `/next` | Proposes the next batch without building it. |
| `/build <batch>` | Builds an approved batch. |
| `/review <batch>` | Runs the reviewers. |
| `/spec <screen-id>` | Writes or updates a spec. |
| `/media <slot>` | Shortlists candidates for one media slot. |

### 9.7 MCP servers (`.mcp.json`)
Playwright (browser checks and screenshots) and Context7 (current library documentation). Ask me before adding others.

### 9.8 Tracking
- `docs/implementation/PROGRESS.md`: phases, batches, status and next step.
- `docs/implementation/backlog.md`: deferred items.

### 9.9 Model routing (mandatory three-model policy)
Use exclusively Fable 5.2, Opus 5.5 and Sonnet 5.5. Revised by the user on 19 Nov 2026: Fable is used sparingly, for architecture and major decisions only, and Opus runs the main thread. Revised by the user on 26 Nov 2026: Sonnet builds the frontend screens and components, and effort and session length are kept down (rules 11 to 13).

**Opus 5.5 – Lead Development Engineer (main thread).** Opus is the default model. It runs the main thread and owns:
- project and codebase analysis, and the planning documents;
- orchestration of the other models: their briefs, the integration of their work, verification;
- specs for designed and data-heavy screens;
- major frontend and backend features; complex Next.js and FastAPI implementation;
- PostgreSQL schema and migration implementation; cross-module functionality and integrations;
- complex debugging and performance optimisation; refactoring and significant code changes;
- reviewing critical implementation decisions.

Opus follows the architecture decided with Fable and introduces no unapproved architectural change. An open architectural question goes to Fable.

**Fable 5.2 – Architect, consulted sparingly.** Fable is used only for:
- architecture: product, system, frontend, backend, database and integration architecture;
- major technical decisions and complex trade-offs;
- difficult architectural problems that Opus could not resolve.

Each use is a short consultation through the `architect` subagent: Opus writes the questions with options and a recommendation and names the few files Fable may open; Fable returns a compact decision memo; Opus records the decisions in an ADR. Fable does not analyse the sources, write plan documents or specs, implement, or review routine work.

**Sonnet 5.5 – Fast Implementation Engineer.** Sonnet handles well-defined, smaller and repeatable development tasks. Use it for:
- individual UI screens and components, including every screen and component of an approved frontend batch, through the `frontend-builder`;
- routine frontend styling and responsive adjustments;
- standard API endpoints and CRUD functionality;
- routine database queries and service implementation;
- unit and integration tests;
- small bug fixes and documentation;
- independent implementation tasks with clear acceptance criteria.

Sonnet must follow the approved architecture and existing codebase conventions.

**Mandatory routing rules**
1. Start each major phase with one short Fable consultation on its open architectural questions; Opus does the analysis and planning around it.
2. Use Opus as the main thread and the primary developer for complex or important work.
3. Delegate clearly scoped, routine tasks to Sonnet.
4. Escalate unresolved architectural problems to Fable, in a short consultation.
5. Do not use Fable for analysis, plan documents, specs, implementation or routine review.
6. Do not use Opus for simple repetitive tasks when Sonnet is sufficient.
7. Do not allow Sonnet to make independent architectural decisions, and do not let Opus make unapproved ones.
8. Require implementation verification and appropriate review before considering a task complete.
9. Maintain consistent architecture across all three models: every Fable decision is recorded in an ADR or the decisions file.
10. Never silently substitute a different model if one of the three is unavailable.
11. Run the main thread at high effort, the builders and the QA engineer at medium, and scripted extraction at low. Each agent file sets its own level.
12. Give each builder run one screen or component, so its context stays small.
13. Start each batch in a new session from a short brief: `PROGRESS.md`, the batch brief and the specs it lists.

Responsibility hierarchy: Fable sets the architectural direction in short consultations → Opus leads analysis, planning and substantial implementation → Sonnet accelerates routine execution. All three models follow the same project requirements, engineering standards, approved architecture and development constraints.

How the policy maps to the subagents and commands is recorded in `docs/implementation/adr/0002-model-routing.md`.

---

## 10. Phases and gates

Every step ends with a report and a stop.

### Phase 0 — Workspace and Claude setup (no application code)
- **0.1** Inventory every file in `reference/` and `docs/sources/`. Convert the documents to Markdown in `docs/sources/markdown/` (MarkItDown through uvx, or pandoc if present). Write `docs/sources/INDEX.md`: what each file is and its rank in the source-of-truth order.
- **0.2** Extract the design reference (section 3).
- **0.3** Create the Claude setup (section 9) and prove the hooks.
- **0.4** Create the empty folder skeleton (section 5), with no packages installed.

The only tooling allowed in Phase 0 is uvx for document conversion, Playwright with Chromium for screenshots, and the MCP servers. Tell me before you first use each one.

### Phase 1 — Analysis and implementation plan (no application code)
Four reviewed steps:
- **1A** Sources digest, conflicts and decisions, system design, data model mapping, ADRs.
- **1B** Design system spec; frontend architecture, including the full route map (every screen ID ↔ route); backend architecture.
- **1C** Screen specs: one file per screen, overlay and email, written group by group (A–C, D–E, F–G, H–J, K, overlays, emails), with a stop after each group.
- **1D** Media plan, test plan, the build plan with ordered batches, and the traceability matrix.

### Phase 2 — Frontend foundation (one batch at a time)
- **2.1** Monorepo, Next.js scaffold and tooling, with lint rules for section 6.
- **2.2** Tokens, fonts, icons, themes, the ground provider, the ambient background and the motion presets.
- **2.3** The kit, plus a gallery page that reproduces each foundation board, checked with a visual diff.
- **2.4** The app shell (C1): rail, top bar, O1–O4, O14, page transitions and responsive behaviour. Stub every route so navigation works end to end.
- **2.5** The data layer: contract package, generated types, the Axios instance, the service pattern with mock services, Zustand stores and the shared store helper, fixtures, scenarios, flags, permissions, error boundaries, toasts and the development toolbar.

### Phase 3 — Screens with mock data
Default order; change it only with my approval:
1. The six designed screens: A1, D1, E6, D4, E7, F5. They must match the reference exactly, and they prove the kit.
2. Sign-in and setup: A2–A9, B1–B7.
3. The analysis flow and MVP engineer pages: E1–E5 and D7, with O5, O8, O9 and O11.
4. Email agent: F1–F4 and F6–F8, with O6 and O7.
5. Reports: G1 and G2, with O10.
6. Workspaces, account and administration (MVP): I1, I2, J1–J4, J6–J8, J10–J14, J20 and J21, with O12 and O13.
7. Email templates M1–M10.
8. V1 screens behind flags: D2, D3, D5, D6, D8–D12, G3, H1–H3, J5, J9, J15–J19, K13 and K14, with O15 and O16.
9. V2 screens behind flags: D13 and D14.

At the end of this phase, the whole product can be clicked through on demo data.

### Phase 4 — Backend foundation
- FastAPI scaffold and Docker Compose.
- Schema and migrations from the database design, row-level security and the audit chain.
- The Keycloak realm as code, and permissions.
- The job queue and scheduler, Server-Sent Events and the storage interface.
- Seed data shared with the frontend fixtures.

### Phase 5 — Backend modules
In dependency order:
1. intake
2. normalisation and data health
3. analysis (baselines, episodes, ranking, fault signatures)
4. AI (model gateway, facts packet, number checker, notes)
5. workflow (approvals, feedback, audit)
6. delivery (reports, schedules, alerts, emails)
7. email agent (states, release rules, quarantine)
8. administration
9. V1 modules, then V2 modules

Each module ships with contract tests.

### Phase 6 — Integration
- Switch each feature's services from the mock files to the Axios files behind its flag. Stores and components do not change.
- Wire the live updates.
- Run the end-to-end flows: the morning flow, the email agent, approvals and report delivery.

### Phase 7 — Field app (V1)
Built as the architecture describes.

### Phase 8 — Hardening and release
- Security review, performance budgets and an accessibility audit.
- Observability and backups.
- SaaS deployment, the self-hosted package and the signed licence.

---

## 11. The implementation document

It lives in `docs/implementation/`. No file runs over about 400 lines; split it instead.

```
00-README.md                  index and how to read the plan
01-sources-digest.md          what each source says that matters
02-conflicts-and-decisions.md open and settled decisions; adr/ holds one ADR per decision
03-system-design.md           architecture, modules, data flows, API surface, identity and
                              session, live updates, jobs, AI and agent, tenancy,
                              deployment, observability
04-data-model.md              tables → modules → endpoints, row-level security, migration order
05-design-system.md           tokens, type, spacing, radius, shadows, glass, motion, icons,
                              themes, breakpoints, components with variants and states,
                              media rules
06-frontend-architecture.md   structure, route map, navigation config, data layer, mocks,
                              flags, permissions, errors, testing
07-backend-architecture.md    structure, layering, modules, jobs, testing
screens/                      one spec per screen, overlay and email
                              (A1-sign-in.md, O6-confirm-external-send.md,
                              M4-scheduled-report.md…) and an index
09-media-plan.md
10-build-plan.md              phases, ordered batches, dependencies, acceptance criteria
11-test-plan.md
12-traceability.md            requirement → screen → components → endpoints → tables → tests
PROGRESS.md   backlog.md   reviews/<batch>/
```

### Screen spec template
Use it for every screen, overlay and email:
1. ID, name, route, release, label (confirmed / inferred / decision), and the roles that can see it and act on it.
2. Reference: the designed board, or the pattern it derives from.
3. Purpose in one sentence; entry points and exits.
4. Layout: regions, grid and widths, with the reference screenshot when there is one.
5. Components: the kit components used; new ones flagged for approval.
6. Data: every field with its type, unit and format, its endpoint and its mock fixture.
7. Actions: trigger, result, permission, confirmation, and success and failure feedback.
8. States: which shared states apply, with their exact copy.
9. Overlays opened and emails triggered (O and M IDs).
10. Responsive behaviour at desktop, laptop, tablet and mobile.
11. Motion: what moves, and when.
12. Accessibility notes.
13. Acceptance criteria (testable), the tests to write, and open questions.

### Batch template (in the build plan)
ID, goal, screens and components, dependencies, files to create, kit components reused and new, contract endpoints, fixtures and scenarios, tests, acceptance criteria, risks, size.

---

## 12. Definition of done

A batch is done when:
- every screen in it matches its spec, and the six designed screens match their reference screenshots in both themes;
- every applicable state can be reached through the scenario switcher;
- the breakpoints 1920/1440/1280/1024/768/390 behave as specified;
- typecheck, lint, unit tests, flow tests and accessibility checks (no serious violations) all pass;
- the comment rule, the size limits and the token rules pass on every file;
- the specs, `PROGRESS.md` and the traceability matrix are updated;
- the design reviewer, and the security reviewer where relevant, have no open failures.

---

## 13. Report format (end of every step)

1. What was done, one line per item.
2. Evidence: screenshots or diff images (paths), and test and check results.
3. Decisions I need to make, each with the options and your recommendation.
4. Problems found in the sources or the reference.
5. The proposed next step, with its scope and size.
6. Files created or changed.

Then stop.

---

## 14. Start

Begin with Phase 0, step 0.1. Do not write application code. When Phase 0 is complete, give me the Phase 0 report and wait.

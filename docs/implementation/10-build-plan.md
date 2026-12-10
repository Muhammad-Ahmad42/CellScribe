# Build plan

Step 1D · 20 Nov 2026. The phases after Phase 1, their ordered batches, what each depends on, who builds and reviews it, what it must meet, and roughly how long it takes. Part 2, [10b](10b-build-plan-backend-and-release.md), covers Phases 4 to 8. The test levels behind every "passes" below are in [11-test-plan.md](11-test-plan.md); the requirement each batch serves is in [12-traceability.md](12-traceability.md).

Sources: the master prompt's phases [MP 10]; `CLAUDE.md` (gates, model routing, definition of done); ADR 0002 (routing); the approved specs in `screens/`; the decisions in 02, 02b and 02c.

## 1. How every batch runs

1. **Approved scope.** A batch starts only when the user says "go" or names it, and touches only its own scope [MP 10; CLAUDE.md].
2. **Read first.** The batch's specs, the decisions they cite, and current documentation for each library used, recorded in an ADR before any config or code [CLAUDE.md].
3. **Build.** The builder named below, one component per file, files under 200 lines, tokens only, the data path of `CLAUDE.md`.
4. **Check.** Rule checks, typecheck, lint, unit and flow tests, the visual and accessibility checks the batch carries [11].
5. **Review.** By a different run than the one that built it: the design reviewer for screens, the security reviewer where the batch touches the API, the session, email, uploads or dependencies [ADR 0002].
6. **Report and stop.** The batch report (the `batch-report` skill), `PROGRESS.md` and the traceability matrix updated; then a stop until the user approves.
7. **Commit.** Locally, with a conventional message, once the user approves the batch. Never pushed [CLAUDE.md].

**Asking first.** Every install, every dependency outside the batch, every download (fonts, media, model weights), every account (EAS, a mail provider) and every deleted file is asked for, with its name, source and size, before it happens [CLAUDE.md; MP 10].

## 2. Before Phase 2: one architect consultation

The open architecture questions of step 1 go to the `architect` subagent (Fable 5.2) in one brief, as ADR 0002 sets. The brief groups them so the memo comes back short:

| Group | Questions | Where they are |
| --- | --- | --- |
| Data layer and frontend | 06 Q20 (shared overlays), Q21, Q22, Q25; the session's activity and tabs (O14-Q2) | 06 §18; 02b §5 |
| Tenancy and identity | Organisation reads, memberships, `assign_workspace_admin`, deactivation in one realm, support people's names | 02b §3 |
| Analysis and data | The analysis run, the load's grain, shared lists, upload scanning | 02b §1 |
| Email agent and approvals | Jobs, the agent's reads, sanitising, care agents, quarantine, complaints, reports; reviewers as a pool or rotation | 02b §2, §3 |
| Field app | FA-8 to FA-17: the device token, public field settings, ending access, background sync, the sync protocol, over-the-air updates, the speed-test token, offline tiles, the code's workspace | 06c §11; 02b §4 |
| Emails | E-A1 to E-A5: filling, one message per address, the logo in mail, recording sends, organisation-level sends | 05c §7; 02c §1 |
| Backend | 07 §17 items 7 and 8 | 07 §17 |

Opus writes the brief, records the memo's decisions in an ADR (0010), marks each "proposed" until the user approves it, and updates the plan files the decisions touch. Size: one working session.

## 3. Phase 2 · Frontend foundation

| Batch | Scope | Depends on | Builder · reviewers | Done when | Estimate |
| --- | --- | --- | --- | --- | --- |
| 2.1 | The pnpm monorepo, the Next.js scaffold, TypeScript strict, ESLint and Prettier with the rules of MP 6, Vitest and Playwright set up, the one pinned Playwright container for pixel diffs (P116), the CI workflows run locally (P117), the hooks' commands named in `CLAUDE.md` working | The consultation; the user's approval of the installs | Opus · Opus review | `pnpm run typecheck`, `lint` and `test` pass on an empty app; the rule checks pass; the versions recorded in ADR 0006 | ½ day |
| 2.2 | `packages/tokens` (P31) generating the Tailwind theme, the email literals and the phone theme; fonts self-hosted after the download is approved (P15, B2); icons; both themes; the ground provider and `AmbientBackground`; motion presets; reduced motion and reduced transparency; solid surfaces (P43) | 2.1; the media plan's ground slot approved | Opus · design review | The token output matches `docs/design/tokens.json`; both themes switch without a flash; no literal outside the token files | ½ to 1 day |
| 2.3 | The kit (05 §10 and §10.1, with P57, P64, P65, P95, P104) and a gallery page that redraws each foundation board, checked by a visual diff | 2.2 | Opus for complex parts (Table, Dialog, Drawer, Menu, charts); Sonnet for simple parts and gallery entries · design review | Every kit part has its variants, states, keyboard use and axe pass in both themes; the gallery matches the boards within the tolerance of 11 | 1½ to 2 days |
| 2.4 | The app frame C1: rail, top bar, sheet, bottom bar, the settings menu (P71), O1 to O4 and O14, page transitions, every route stubbed so navigation works end to end | 2.3 | Opus · design review | C1's acceptance criteria pass at the five widths; every route of 06b answers with its stub or A8 or A9 | 1 day |
| 2.5 | The data layer: the contract package and generated types, the Axios instance, the service pattern with mock services, Zustand stores and the store helper, fixtures, scenarios and the development toolbar, flags, permissions, error boundaries and toasts | 2.4; the consultation's data-layer decisions (06 Q20) | Opus; Sonnet for fixtures · Opus review | A sample feature runs fixtures → mock service → store → component; every shared state is reachable from the toolbar; no component imports a service | 1 day |

**Order changed on 21 Nov 2026 (P144):** 2.5 runs before 2.4. The frame's session, capabilities, counts and live events are 2.5's data layer, so 2.5 builds them as its sample feature and 2.4 then builds the frame on those stores and meets all of C1's criteria. B51's approved fixes open 2.5.

**Phase 2 total: about 4 to 6 working days.**

## 4. Phase 3 · Screens on demo data

Order as the master prompt sets it; a change needs the user's approval [MP 10]. Each batch builds its screens to their specs, with every state reachable from the scenario switcher, at the five widths, in both themes.

| Batch | Scope | Depends on | Builder · reviewers | Done when | Estimate |
| --- | --- | --- | --- | --- | --- |
| 3.1 | The six designed screens: A1, D1, E6, D4, E7, F5 | Phase 2; backlog B3's reference set without release tags and with the corrections of P58, P69 and P100 | Opus · design review | Each matches its reference at 1440 in both themes within 0.1 %, with a side-by-side capture and a diff image | 2 to 3 days |
| 3.1a | The frame's follow-ups the user approved with 3.1: the wide breakpoint from 1600 (P156), the pulse on the ground's dots (P157), and the tooltips for cut names (B58, missed in 3.1) | 3.1 | Opus · design review | The 1440 captures do not change; 1920 joins the test widths and each spec's §10 has a wide row; the pulse is off under reduced motion and reduced transparency and in captures | about ½ day |
| 3.2 | First the unsaved-changes guard (B57, P162), the lazy-part boundaries (B64), the drawn contrast (P161) with text on the image's dots (P174), running text's width on wide screens (P171), D4's edit limit (B65) and the menus' axe findings (B66); then sign-in and setup: A2 to A9, B1 to B7, with O12, moved here from 3.6 (P176) | 3.1a; 3.1 (A1 proves the auth layout) | Sonnet for routine pages, Opus for B5 · design and security review (the session, invitations) | Each spec's criteria; the setup checklist runs end to end on fixtures | about 2 days |
| 3.3 | First the parts a person opens on `lib/chunks` (B69), one shared "in place" part (B70) and the icon tables split per page (B73, P188); then the analysis flow and MVP engineer pages: E1 to E5, D7, with O5, O8, O9 and O11 | 3.1 (E6, D4); 3.2 | Opus for E2, E3 and O11; Sonnet for E1, E5 and D7 · design review | Upload to results runs on fixtures; O11 stays across pages | about 2 days |
| 3.4 | The email agent: F1 to F4, F6 to F8, with O6 and O7 | 3.1 (F5) | Opus for F3 and F7; Sonnet for the rest · design and security review (email HTML) | Held mail shows as text only (P66); every reply action reaches its state | about 2 days |
| 3.5 | Reports: G1 and G2, with O10 | 3.3 | Sonnet; Opus for G2 · design review | O10's drawer and its schedule part follow P103; O9 exports | about 1 day |
| 3.6 | Workspaces, account and administration (MVP): I1, I2, J1 to J4, J6 to J8, J10 to J14, J20, J21, with O13 (O12 came in 3.2, P176) | 2.4 (the settings menu) | Sonnet for routine pages; Opus for J10, J11 and J14 · design and security review (roles, support grants) | Every settings page follows P71; every write confirms as its spec says | 2 to 3 days |
| 3.7 | Email templates M1 to M10 in `packages/emails` on the frame of 05c | 2.2 (email literals) | Sonnet; Opus for M4 and M6 · design review | 05c §6's tests pass for every variant; React Email's own preview shows each one, and Mailpit does once 4.1 brings it in | about 1 day |
| 3.8 | V1 screens behind flags: D2, D3, D5, D6, D8 to D12, G3, H1 to H3, J5, J9, J15 to J19, K13, K14, with O15 and O16 | 3.1 to 3.6 | Sonnet for routine screens; Opus for D5, D6, D10, K13 and K14 · design review | Each flag off hides its screens and parts; on, each spec's criteria pass | 3 to 4 days |
| 3.9 | V2 screens behind flags: D13 and D14 | 3.8 | Sonnet · design review | As 3.8 | about ½ day |

**Phase 3 total: about 15 to 19 working days.** At its end, the whole product can be clicked through on demo data [MP 10].

## 5. The frontend schedule

| Part | Working days | Note |
| --- | --- | --- |
| The consultation and its ADR | 1 | Before Phase 2 |
| Phase 2 | 4 to 6 | Five batches |
| Phase 3, MVP batches (3.1 to 3.7) | 11 to 14 | Seven batches |
| Phase 3, V1 and V2 batches (3.8, 3.9) | 3½ to 4½ | Two batches |
| **The web frontend on demo data** | **about 20 to 25** | 14 batches, each with a report and the user's approval |

- **A working day** is one day of batches run until the usage limit, as in this project so far.
- **Calendar time.** With each batch reviewed within a day, about 4 to 6 weeks for the whole web frontend, or 3 to 4 weeks for the MVP batches alone.
- **What stretches it.** The pixel match of the six designed screens, review-and-fix rounds, usage limits, and installs or downloads waiting for approval.
- **Not included.** Connecting to the real API (Phase 6, after Phases 4 and 5) and the field app (Phase 7): see [10b](10b-build-plan-backend-and-release.md).

## 6. Risks to the frontend schedule

| Risk | Effect | What reduces it |
| --- | --- | --- |
| The reference set without release tags is not ready (B3) | 3.1 cannot prove its pixel match | Build it at the end of Phase 2, from the clean boards, with the P58, P69 and P100 corrections |
| Fonts not approved for download (P15) | 2.2 renders with stand-in fonts and 3.1's diff fails | Ask at the start of 2.2 |
| An open architecture answer changes the data layer | 2.5 and later batches rework | The consultation comes first; its decisions are applied before 2.5 |
| A kit part the specs need is missing | A screen batch stops to propose it | 2.3 builds every part named in 05 §10 and §10.1 and in the specs' §5 |
| Usage limits mid-batch | A batch spans two days | Batches are sized to finish in one day; a stopped agent resumes where it stopped |

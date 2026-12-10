# Conflicts and decisions

Step 1A · 19 Nov 2026. Every place where the sources disagree, or where something is undecided, with the options and a recommendation. Nothing here is settled silently: a row moves to "Settled" only when the user says so, or when a higher-ranked source already decides it.

IDs: **S** settled, **P** open (found during the work), **I** open (the Screen Inventory's own decisions). An ADR in `adr/` records each settled architectural choice. On 19 Nov 2026 the user accepted the recommended answers to most open rows; they are listed under "Accepted on recommendation" in section 1 and stay in sections 2 to 7 for the record.

## 1. Settled

| ID | Decision | Settled by | Record |
| --- | --- | --- | --- |
| S1 | Look and feel follows the design export (Midnight glass), not the Pearl, Ink and Forest palette of the master design instruction and correction 1 of the Screen Inventory | Master prompt, section 2, conflict 1 | `docs/design/` |
| S2 | The web app is Next.js as a thin UI layer, not the Vite single-page app of the System Architecture | Master prompt, conflict 2 | ADR 0003 |
| S3 | Release tags and the background switch in the export are design notes: releases become feature flags, the switch becomes the theme setting | Master prompt, conflict 3 | — |
| S4 | Email agent release rules: routine internal replies go out on their own; external replies, complaints, P1 tickets and changes wait for approval. E7 and F5 in the export already show this | Master prompt, conflict 6; Product plan · What it handles | — |
| S5 | Eight roles plus integration keys | Master prompt, conflict 7; Architecture · Security | — |
| S6 | Zustand for state and Axios for API calls, on one data path | The user, 19 Nov 2026 | ADR 0004 |
| S7 | Three-model routing: Fable 5.2, Opus 5.5, Sonnet 5.5 only | The user, 19 Nov 2026 | ADR 0002 |
| S8 | KPI facts live in monthly PostgreSQL partitions with rollup tables, not TimescaleDB as the Product plan's technology table says | Master prompt, section 4 (Data); Architecture · Key decisions 4 | — |
| S9 | Reports go out in Excel and PDF. The "PDF and Word" wording in the Database and Interface Design (endpoints table, design system) is not followed | Master prompt, section 1; Product plan · Functionality map; Screen Inventory · G2 | — |
| S10 | The contract is written first, by hand, feature by feature, and the backend is tested against it. The Database and Interface Design generates the OpenAPI document from the code; here the code must match the contract instead | Master prompt, section 4 (Contract) | — |
| S11 | Severity is Critical, Major, Minor. The Product plan's Critical, Warning, Normal comes from the earlier decks; "warning" remains the name of the amber status colour | The export; Database and Interface Design · Schema definitions (`analysis.issue.severity`) | — |
| S12 | Tokens, radii and motion follow the export, not the token list in the Database and Interface Design (radius 4 and 8, motion 150 to 250 ms) | Source-of-truth order: look and feel | `docs/design/tokens.json` |
| S13 | The top bar is 64 px on screens. The bare class default of 56 px, shown on the Spacing board, stays the component default; the app shell sets 64 | Measured in step 0.2; master prompt, section 3 | `docs/design/patterns.md` |
| S14 | Phase 0 choices accepted with "go": the standard-library converter, `git init` without a commit, Playwright 1.64.1 in `scripts/reference/` | The user, 19 Nov 2026 | `PROGRESS.md` |
| S15 | Model routing revised: Opus 5.5 runs the main thread and does analysis, planning and substantial work; Fable 5.2 is consulted sparingly, for architecture and major decisions only, through the `architect` subagent | The user, 19 Nov 2026 | ADR 0002 (revised) |
| S16 | Tailwind CSS for all styling: components use Tailwind utilities through theme tokens; no CSS Modules; plain CSS only in `src/styles/` for the Tailwind entry, the tokens and a few recipes | The user, 19 Nov 2026 | ADR 0008 |

### Accepted on recommendation (19 Nov 2026)

The user asked to start step 1B on the recommended answers. These are now decided; any of them can be reopened.

| ID | Accepted answer |
| --- | --- |
| P1 | "Top issues" on Home in the MVP, linking to Analysis results; Key KPIs and Network health in V1 |
| P2 | Sign-in pages as a Keycloak theme built from the same tokens and components; in Phase 3 they are built in Next.js on mock services; A6, A8 and A9 stay in Next.js |
| P3 | Reviewer and Manager approve notes; Engineer edits and gives cause feedback |
| P6 | The boards' four layouts: full rail from 1280, icon rail from 1024, menu sheet from 768, bottom bar below |
| P7 | Every value the export writes without a token gets a name in a component-token layer; no new value |
| P8 / I5 | Cases are left out and so are their links; a change is registered on its own in V1 |
| P12 | Inside cards the board's form; the icon form only for full-page empties |
| P13 | Pixel-match tolerance of 0.1 % per capture, set in the test plan |
| P16 | A second reference set without release tags before batch 3.1 |
| P17 | React component functions are exempt from the 40-line limit |
| P19 | ADR 0001's choices stand |
| P21 | The job queue as the source defines it |
| P22 | A new `agent` schema for the agent module's tables |
| P23 | ADR 0005: the session lives in the web tier |
| P24 | `core/` owns the `core` and `audit` schemas; `admin` is the layer over them |
| P25 | The designed screens are built to the reference with the release set to V1; each spec states what the MVP hides |
| P27 | A minimal site and group upload in the MVP; the full Sites and cells page, neighbours and the map in V1 |
| P28 | Small inferred tables in the owning modules, named in step 1B |
| N1 | The daily reply goes out on its own, with notes not yet approved marked "pending review"; reviewer-first can be switched on in J10 |
| N2 | MVP agent: classify all seven types; reply to reports and requests; draft complaint answers for approval; hand the rest to a person. External sends and O6 in V1 |
| N3 | Approvers are named per item type in J10; the roles stay eight |
| N8 | Items only the database design has are out of scope until approved |
| N12 | Approval types cover notes, the reply kinds and recipient-list changes |
| N13 | The organisation admin manages members |
| N14 | The impact score ranks; the count with its unit is what people see |
| N16 | Reports and runs keep their own kinds |
| N17 | Stale after 26 hours by default; a sample dataset stays a proposal |
| N18 | Audit events keep versions and hashes for the full period; prompt text follows the 90-day rule |
| N19 | A parse failure is part of M10; an escalation is an M8 reminder; an audit digest email is a proposal |
| DM2 | The MVP loads daily facts only; hourly facts arrive in V1 |
| DM4 | A record that groups cell episodes into one network-wide episode, in the MVP |
| DM8 | Issue triage states are V1 |
| DM9 | Where the table catalogue and the DDL differ, the DDL is followed; the job dedupe key carries the workspace |
| DM11 | The Workspaces page reads one workspace at a time |
| I1 to I4, I6 to I11 | The Screen Inventory's recommendations |

Not taken by the "go":

- **P9.** The master design instruction was not supplied. The plan goes on with what the inventory quotes from it, and is revisited when it arrives.
- **P14.** The eleven kit proposals are written in step 1B and come back for approval with its report.
- **P15.** The plan stands; the font download itself is asked for at step 2.2.
- **P18.** The two command names are tried in a new session first.
- **P20.** Replaced by the revised routing (S15).
- **N6 and N15.** They need a senior RF engineer or the sample workbook (backlog B13 and B14).
- The questions for the first pilot (section 8).

### Approved with the step 1B report (19 Nov 2026)

The user approved step 1B and every recommended answer below ("Approve all"). The rows stay in section 9 for the record.

| ID | Approved |
| --- | --- |
| P14 | The eleven kit components (05, section 10.1) |
| P29 | ADR 0007 and ADR 0009 |
| P30 | The CellScribe team creates organisations with a command-line tool through `cs_operator`; the install script does it when self-hosted |
| P31 | The `packages/tokens` package |
| P32 | Support grants last 24 hours by default and 7 days at most, renewable by the admin |
| P33 | An author may approve their own item, except a recipient-list change; every approval records who edited and who approved |
| P34 | No hosted demo for now |
| P35 | Unsent drafts kept in tab-scoped session storage, under the conditions in ADR 0009, C14 |
| P36 | The `apps/mail-edge` folder |
| P37 | Vendor support is off by default when self-hosted (the customer may create a support user and grant access); air-gapped installs get the diagnostic bundle only |
| P38 | Sentry's hosted service for SaaS error reports, scrubbed; self-hosted installs keep errors local |
| P39 | Plural route segments for collections only; features never import each other, and shared code moves to `components/` or `lib/` |
| P40 | The approver named for complaint replies in J10 may hold the Care agent, Reviewer or Manager role; Managers approve when nobody is named |
| P41 | Follow the export: panels on the image at 70 %, a plain scrim, toasts on the inverse colour; 86 % for glass overlays that carry data and any new translucent surface |
| P42 | The durations proposed in 05 §8; the card lift to the overlay shadow at the fast duration; no list stagger until a step is approved |
| P43 | A "solid surfaces" setting beside the theme, in J1 and the user menu |
| P44 | Native checkboxes; Radix only where a mixed state is needed |

Still open: P9, P15, P18, N6 and N15, and the questions for the first pilot (section 8).

### Approved with the group A to C report (19 Nov 2026)

The user approved all thirteen decisions from step 1C's first group as recommended ("Approve all"). The rows stay in section 12 for the record.

| ID | Approved |
| --- | --- |
| P45 | Account security:<br>· an invitation lasts 7 days;<br>· a password has 12 to 128 characters and is not the email address or a common password, with no character-type rules and no expiry; a self-hosted realm may set its own;<br>· the verify link works once, for 24 hours, and can be resent after 60 seconds;<br>· the reset link works once, for 60 minutes, and ends the person's other sessions;<br>· 5 wrong passwords in a row lock the account for 15 minutes;<br>· A7 says "disabled" only after the right password |
| P46 | No "Request access" button in the MVP; A8 says whom to ask (deviation D2; backlog B26) |
| P47 | The admin picks the part of the mailbox address before the @, and the deployment fixes the domain |
| P48 | A workspace's region is open text naming the part of the network it covers; `data_region` comes from the deployment and the contract |
| P49 | The required setup steps are connect data, a first file, data health and the schedule; the API works out each step's state from the data |
| P50 | B2's form also opens from the settings menu's organisation group |
| P51 | The CellScribe team adds a second organisation admin through `cs_operator` in the MVP (backlog B27) |
| P52 | B2's and B3's field rules and defaults |
| P53 | Organisation and account pages show the last workspace's rail, with Settings current; this answers 06 Q4 |
| P54 | A "Live updates paused" pill appears after the event stream has been down for 30 seconds |
| P55 | The rail stays in view; the sticky bars stack at `--z-sticky`, below the dialog layer; counts over 99 show "99+"; the sheet slides in from its edge |
| P56 | While an overlay is open, the glass top bar keeps its fill without its blur, so the overlay stays glass; 05 §7 is amended |
| P57 | Six kit components: `AuthShell`, `AuthCard`, `SkipLink`, a labelled `Divider`, `PasswordRules` and `ChoiceRow` (05 §10.1) |

Approved with the group D and E report (20 Nov 2026): P58 to P64, all as recommended; with the group F and G report (20 Nov 2026): P65 to P70, all as recommended; with the group H to J report (20 Nov 2026): P71 to P85, all as recommended; with the group K report (20 Nov 2026): P86 to P94, all as recommended; with the overlays report (20 Nov 2026): P95 to P105, all as recommended. The tables are in [02b §1 to §5](02b-decisions-step-1c.md); with the emails report (20 Nov 2026): P106 to P113, all as recommended, in [02c](02c-decisions-step-1c-emails.md); with the step 1D report (20 Nov 2026): P114 to P120, all as recommended, in 02c §2; with the Phase 2 consultation (20 Nov 2026): ADR 0010 and P121 to P128, all as recommended, in 02c §3.

## 2. Open: scope and behaviour

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P1 | **Home (D1): top issues in the MVP or in V1.** The inventory's D1 row puts top issues in V1; its own decision 1 recommends ranked issues on Home in the MVP; the export tags the card V1 | (a) "Top issues" on Home in the MVP, linking to Analysis results; Key KPIs and Network health stay V1. (b) All three cards in V1; MVP Home shows the load, the report and approvals only | (a). The ranked issues already exist after every run, so the card needs no new data. The card's link reads "Open results" until the worklist arrives in V1 |
| P3 | **Who approves a note.** Architecture: the Reviewer approves, the Engineer edits. Product plan: "Engineer approves, edits or rejects each note". Export E7: "Notes on critical and major issues: assigned engineer" | (a) Reviewer and Manager approve; Engineer edits and gives cause feedback. (b) The engineer assigned to the issue approves | (a). It follows the Architecture's role table, which the inventory repeats. E7's label becomes "assigned reviewer" |
| P8 / I5 | **Cases.** The Database and Interface Design has case tables, endpoints, a Case screen and flows built on cases; the Product plan has no case function; the inventory leaves Cases out | (a) Leave out: no Cases area, no case tables until approved; issues carry their own triage state. (b) Keep cases as the workflow object from V1 | (a), as the inventory recommends. More hangs on it than the three case tables: mail threads (an MVP table), ticket links and field visits all point at a case; a change can only be registered under a case; and a complaint entered by hand exists only as a case. With (a), those links are left out and a change is registered on its own in V1 |
| I1 | **Worklist page in the MVP or in V1** | (a) V1, with the web workspace. (b) Bring D2 and O15 into the MVP | (a), the inventory's recommendation, with P1 (a) |
| I2 | **Landing page and product overview** (2 screens) | (a) Keep them on the product's own website. (b) Build them in the app | (a), the inventory's recommendation |
| I3 | **Self sign-up** (1 screen) | (a) Invitation only. (b) Add sign-up | (a), the inventory's recommendation |
| I4 | **MSP portfolio view** (1 screen). The Database and Interface Design describes a nightly table of aggregates; the Architecture forbids reading across workspaces | (a) Leave out; the MSP moves between workspaces with the switcher. (b) Build it on nightly aggregates after a security review | (a), the inventory's recommendation |
| I6 | **Model quality page** (1 screen) | (a) Keep results internal, review in V1. (b) Show them to clients | (a), the inventory's recommendation |
| I7 | **Global search** (1 overlay) | (a) V1, current workspace only. (b) MVP. (c) Never | (a), the inventory's recommendation |
| I8 | **SFTP and scheduled pulls in the MVP.** The plan lists them in MVP intake; the Architecture adds them after uploads and the mailbox | (a) Uploads and mailbox in the MVP; SFTP later. (b) SFTP in the MVP | (a) unless the first pilot's reports do not arrive by email |
| I9 | **How confidence is shown** | A word with its percentage, as the export draws it ("High · 82%") | Accept the form. The cut-offs between high, medium and low are still to be agreed with senior engineers |
| I10 | **Default theme for PDF reports** | (a) Light by default, dark on request. (b) Dark by default | (a), the inventory's recommendation |
| I11 | **White-label scope** (V2) | Partners change name, logo and main colour across workspace, reports, emails and field app; status colours stay fixed | Accept, as the inventory recommends |
| P25 | **Parts of the designed screens that need V1 data.** D4 has a "by hour" view (hourly data is V1), cites an alarm file (alarms are V1) and a ring of sites (topology is V1); F5 shows an external reply (V1) | (a) Build the designed screens to match the reference with the release set to V1, and derive the MVP state in the specs. (b) Redraw the MVP states first | (a). Each spec states exactly what the MVP hides |
| P27 | **Site and cell data in the MVP.** The Architecture's integrations table lists the site database upload as MVP; the Product plan puts the site and topology layer in V1 and the inventory puts Sites and cells (J9) in V1. Complaints (F8) are MVP and match a place to serving cells, which needs site coordinates and, for an address, the geocoder | (a) V1 only; MVP complaints are matched by cell or site name. (b) A minimal site upload in the MVP (site, cell, coordinates, band, sector); the full Sites and cells page, neighbour lists and the map stay V1 | (b). Without coordinates the MVP complaint flow cannot do what F8 and the plan's worked example describe |
| P28 | **Data the MVP screens need that the table catalogue does not list**: schedules and alert rules (J12), the action library (J13), email agent settings with the sender allowlist and release rules (J10), invitations (J3, A2), notification preferences (J2), fault signature definitions (D7), branding (J20). The catalogue offers only `core.workspace.settings`, `core.feature_flag` and `intake.source` | (a) Small tables in the owning modules for anything with rows or history; plain options in the workspace settings. (b) Everything in the workspace settings | (a). The needs are listed in the data model mapping (section 9.3); the tables themselves are named in step 1B and marked inferred |

## 3. Open: architecture

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P2 | **Sign-in pages (A1 to A7) with Keycloak.** Keycloak serves the pages of an OIDC flow | (a) A Keycloak theme built with Keycloakify from the same tokens and components. (b) Pages in Next.js that send the password to Keycloak directly. (c) Keycloak's default theme with a logo | (a). It keeps sign-on, MFA and federation working and can match the design. In Phase 3 the pages are built in Next.js on mock services to prove the design; the same components feed the theme in Phase 4. A6, A8 and A9 stay in Next.js |
| P23 | **Session pattern** | See ADR 0005: the session in the web tier, tokens never in the browser | Confirm ADR 0005 |
| P21 | **Job queue.** The Database and Interface Design defines its own `core.job` table, claim query, dedupe key and lock rule; the master prompt names Procrastinate as a candidate | (a) The queue as the source defines it. (b) Procrastinate | (a). The source's design is already specified and tested, and a job must commit with the data that caused it |
| P22 | **Tables of the agent module.** The master prompt lists `agent` as a module; the source keeps `agent_run` and `tool_call` in schema `ai` | (a) Keep them in `ai`; the agent module reaches them through the AI service. (b) Move them to a new `agent` schema | (b). One module then owns one schema, as the Architecture's rules ask |
| P24 | **The admin module and the platform schemas.** The Architecture has a shared "platform" module owning `core` and `audit`; the master prompt has a `core/` package and an `admin` module | The `core/` package owns the `core` and `audit` schemas; the `admin` module is the HTTP and service layer over them | Accept |
| P20 | **Model routing in practice** | Replaced by the user's revision of 19 Nov 2026 (S15) | — |

## 4. Open: design system and build rules

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P6 | **Responsive rail.** The prototype flips the rail at 800 px; the Navigation and Spacing boards and C1 define four layouts | (a) The boards: full rail from 1280, icon rail from 1024, menu sheet from 768, bottom bar below. (b) The 800 px flip | (a) |
| P7 | **Values the export writes without a token** (`docs/design/literal-values.md`) | (a) Name every such value in a component-token file, adding no new value. (b) Allow a fixed list of literals in component styles. (c) Round them to the existing scale | (a). Rule 6.5 then holds and the screens still match; (c) would break the pixel match |
| P12 | **Empty states.** The Cards board has no icon; section 8.4 asks for an icon in a tinted circle | (a) The board's form inside cards; the icon form for full-page empties. (b) Icons everywhere | (a) |
| P13 | **Pixel-match tolerance.** Two renders of one page differ by up to 0.01 % | A stated share of differing pixels per capture | 0.1 %, set in the test plan |
| P14 | **Eleven screen-only classes** need kit components (`docs/design/components.md`) | Approve the proposals in step 1B | Approve in 1B |
| P15 | **Fonts.** The export holds partial font files | Download the full Inter, JetBrains Mono and Noto Sans Arabic families at step 2.2 | Approve the download at 2.2 |
| P16 | **Reference without release tags.** The screenshots show "V1" and "V2" tags the product must not show | Generate a second reference set from the clean boards with the tags removed | Do it before batch 3.1 |
| P17 | **Function limit and components** (rule 6.2) | (a) Exempt React component functions; the 200-line file limit covers them. (b) Apply 40 lines to components too | (a) |
| P18 | **Command names.** `/status` and `/review` may collide with built-in commands | Rename to `/progress` and `/review-batch` if they collide | Try them, then decide |
| P19 | **Choices in ADR 0001** | `env.example`, an editable source index, scratch folders, guards that fail closed | Confirm |

## 5. Open: process

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P9 | **Missing sources.** The master design instruction, the requirement documents and the pitch decks are not in `docs/sources/` | (a) Supply the master design instruction now. (b) Go on with what the inventory quotes from it | (a) before step 1B, where its UX and accessibility rules matter most |

## 6. Found by the sources digest

The digest (`01-sources-digest.md`, section 8) lists nineteen further differences, N1 to N19. Each is taken up here.

### Settled by a higher-ranked source

| ID | Difference | Outcome |
| --- | --- | --- |
| N4 | Severity scales | S11: Critical, Major, Minor, as the export and the database design have it |
| N7 | Navigation and start page: the inventory's 17 areas with Home, against the database design's 8 rail areas with the Worklist as home | The inventory and the export's rail win (rank). Home is the start page. A start page per role is set in the route map (step 1B) |
| N9 | Field app: 12 screens, checklists and photos in V2, sign in then code (inventory), against the database design's 7-screen map and the Architecture's V1 photos | The inventory wins (rank): 12 screens, K10 to K12 in V2, the offline queue (K8) in V1. Revisited when Phase 7 is planned |
| N10 | The 10-minute target: "a reviewed draft" in one line of the Architecture, "draft" everywhere else | The target ends at the draft (Product plan · Success metrics) |
| N11 | The plan's technology table (TimescaleDB, Llama, private deployment "from day one") | S8 and the Architecture's decisions; self-hosted installs are V1 (Product plan · Functionality map) |

### Open

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| N1 | **Is the daily reply sent before a reviewer sees it?** The plan sends it to the approved internal list on its own; the Architecture says pilots add a reviewer step at the "advise" level | (a) Sent on its own by default, with notes not yet approved marked "pending review", as E6 in the export shows; a workspace can switch to reviewer-first in J10. (b) Reviewer-first by default | (a). It is the settled rule S4, and J10 already holds the release rule per email type |
| N2 | **Which email types the MVP agent acts on.** The inventory makes Complaints (F8), Confirm external send (O6) and all seven types MVP; the plan's roadmap puts complaints and tickets in V1 and its autonomy table puts external replies in V1 | (a) MVP: classify all seven; reply to KPI reports and analysis requests; draft complaint answers for the care lead; hand the other four types to a person. External sends and O6 switch on in V1. (b) Everything the inventory tags MVP is live in the MVP | (a). Alarm, change and regulator emails depend on V1 functions. O6 is built with F5 and stays behind the V1 flag |
| N3 | **The care lead.** Named as the approver of complaint replies in four sources, but not one of the eight roles. E7 in the export also names a "NOC duty manager" and a "change board" | (a) Approvers are named people or lists, set per item type in J10; their role must allow approval. (b) Add roles | (a). The roles stay eight (S5). It needs a small table of approver assignments (P28) |
| N5 | **Cell groups in the MVP.** E2, G1, O10, J12 and M5 are MVP and work on groups | Part of P27: the minimal site upload also carries group membership | With P27 (b) |
| N6 | **Baseline shape.** "By hour and weekday" (plan, inventory D5) against a 28-day window with a median per local hour and no weekday (database design). The MVP has daily data only | (a) The database design's shape; in the MVP a daily baseline per cell and KPI; the weekday question goes to the analysis design. (b) Add weekday now | (a). Settle the weekday question with a senior RF engineer before Phase 5, step 3 |
| N8 | **Items only the database design has:** test plans, saved questions, group trends, manual complaint entry, client webhooks | (a) Out of scope until approved. (b) Add screens | (a). Manual complaint entry is the one worth a second look, since not every care team forwards email |
| N12 | **What can be approved.** E7 lists notes and complaint replies; the approval table's types do not. A recipient-list change approval (J11) is in neither | Extend the approval types to cover notes, the reply kinds and recipient-list changes | Accept; recorded as inferred in the data model |
| N13 | **Who manages members.** Organisation admin only (inventory, Architecture) or the workspace admin too (database design) | (a) Organisation admin only. (b) Both | (a), by rank |
| N14 | **What "impact" is.** Users or attempts affected (plan, inventory, the export's "4,812 failed") or a score such as 0.83 (database design) | Keep both: the score ranks; the count with its unit is what people see | Accept; the count and unit are inferred fields |
| N15 | **Cause names.** No source lists them: three classes, eight signature families, or codes such as `x2_link_fault` | A two-level list: the eight families, then specific causes per workspace | Accept the shape. The real list needs the sample workbook or a senior RF engineer; fixtures use the export's values |
| N16 | **Report kinds.** Daily, weekly, monthly, on demand (inventory G1) against the run kinds daily, ad hoc, verification | Reports get their own kind and period; runs keep theirs | Accept |
| N17 | **Stale and empty.** The database design adds a 26-hour stale limit and a sample dataset in a new workspace | (a) Take 26 hours as the default limit; treat the sample dataset as a proposal. (b) Take both | (a) |
| N18 | **Prompts in the audit trail** against 90-day prompt retention | Audit events keep versions and hashes for the full audit period; prompt and output text follow the 90-day rule | Accept |
| N19 | **Messages beyond the ten emails:** a daily audit digest, a parse-failure notice, an escalation notice | (a) Parse failure is a case of the service alert (M10); escalation is a reminder of the approval request (M8); the audit digest is a proposed eleventh email. (b) Three new emails | (a) |

### Values no source gives

To be proposed with each spec in step 1C: the idle time before a session ends, the resend timer on Verify email, the confidence below which the agent asks the sender, the escalation timer on a waiting approval, and the lists of reject reasons (the export shows three such lists).

### Sender for MVP email

The Architecture has no MVP row for outbound mail; the Product plan names a transactional email service for the hosted address. The choice of provider is the user's and is needed before Phase 5, step 6.

## 7. Found by the data model mapping

The mapping (`04-data-model.md`, section 9) lists twelve points, DM1 to DM12, its gaps, and fourteen things the sources do not determine, U1 to U14.

| ID | Point | Outcome or recommendation |
| --- | --- | --- |
| DM1 | Complaints: MVP (inventory) or V1 (the plan's roadmap) | With N2 (a): complaint answers are drafted in the MVP. They need site coordinates (P27) and, without alarm data until V1, check outages from the KPI files only |
| DM2 | Hourly facts in the MVP or in V1 | The MVP loads daily facts only (`kpi.cell_day`); `kpi.cell_hour` and the hour profile arrive with hourly data in V1 (Product plan · Functionality map). Recommended |
| DM3 | Baseline shape | Same as N6 |
| DM4 | An episode row is one cell and one KPI, yet a network-wide drop must fold into one episode (E6, D3) | A record that groups cell episodes into one network-wide episode is needed in the MVP. Inferred; added to P28 |
| DM5 | Approving a note has no approval type | Same as N12 |
| DM6 | Groups in the MVP, topology in V1 | Same as N5 and P27 |
| DM7 | The care lead | Same as N3 |
| DM8 | Issue triage states sit on the Worklist, a V1 page | Triage states are V1; `03-system-design.md` is corrected |
| DM9 | Five mismatches between the table catalogue and the DDL | Where both exist the DDL is followed; each mismatch is settled when its migration is written. The job dedupe key must carry the workspace |
| DM10 | The workspace comes "from the verified token, never from request input", yet also "from the path" | Both hold: the path only names the workspace. The API accepts it when the token's subject is a member and sets the row-level-security value from that membership. `03-system-design.md` and ADR 0005 now say so |
| DM11 | Workspaces (I1, MVP) shows each workspace's load state and plan; load state is tenant data and plans are V1 | Recommended: load state is read one workspace at a time, each under its own setting, only for workspaces the person can open; plan and licence appear in V1 |
| DM12 | Field checklists and photos | Same as N9: V2 |

**P28 grows.** Besides the seven kinds of data first listed, the mapping finds no table for: the notification list (O3), support access grants (J21), rate-limit counters, agent checkpoints, approver assignments (N3), the wider approval types (N12), and the network-wide episode group (DM4). It also finds MVP screens with no endpoint in the source: recipient lists, sent replies, the processing queue, the list of runs, organisation and workspace set-up, quarantine actions, the list of groups, service health and flags. The tables are named and the endpoints defined in step 1B; all of them are **inferred**.

**U1 to U14** are questions for the backend architecture (step 1B), not for the user: how workers claim jobs under row-level security, how memberships are read before a workspace is set, what guards the organisation-level tables, support access, approval subjects, agent checkpoints, the event feed, the 47 tables without DDL, the availability aggregate, version columns for `If-Match`, where roles are authoritative, retention settings, which module serves the shared endpoints, and the load test the source asks for before the fact layout is final.

## 9. Raised in step 1B

The architect's decisions are recorded in ADR 0007 (P29). Five points in it are the user's to decide.

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P29 | **Architecture decisions for step 1B** | ADR 0007, decided by the architect in one consultation | Approve with the 1B report |
| P30 | **Who creates an organisation in the MVP.** The sources add people by invitation and name no platform operator | (a) The CellScribe team creates the organisation and invites its first admin with a command-line tool in SaaS; the self-hosted install script does the same, as it already "creates the first admin" (Architecture · The self-hosted bundle). The first admin then runs first-time setup, where B2 fills in the organisation details. (b) A platform-operator screen in the app, which would be a new screen | (a) |
| P31 | **A `packages/tokens` package**, which the master prompt's folder list does not name | (a) Add it: one JSON source that generates CSS custom properties, literal values for emails and a TypeScript object for the field app. (b) Keep the source under `apps/web/src/styles/tokens/`; emails and the field app import its output | (a), as the architect advises: copies drift |
| P32 | **The longest a support grant may last.** J21 says time-limited but gives no limit | (a) 24 hours by default, 7 days at most, renewable by the admin. (b) Another limit | (a) |
| P33 | **Whether the author of an item may approve it.** The sources forbid it only for recipient-list changes (J11; Architecture · Security) | (a) Allowed except where a source forbids it; every approval records who edited and who approved. (b) Never: a second person always approves | (a) |
| P34 | **A hosted demo on mock data** | (a) Not now; the architecture allows it later (ADR 0007, F5). (b) Plan one | (a) |
| P35 | **Unsent drafts across a session end** (ADR 0009, C14). ADR 0004 keeps workspace data out of browser storage; master prompt section 7 and ADR 0005 keep typed input | (a) Keep only what the user typed, in tab-scoped session storage, keyed by user, workspace and form, with a size cap and a short lifetime, cleared on sign-out, switch and save. (b) Lose it when the session ends | (a) |
| P36 | **A new folder `apps/mail-edge`** for the hosted mailbox's edge worker (ADR 0009, C17a), not in the master prompt's list | (a) Add it; the worker only verifies, signs and forwards. (b) Put it under `infra/` | (a) |
| P37 | **Vendor support in self-hosted and air-gapped installs** (ADR 0009, C11): the realm is the customer's there | (a) Self-hosted: off by default; the customer's admin may create a support user and grant access. Air-gapped: the diagnostic bundle only. (b) The same as SaaS | (a) |
| P38 | **Sentry's hosted service for the SaaS offering** (ADR 0009, C16) | (a) Yes, as the Architecture already names it, with client data scrubbed; self-hosted keeps errors local. (b) Self-host the error tracker everywhere | (a) |
| P39 | **Two readings of the master prompt** (06, Q14) | Plural route segments for collections only, singular for single pages (`/settings`, `/account`); features never import each other, and shared code moves to `components/` or `lib/` | Accept both |
| P40 | **Who approves a complaint reply.** Four sources name a "care lead"; the role table lets no care agent approve | (a) The approver named for complaint replies in J10 may hold the Care agent, Reviewer or Manager role; when nobody is named, Managers approve. (b) Only Reviewer or Manager | (a) |
| P41 | **Three places where master prompt section 8 differs from the export** (05, Q3 to Q5): dense data at least 86 % opaque, while the export's cards and tables on the image are 70 %; dialogs over a blurred scrim, while the export's scrim is plain and a blurred one would make three blurred layers (rule 6.12); toasts on glass, while the export draws them on the inverse colour | (a) Follow the export in all three, so the designed screens match; apply 86 % to glass overlays that carry data and to any new translucent surface. (b) Follow section 8 | (a) |
| P42 | **Motion values the export does not give** (05, Q11): the card lift, the list stagger step, and the durations marked proposed in 05 §8. New values need your approval (master prompt section 3) | (a) The durations as proposed in 05 §8; the card lift to the overlay shadow at the fast duration; no list stagger until a step is approved. (b) Other values | (a) |
| P43 | **A "solid surfaces" setting** beside the theme (05, Q13): not every browser reports the reduced-transparency preference | (a) Honour the preference, and add the setting to J1 and the user menu (a new setting, proposed). (b) Honour the preference only | (a) |
| P44 | **Native checkboxes** (05, Q17): the export draws the browser's own checkbox tinted with the accent colour; master prompt section 4 names Radix for checkboxes, which draws its own box | (a) The native checkbox, so D4 matches the reference and keeps native accessibility; Radix only where a mixed state is needed. (b) Radix everywhere, styled to look the same | (a) |

## 10. Deviations from the sources

Where this build knowingly does something other than a source says. The settled rows S2, S8, S9, S10 and S12 are deviations too; they are not repeated here.

| ID | The source says | This build does | Why | Record |
| --- | --- | --- | --- | --- |
| D1 | The agent's states start at received and gating (Architecture · Agent design) | Received and gating are intake's states on the message; the agent run starts at classifying | The source's own DDL gates the message before any run exists, and the run references the message (Database and Interface Design · Mail and the agent) | ADR 0009, C10 |
| D2 | Access denied offers "Request access" [INV · A8] | No "Request access" button in the MVP; the page says whom to ask | No source says what the action does; approved as P46 | Section 12; backlog B26 |
| D3 | A run whose reply is rejected ends (System Architecture · Agent design) | A rejected complaint reply returns to the care agent with its reason | Otherwise the customer is left unanswered; approved as P67 | 02b §2 |
| D4 | Recipient lists are internal and external [INV · J11] | The External kind waits for `external_sends` (V1) | Nothing in the MVP sends outside the company (N2); approved as P80 | 02b §3 |
| D5 | The Inputs board draws a "Weekdays only" schedule | Schedules run every day in the MVP | No source names it, and weekends differ by country; approved as P81 | 02b §3; backlog B29 |
| D6 | The look follows the export's Midnight glass (S1) | The field app opens in Daylight and draws no glass, blur or background image; Midnight is a setting | The export draws no phone screen; light reads better in sunlight [INV · K9], and blur costs battery; approved as P91 | 02b §4; 06c §8 |
| D7 | Each email names its workspace and its link carries the workspace ID [INV · Emails] | M2 and M3 name no workspace; M1's link carries its token only | Keycloak sends M2 and M3 for an account that may have several workspaces or none; approved as P107 | 02c §1; 05c §4 |
| D8 | The API paths of the Database and Interface Design | Usage, licence and memberships move to organisation paths (J18, J19, I2); the phone enrols at `POST /v1/devices` (K1, 06c §5.4) | The organisation owns them, and the phone knows no workspace before its code is checked; approved as P120 | 02c §2; 12f |
| D9 | `workflow.change.done_at` is required [DID · DDL] | A change has `planned_at` and a `status` (planned, done, cancelled); `done_at` is set only when it is done (V1) | A baseline is recorded before a planned change happens; approved as P128 | 02c §3; ADR 0010 |

## 11. Design system details decided by the main thread

These come from the design system spec (05, section 15). Each stays inside the export's own values, adds nothing new and touches no architecture, so the main thread decided them on 19 Nov 2026 as the spec recommends. Any of them can be reopened.

| ID | Question (05) | Decided |
| --- | --- | --- |
| DS1 | Q2 · How the image ground is set | A `data-ground="image"` attribute on the page root, rendered on the server and effective only under `data-theme="dark"` |
| DS2 | Q6 · Dialog widths | 460 for form dialogs, as drawn on D4, E7 and F5; 440 for short confirmations; 560 with a preview |
| DS3 | Q7 · The dialog title | 600 16/24, as the export's class and every drawn dialog render it |
| DS4 | Q8 · Page padding between 768 and 1279 | 28 from 1280, 24 from 768, 16 below |
| DS5 | Q9 · Touch targets on the web | Keep the drawn sizes and grow the hit area to 44 for coarse pointers. Links inside a sentence, such as the figure links of D4 and F5 (22 high), are exempt by WCAG 2.5.8's inline exception and keep their size (batch 3.1, design review) |
| DS6 | Q10 · Variants the screens draw inline | Kit variants, since they are in the reference |
| DS7 | Q12 · Values used only by the boards | A gallery token file outside the Tailwind theme, read only by the gallery |
| DS8 | Q14 · Pills on glass | Pills as drawn; the rule means a pill never loses its own fill on glass |
| DS9 | Q16 · Meter fills | Each fill is a small data-viz part, so its width can be computed geometry |

## 12. Raised in step 1C

Group A to C (17 screens) was written and reviewed on 19 Nov 2026. The review sorted each spec's questions four ways: decisions for the user, questions for the architect, items for a later step, and points the main thread settled against an approved rule. The specs mark these last ones "Settled in the group review", and any of them can be reopened. The user approved all thirteen decisions below as recommended on 19 Nov 2026; section 1 lists the answers.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P45 | **Account security values.** No source gives them (A2, A3, A5, A7) | The proposals:<br>· an invitation lasts 7 days;<br>· a password has 12 to 128 characters, is not the email address and is not on a list of common passwords, with no character-type rules and no expiry; a self-hosted realm may set its own rules;<br>· the verify-email link works once, for 24 hours, and can be resent after 60 seconds;<br>· the reset link works once, for 60 minutes, and saving a new password ends the person's other sessions;<br>· 5 wrong passwords in a row lock the account for 15 minutes; the count resets after a success or after 12 hours, and no lock is permanent;<br>· A7 says "disabled" only after the right password, and "locked" after the failure that locks the account and while the lock lasts.<br>Or other values | Accept all |
| P46 | **What "Request access" does on Access denied (A8).** No source says | (a) Email the organisation's admins, who grant access (an eleventh email). (b) An item in the admins' notifications (O3), with a stored request. (c) The person's own mail client, which needs an admin's address that C5 keeps private. (d) Leave the button out of the MVP; the page says whom to ask | (d), then (a) or (b) when the release is planned |
| P47 | **The workspace mailbox address (B3).** No source gives its form or who picks it | (a) The admin picks the part before the @: 3 to 40 lowercase letters, digits, dots or hyphens. The deployment fixes the domain, and an address already in use is refused. (b) CellScribe assigns one | (a): the OSS team can read and type it |
| P48 | **What a workspace's "region" is (B3).** The inventory says "region". The database design's `data_region` is where client data lives, "as the contract names it" | (a) Open text naming the part of the network the workspace covers; `data_region` comes from the deployment and the contract. (b) A list of the contracted data regions. (c) Both fields | (a): the export names its workspace "North region", and data residency is a pilot question (section 8) |
| P49 | **The setup checklist's rules (B5).** No source says which steps are required or how a step counts as done | Required: connect data, upload a first file, check data health, set the schedule. Optional: review the action library, invite the team, and (V1) import sites and cells. The API works out each step's state from the data (B5, section 13). Or "Mark as done" buttons | Accept: the state follows the data, with no extra clicks |
| P50 | **Editing the organisation's details after setup (B2).** No page does it, and the settings menu's organisation group has no entry for it | (a) B2's form also opens from that group. (b) A section on Workspaces (I1). (c) Only the CellScribe team changes them | (a): one form; it adds an entry to 06b's settings menu, not a screen |
| P51 | **How a second organisation admin is added.** P30 covers only the first | (a) The same way as the first: the CellScribe team adds them through `cs_operator` in the MVP, and a way inside the product is decided with the Users (J3) spec. (b) An organisation admin grants it in J3 from the MVP | (a) |
| P52 | **Field rules and defaults in setup (B2, B3).** Proposed | Organisation name 2 to 120 characters; country from the ISO list; workspace name 2 to 80; operator name 2 to 120; region 2 to 80. The time zone starts at the browser's zone, and the operator name starts at the organisation's name when it is an operator | Accept |
| P53 | **The frame on organisation and account pages (C1; 06 Q4)** | (a) The last workspace's rail with Settings current, and the settings menu. (b) A settings rail with "Back to {workspace}". (c) No rail | (a): one frame, one way back |
| P54 | **Showing that live updates stopped (C1)** | (a) Nothing, as 06 §6.5 has it. (b) A "Live updates paused" pill in the top bar after 30 seconds, announced once | (b): otherwise the counts go out of date in silence |
| P55 | **C1's proposed values** | The rail stays in view while the page scrolls. The sticky bars get a stacking value below the dialog layer. Counts over 99 show "99+". The menu sheet slides in from its edge | Accept |
| P56 | **The glass top bar and its menus under the two-blur limit (C1; 05 §7)** | (a) While a top-bar menu, the sheet or a dialog is open, the glass top bar keeps its fill without the blur, so the menus stay glass as the Glass board draws them. (b) 05 §7's proposal: an overlay opened from a glass layer is solid | (a): a menu looks the same at every scroll position; 05 §7 is amended to match |
| P57 | **Six new kit components** | `AuthShell` and `AuthCard`, the frame and card of sign-in and setup (A1). `Divider` with a label, A1's "or" (A1). `PasswordRules`, the live list of password rules (A2, A5). `ChoiceRow`, a row that names one choice (B4; O1 may share it). `SkipLink` (C1) | Approve all six |

### For the architect, at the start of Phase 2

Each phase opens with one short consultation [MP 9.9]. Phase 2's covers these questions:
- 06 Q20: where shared overlay data lives.
- 06 Q21: the admin A8 names.
- 06 Q22: where `required_roles` comes from for a blocked route.
- 06 Q25: drafts on organisation pages.
- 07 §17, item 7: the invitation preview.
- 07 §17, item 8: a new mailbox address.

### Settled in the group review, and found in the sources

**Settled.** Among the points settled:
- the session's fixtures live in `lib/session/mocks/` (06 §7);
- A8 and A9 are kit compositions (06 §2.2);
- one invitation is sent per workspace (A2);
- one shared rule for error lines (06 §9);
- "Sign out" appears on pages with no frame;
- adding the OSS sender to the allowlist is part of setup's Connect data step (B5);
- `core.organisation` gets `version` and `core.invitation` gets `created_at` (07b).

The plan documents were changed to match: 05, 05b, 06, 06b, 07, 07b and the backlog (B3, B25).

**Found in the sources:**
- The region conflict (P48). The digest noted it (01 · 5.2), but section 6 never took it up.
- The inventory gives B6 and O12 the same content. Settled: B6 lists the invitations and O12 sends them.
- A1's footer sits on the image, which 05 §7's rule forbids. 05 §7 now notes the exception.

Group D and E, and the groups after it, are in [02b-decisions-step-1c.md](02b-decisions-step-1c.md).

## 8. Questions the sources leave to the first pilot

These are not ours to decide. They are listed so the specs do not guess (Architecture · Open questions and risks; Database and Interface Design · Open questions).

- Which OSS exports the first client produces, and how many cells and KPIs per hour.
- Which ticketing system and chat tool each pilot client uses.
- Data residency, and the hardware for self-hosted installs.
- Whether a complete purchase includes source code, escrow or binaries only.
- Which phone models field engineers carry.
- Which vendor pack follows Huawei NR.
- Whether care teams need customer-identifying data.
- Arabic in V1 or V2.
- Whether approvals should also work from links in email.
- A limited iOS field app in V1.
- API rate limits and key counts per tier, and how long audit events are kept per regulator.

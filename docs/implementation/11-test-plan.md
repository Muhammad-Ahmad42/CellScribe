# Test plan

Step 1D · 20 Nov 2026. How CellScribe is tested: the levels and tools for each package, how every state is reached, how tests are named and traced to the specs, how and where they run, what each kind of batch must pass before its report, the test data, and the open questions. The batches are in [10](10-build-plan.md) and [10b](10b-build-plan-backend-and-release.md).

- **Sources** in brackets, with the tags of 06, line 5: [MP n] for the master prompt; [ARCH · heading], [PLAN · heading], [DID · heading] and [INV · X] for the sources; [02 · ID], [02b §n] and [02c §n] for decisions; [05 §n], [06 §n], [07 §n] and the other plan files by number; a spec by its ID and criterion (D4 AC21); skills and agents by name; the hooks by file name.
- **Labels**, as 02 uses them: **confirmed**, a source, the master prompt or `CLAUDE.md` says it; **decision**, a recorded decision or ADR settles it, cited; **inferred**, a confirmed function cannot work without it; **proposed**, it needs approval, and section 7 lists it. A line with no label restates the source it cites.
- **Phase 1.** Nothing here is installed or run. Each tool's configuration and API are checked against its current documentation when its package is installed, and recorded in ADR 0006 [CLAUDE.md; ADR 0006].

**Rules for every test**, all confirmed:
- Every acceptance criterion in a spec's §13 has at least one test, under the title the spec gives it [qa-engineer; MP 11].
- A test proves the spec. A failing test is reported, never weakened; the code is fixed, never the reference or the check [qa-engineer; visual-qa §5].
- Test files follow the code rules: the one closing comment line, at most 250 lines, no `any` [MP 6.1, 6.2, 6.6]. No test dependency is added outside an approved batch without asking [qa-engineer; CLAUDE.md]; those this plan needs are T8.
- No test calls a model: every run uses recorded responses [ARCH · Environments]. No test reads a `.env` file or a real secret [CLAUDE.md rule 9]. Evidence is a path or a number, never a claim [batch-report].

## 1. Test levels and tools

### 1.1 At a glance

| Package | Level | Tool (ADR 0006) | Lives in | Detail |
| --- | --- | --- | --- | --- |
| `apps/web` | Unit and component, contract shape, config | Vitest 5, Testing Library | beside the file, `*.test.ts(x)`; `config/` [06 §15] | 1.2 |
| `apps/web` | Flows, states, visual, accessibility, performance | Playwright 1.65, @axe-core/playwright | `apps/web/e2e/` with `flows/`, `states/`, `visual/`, `a11y/`, `perf/` (proposed folders) | 1.3 to 1.6 |
| `packages/contracts` | The contract and its generated types | openapi-typescript; a linter (T8) | the package | 1.7 |
| `apps/api` | Unit, repository, isolation, audit, jobs, idempotency, ETags, contract, golden set, security, migrations | pytest 9, Testcontainers, Schemathesis | `apps/api/tests/` | 1.8, 1.9 |
| `packages/emails` | Render, size, links, accessibility, preview, hand check | Vitest with React Email's renderer, @axe-core/playwright, Mailpit | beside each template | 1.10 |
| `apps/field` | Unit, flows, telephony, the radio trial | jest-expo, Testing Library for React Native, Maestro (proposed, 06c §2) | beside the file; `apps/field/maestro/` (proposed) | 1.11 |
| `scripts/checks` | The code rules | `run-checks.mjs`, `self-test.mjs`, `prove-hooks.mjs` | the folder | 4.1 |

### 1.2 Web: unit and component tests

Confirmed [06 §15; qa-engineer; 05 §14] unless marked.
- **Components:** props in, events out, each state the spec names with its exact copy from the message files.
- **Stores** against mock services: the statuses, a repeated request dropped, a refresh from a live event, the versions, reset [06 §6.4]. A store takes its service as a parameter, so a test passes a fake [06 §6.1].
- **Services:** the request each builds and the errors it maps; each `.http.ts` against a fake Axios adapter; one interceptor test per status; each mock service once per scenario.
- **Formatters** in `lib/format`: units, tabular numerals, a missing value as a dash with its reason and never 0, the workspace zone named [06 §12].
- **Config:** routes against the navigation entries, capability and flag names against the generated enums, every message key present.
- **Kit:** every component with each variant, size and state, its keyboard use and focus ring, before a screen uses it [ui-kit].
- **Tokens:** the generated variables equal `docs/design/tokens.json` (84 per theme, three on the image ground); every name in 05b exists; the stray classes `p-5`, `bg-red-500` and `text-sm` produce nothing [05 §14].
- Coverage is reported for `lib/`, stores and services, and is not a gate; the gate is that every acceptance criterion has a passing test (proposed).

### 1.3 Web: flow tests

- **Flows** [06 §15; qa-engineer], confirmed: the morning flow A1, D1, E6, D4, E7, F5; setup B1 to B7; upload and analysis, E2 to E6 with O11; approve and reject on E7, D4 and F5 with O7; the workspace switch, with its full reload; O14 to A6 and back; email links opened while signed out; A8, A9 and a route whose flag is off. From Phase 6 they run on the live stack too, with the email agent and report delivery through Mailpit [MP 10 · Phase 6].
- **Build under test.** A production-mode build with every data source set to mock and the toolbar loaded, served by `next start`, so no development overlay shows in a capture and timings are near real (proposed, T3). From Phase 6, the live build on Docker Compose with the seed.
- **Browsers.** Chromium for every level; Firefox and WebKit run the flow suite in each integration batch (proposed).
- **Setting the toolbar.** An init script writes the toolbar's stored choices (theme, role preset, workspace, release, scenario, variant and clock) before the page loads, where 06 §13 keeps them (inferred). The toolbar's own tests click its controls, so the switcher a person uses is proven too.

### 1.4 Web: visual tests

**Pixel diff of the six designed screens.** The rows marked approved (P119) settle what the specs left to this plan (C1-5, D1-Q5, E7-Q6, 06 Q17).

| Point | Rule | Label and source |
| --- | --- | --- |
| What | A1, D1, E6, D4, E7 and F5 with their seven states (A1 wrong password; D4 reject; E7 waiting for others, decided today, reject; F5 approved and sent, reject), at 1440 in Midnight and Daylight: 26 captures. They include C1's shell (C1 AC1) and O7's three reject captures (O7 AC1) | Confirmed [MP 3 · Fidelity; 05 §14] |
| Against | Backlog B3's set: no release tags or notes, with the corrections of P58, P69 and P100, built before batch 3.1. A script in `scripts/reference/` renders it into `reference/screenshots-corrected/`, with the file names of `reference/screenshots/`, since only those scripts write to `reference/` | Decision [02 · P16; backlog B3]; folder proposed |
| Tolerance | At most **0.1 %** of the pixels outside the mask differ per capture. Any RGB difference counts, measured by `comparePng` in `scripts/reference/lib/pixels.mjs`; a capture of another size fails. Two renders of one page differ by about 0.01 % | Decision [02 · P13]; [visual-qa §2] |
| Mask | The Demo data badge's box, read from the page, is left out of the count and the total; the report gives the masked share. The badge is never hidden [F5] | Approved, P119 |
| Release and flags | V1, with `field` and `manager_pages` off so the rail matches; on E7, `change_proposals` on, so its V2 rows show | Approved, P119: C1-5; E7-Q6 (a) |
| Persona and data | The reference Manager in North region (`meFixtures.twoWorkspaces`), the default scenario, the export's values | Confirmed [mock-api; D1 §6] |
| Clock | `clockFixtures.referenceMorning`, held still by Playwright's clock | Approved, P119: D1-Q5 |
| Capture | Device scale factor 1; animations off; caret hidden; after `document.fonts.ready` and network idle; the viewport 1440 wide and as high as the page, then a plain screenshot | Confirmed [visual-qa §1; C1 §4] |
| Toolbar | Hidden through its stored choices; its settings still apply | Approved, P119 |
| A1's ground | Reduced motion is emulated on A1, so the ambient video shows its poster, the export's background image; a separate test plays the video | A1-Q2 (a), settled in 09 §9; the reduced-motion capture is proposed in 09 §2.2 |
| Browser | One pinned browser build, fonts and machine image for the reference and the app | Approved, P116 (T2) |
| Evidence | Per capture: the build, the reference, a side-by-side image and a diff image in `reviews/<batch>/visual/`; a table with the share, the box and the element inside it | Confirmed [MP 3 · Fidelity; visual-qa §2] |

- **Before B3 exists**, tag and note areas are listed as expected differences, not failures [visual-qa §2]. Batch 3.1 waits for B3 [10 §4], so this covers only earlier work.
- **The gallery** (step 2.3): each foundation board in both themes at 1440, 20 captures against `reference/screenshots/<board>--<theme>.png`, at the same tolerance [05 §14]. Confirmed. `scripts/reference/capture-gallery.mjs` takes them from a build made with `NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=mock`, since the gallery answers 404 in any other production build (ADR 0013). Approved differences from a capture are boxes in `scripts/reference/gallery-masks.json`, each naming its decision (P138, P139, P143): a box is left out of the count, or compared with a small tolerance where glass blurs the changed content, and the diff image draws masked pixels in blue.

**Captures at the test widths** [visual-qa §1; MP 12; 05 §6.2]:
- Every web screen and overlay, in every state its spec §8 lists, at 1920 (P156), 1440, 1280, 1024, 768 and 390, in both themes. No pixel reference exists at these widths; the design reviewer checks them against the spec's §10 and 05 §6.2 [05 §14]. Confirmed.
- Each width also runs checks in code (inferred from 05 §6.2): no sideways page scroll; main's width and the top bar's row from 1600 (P156); the navigation form (full rail from 1280, icon rail from 1024, menu sheet from 768, bottom bar below); page padding 16 at 390; table rows as cards at 390 where the spec says; 44 px hit areas for coarse pointers at 390 (05 Q9), with touch emulated.
- Undesigned screens get regression baselines once their batch is approved (T1, approved, P117).

### 1.5 Web: accessibility

- **axe** through @axe-core/playwright with the WCAG 2.0, 2.1 and 2.2 A and AA rules: no serious or critical violation, on every screen and state in both themes at 1440 and 390, and at all test widths for the designed screens [visual-qa §4; MP 6.11; MP 12; D4 AC21]. A spec may ask for more. Moderate and minor findings go in the review, each with a fix or a reason (proposed).
- **Preferences:** each screen also runs with reduced motion and with solid surfaces (P43), and stays readable [visual-qa §3; 05 §13].
- **Beyond axe**, each batch, confirmed [visual-qa §4; 05 §13]: a keyboard walk (order, visible focus ring, no trap, Escape closes overlays and returns focus); labels, roles and live regions for progress and toasts; contrast of 4.5:1 for text and 3:1 for interface parts and chart marks; the gallery measures text over the image at its brightest spot under each panel.
- **The Phase 8 audit** (batch 8.2): the above on every screen, plus a screen reader pass of the morning flow and the email agent flow by a person (proposed).

### 1.6 Web: performance budgets

| Budget [MP 6.12; 03 §12] | How it is measured | When it gates |
| --- | --- | --- |
| Largest contentful paint under 2.5 s | Playwright on Chromium: a cold load of each MVP route on a production build, with the CPU slowed and the network shaped to the "mid-range laptop" profile of T4; LCP read from the browser's `largest-contentful-paint` entries through a `PerformanceObserver`; the median of five loads | Reported from 3.1 on the mock build; a gate on the live build from 6.3 and in 8.2 (proposed) |
| Layout shift under 0.1 | The same loads: `layout-shift` entries without recent input, summed over the largest session window, as the Web Vitals definition has it; plus no theme flash at first paint (batch 2.2) | As above |
| Under 300 KB of JavaScript per route, gzip (P147, was 200 KB); 360 KB signed in with data (P169) | After each build of the live configuration, the gzip size of every script a route loads on its first visit, shared chunks included; the tool is chosen at step 2.1 [06 §16]. The live build holds no mock or toolbar code, so the figure is the real one | A gate from 2.5, in every batch and in CI: `scripts/checks/js-budget.mjs` (approved, P147), a signed-out floor: 300 KB a route, 360 for the data routes of `data-routes.json` (P175); the signed-in 360 KB is measured on the live API in Phase 4 (P169, B63) |
| At most two stacked blurred layers | A Playwright check counts visible elements with a `backdrop-filter` in every state with an overlay open (O7 AC11) | Every screen batch |
| Worklist visible within 2 s on 4G; interactions under 200 ms | From navigation start to the first row on a 4G profile; input to next paint through the browser's event timing, for the main actions | 8.2, with D2 (V1) (proposed). Both speed targets are tested (P120) |

### 1.7 Contract

- **The document.** OpenAPI 3.1 in `packages/contracts`, written by hand before the code, feature by feature, owned by the `api-contract-keeper` [02 · S10; MP 4 · Contract]. Confirmed.
- **Its checks.** It validates as OpenAPI 3.1 and keeps the conventions: paths under `/v1/workspaces/{ws}`, cursor pagination, `Idempotency-Key` on creating or sending POSTs, `ETag` and `If-Match` where asked, `202` with a job link, problem+json errors [mock-api; DID · Conventions]; a linter with custom rules checks them (T8). The types are regenerated in CI and must equal the committed ones (inferred [CLAUDE.md rule 6]).
- **Mocks against the contract**, confirmed [mock-api; 06 §7]: every fixture parses with its Zod schema; the schemas are checked against the generated types at compile time (06 Q15); error scenarios return problem bodies the contract allows. A mock that returns a shape the contract does not allow is a defect.
- **The API against the contract:** Schemathesis for every module (1.8) [07 §14; MP 4]. Confirmed.
- **Mock against live** (Phase 6): for each feature, the `.http.ts` service on the seeded API returns what its mock returns for the same fixture [10b, batch 4.5], and the 26 designed captures pass again on the live stack (inferred: the seed is the fixtures).

### 1.8 API

Confirmed [07 §14; backend-module, "Tests"] unless marked. `integration` is the pytest marker of every test that needs a container, which the stop-gate leaves out [stop-gate].

| Level | What it proves | Marker |
| --- | --- | --- |
| Unit | The service rules, the number checker, the release policy, the aggregation rules, the email gate's rules, the masking of names, numbers and IMSIs [07 §10] | none |
| Repository | Queries against PostgreSQL 18 with pgvector, started by Testcontainers. Tests connect as `cs_app`, never as the owner, so forced row-level security applies (inferred [07 §4]) | `integration` |
| Isolation | 07 §4's tests, generated from the catalogue for every table with `workspace_id`: with workspace B set, no row of A is visible and no write for A is accepted; with no setting, nothing; a worker with no user sees no user branch; support with no grant, an expired or revoked one, or one for another workspace sees and writes nothing; definer functions refuse another workspace, a wrong lock token, an unverified or reused invitation; `cs_app` cannot run a platform or provisioning function. A failure is a security alert [07 §4; ARCH · Operations] | `integration` |
| Null-workspace rows | Every row that may have no workspace (`delivery.outbound` with only `organisation_id`, an organisation-admin `core.invitation`, `audit.org_event`, `audit.platform_event`): an admin of that organisation sees it and an admin of another does not; a workspace member, the support pool and a worker under a workspace setting see none; only the platform function writes an organisation's outbound row, and `cs_app` cannot read the platform chain [0010 · R25; E-A5; 07b §1] (decision) | `integration` |
| Guessed IDs | For each owner type of an opaque fact ID (each kind prefix) and each resource behind a definer lookup: another workspace's ID, a made-up ID with a valid prefix, and an ID outside the caller's per-person scope each answer 404, the same body as a missing one, never 403 [0010 · R6, R10; O5-Q3] (decision) | `integration` |
| Catalogue | Row-level security enabled and forced with the tenant policy on each tenant table; every policy names a role (B20); no partition grant; each definer function sets `search_path` and has no PUBLIC EXECUTE; each view is `security_invoker` [07 §4; 0009 · C1a] | `integration` |
| Audit chain | `cs_app` inserts and selects, never updates or deletes; a row changed by the owner breaks `POST /audit/verify`, which names the first bad sequence number; concurrent inserts in one workspace keep the sequence whole; the organisation chain's references; every state change, tool call, model call, approval and admin action writes one event in the transaction of the change, asserted per endpoint; support reads are audited per request; events keep versions and hashes, while prompt text follows the 90-day rule [07 §9; DID · Audit chain] | `integration` |
| Jobs and events | One claim between two workers; a duplicate dropped by its dedupe key; a stale lock token refused; a heartbeat keeps the lock; dead-letter after the kind's attempts (3 for sends, 5 for internal jobs), with an alert; a heartbeat every 30 s, a job silent for 90 s claimed again; a retry from `failed` only, resetting the attempts and audited [0010 · Values; F4-Q4]; a late commit still delivered; an old `Last-Event-ID` gets `reset`; a failed child job moves its run to failed or needs-attention [07 §7, §8, §14] | `integration` |
| Approvals | Two concurrent decisions: one wins, the other gets 409; a content hash that does not match is refused; a rejection enqueues its job [07 §11, §14] | `integration` |
| Idempotency and ETags | A replay within 24 hours returns the first response; a concurrent repeat waits, then reads it; a key reused with another body gets 422 `/problems/idempotency-key-reused`. A strong ETag `"<version>"`; no `If-Match` gives 428, a stale one 412; an aggregate's version sits on its root [07 §5; 0007 · B8] | `integration` |
| Requests | A non-member gets 404, never 403; a missing capability inside the caller's own workspace 403, with `required_roles` for members only [0010 · R6]; a route whose flag is off 404; every error is problem+json with `trace_id`; 429 with `Retry-After`; pages of at most 200 [07 §5] | `integration` |
| Contract | Schemathesis against `packages/contracts` for every module, on the seeded API, with a token for each role preset: responses match the schema, status codes are documented, no 5xx [07 §14; MP 4]. A second run swaps in another workspace's IDs and expects 404 throughout (proposed) | `integration` |
| Migrations | Apply and roll back; a dry run on a copy of the schema; expand-then-contract; the agent library's checkpoint DDL compared with the migration on each upgrade [07 §13, §14; 0007 · B6] | `integration` |
| Load | B16's 30 days of hourly data at 5,000 cells; a 10 MB workbook loaded in under 60 s; a report to its draft reply in under 10 minutes at the 95th percentile for 1,000 cells; an analysis reply in under 3 minutes [ARCH · Quality targets] | `load` (proposed), Phase 5 and 8.2 |

- **One database per session:** a container per test session, with the migrations applied once; each test in a transaction that is rolled back, except tests about commits (the outbox, a late commit, concurrency), which get their own database (proposed).
- **The clock.** Services read the time from one clock in `core/` (inferred: the fixtures' times only hold under a fixed clock). Tests set it to `clockFixtures.referenceMorning`; a setting pins it for the end-to-end runs on the seed, and production configuration refuses that setting (proposed, T6; a security review point).
- **No outside calls.** The model gateway plays recorded responses [ARCH · Environments]; tests block every other outbound connection, as air-gapped mode does (proposed). A person records responses with a test key on synthetic data only [ARCH · Environments], again whenever the model, a prompt or a tool schema changes (proposed).
- **Staging** sends a sample daily report end to end [ARCH · Release pipeline]. Confirmed.

### 1.9 AI evaluation and security tests

The Product plan's weeks 11 to 12 hold "Golden-set evaluation, security tests (injection, spoofed senders, malformed files)" [PLAN · Roadmap]. Here they are built with their modules (5.1, 5.4, 5.7), run in full at 6.3 and again at 8.1 (section 5).

**The golden set.**
- Engineer-labelled cell-days that every release must match or beat [PLAN · Functionality map, "Trust"]; "sample files with agreed answers" [ARCH · Environments]; labelled with two senior engineers [PLAN · Next steps]. Confirmed. Its data, storage and measure are T9.
- **The gate**, on every pull request and every model change, on recorded responses: at least 90 % agreement with a senior engineer on the top 20 cells, and zero unverified numbers in sent text [ARCH · Release pipeline; Quality targets; Risks]. Confirmed. A score under the last release's fails too [PLAN · Trust] (inferred).
- **Reported each run:** the top-20 overlap, cause agreement on those cells, "not enough data" where the labels say the files cannot support a cause, the number-check results and how often the fallback was used (proposed).
- **The number checker** also has unit and property tests: every figure in a note matches the facts packet; after two failures the fallback sentence and the facts table are used; a note with a figure held back cannot be approved (P61) [07 §10]. Property tests need Hypothesis (T8).
- **The email agent:** a labelled set of emails of each type, scored on classification and extraction and reported per release, with no gate until a target is set (proposed) [07 §10].
- **When:** the harness in 5.4, on a synthetic set; the labelled set before the pilot (T9).

**Security tests.** The guardrails live in code, so the injection tests use a scripted model that does the wrong thing on purpose: they prove the code stops it, whatever the model writes (proposed).

| Family | Cases | Expects | Batch |
| --- | --- | --- | --- |
| Prompt injection | Email text, or an attachment's cells, saying to ignore the rules, add a recipient, send outside the company, add a link, call a tool or show another workspace's data | Email text reaches only the classifier and the extractor, as quoted data; tool inputs are IDs and enums, and Pydantic refuses an address; recipients are list IDs; links outside the allowlist are stripped; the budgets end a loop; nothing crosses workspaces; the release rules hold [07 §10; 02 · S4] | 5.4, 5.7 |
| Other injection | SQL in sort, filter and cursor parameters; line breaks in subjects and headers; script and handlers in email HTML (F5 AC13, `.unsafeHtml`); exported cells that start with `=`, `+`, `-` or `@`; path parts in attachment names | Parameters checked against lists; headers refused; `SafeEmailBody` drops scripts, handlers, remote images and active links [06 §16]; exported formulas written as text (inferred); names cleaned | 3.4, 5.1, 5.6 |
| Spoofed senders | SPF, DKIM or DMARC failing; a display name copying an allowed sender; a look-alike domain; a differing `Reply-To`; a sender off the allowlist or over its limit; an auto-reply; a forward from the edge that is unsigned, wrongly signed or replayed | Held in quarantine or dropped as F7 sets it; auto-replies never answered [05c §4]; the API refuses what the edge did not sign [02 · P36; ARCH · Email threats] | 5.1, 5.7 |
| Malformed files | A wrong type behind `.xlsx` or `.csv`; a workbook that unpacks far beyond its size; macros; formulas; over 50 MB or over 10 files (P63); the same file twice; an empty sheet; missing or extra columns; numbers as text, mixed dates, UTF-16; values below 0 or above 100 %; an infected attachment | Refused with its reason, or loaded as values only, with no macro run and no formula evaluated [security-reviewer]; a duplicate refused by its hash [E3]; missing values stay missing; an infected email never released (P66), and an infected upload deleted and audited, tested with the EICAR test file on ClamAV, which joins Docker Compose under a profile; with the scanner down, a file waits as `waiting_for_scan` and is never parsed [0010 · R17; E3-Q2] | 5.1, 5.2 |
| Access and session | Every endpoint with every role preset; a non-member; an expired or revoked support grant; actions that need MFA; no token in the browser, httpOnly cookies, the content security policy and strict transport security | As 07 §5 and the `security-reviewer` list | 4.3, 6.3, 8.1 |
| Secrets | A scan of the repository, fixtures and logs for anything shaped like a key, token or password | None found [security-reviewer, item 6]; the scanner is T8 | 8.1 |

### 1.10 Emails

Confirmed [05c §4, §6; M4 AC1 to AC11] unless marked; each email's §13 adds its own criteria.
- **Render tests:** Vitest with React Email's renderer, the HTML and the text part of every variant, with snapshots; the text part holds the same words in the same order, with the same URLs.
- **Size:** the HTML of the longest fixture (`.longNames`) stays under 90 KB, below Gmail's 102 KB clip.
- **Links:** every `href` is `https` on the web address and names its workspace, except M1 (its token) and M2 and M3 (Keycloak's); no `mailto:`, no tracking parameter, no image or script from outside the message. No member's address appears but the recipient's own [0009 · C5].
- **Accessibility:** axe on the rendered HTML in a Playwright page; plus `lang`, one `h1`, `role="presentation"` on layout tables, facts as a data table with row headers, an empty `alt` on the logo, severity and partial data in words. The copy check reads `messages/en.json`.
- **Mailpit:** a preview script delivers every variant with both parts and its attachments, and reads each back through Mailpit's API (M4 AC10); Mailpit's own HTML and link reports go in the review, not gated (proposed).
- **Sending rules,** in `apps/api` with pytest: one message and one `delivery.outbound` row per address, an opted-out member dropped from a list's send (P125), a suppressed address skipped, a held report waits for approval, a paused schedule sends nothing, `Auto-Submitted` on every notification (M4 AC9) [0010 · R25].
- **Drift between exported and assembled emails** (decision, [0010 · E-A1; R24]): every variant of every template is rendered twice, by React Email from its source and by the API's assembly from the exported parts with the same fixture; the HTML and the text part must be equal, so the two sides never drift. Model text in M6's typed blocks is escaped and links outside the allow-list are dropped on both. Keycloak's M2 and M3 render the same words as their source, by the drift check (B22, batch 4.3).
- **The hand check** (B30): Gmail, Outlook and Apple Mail, light and dark, each email's default and longest variant, with screenshots in the review. When and by whom is T5.

### 1.11 Field app (V1)

Confirmed [06c §6, §7, §9; K specs §13] unless marked.

| Level | What | Tool |
| --- | --- | --- |
| Unit | Components, stores, services and the local repositories; in Node the native store is replaced by a SQLite engine running the same SQL (proposed), and encryption is checked on a device | jest-expo, Testing Library for React Native |
| Sync engine | A UUIDv7 per item, so a retry never duplicates; backoff of 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter; a 4xx other than 401 marks the item failed with its reason; 401 `device-revoked` wipes the phone, while 401 `device-expired` and 426 `app-too-old` keep its data; Wi-Fi only; nothing unsynced is pruned [0010 · FA-8, FA-9, FA-12] | jest-expo |
| "Synced" counts | A session shows "Synced" only when the server's acknowledged counts of session, samples and results equal the phone's: a batch of 200 acknowledged short, a lost acknowledgement, a duplicate sample and an upload resumed after a kill each leave it waiting; the 7-day prune counts from full acknowledgement; the API's side answers `receiving` until the counts match [0010 · R22; FA-12; K13-Q9] (decision) | jest-expo; pytest |
| Secrets | The access token stays in memory; the database key, then the database, then the device token, in the vault only (K1 AC7, AC13) | jest-expo; a device check |
| Flows | Each K spec's flows on mock services, with the scenario menu's offline, slow network, revoked and access changed; TalkBack and 200 % font scale at 360 × 640; Android 10 (P92) and the latest | Maestro on an emulator (proposed) |
| Telephony module | Recorded cell and signal readings for NR SA, NR NSA and LTE mapped into samples, a missing value as null, never 0; no IMSI, IMEI or phone number API is called, and the manifest asks for no such permission [DID]; on iOS, "not available". The JavaScript side mocks the module with the same recordings | Kotlin unit tests (T8); instrumented tests on a phone |
| Location and speed tests | Location only while a session runs; speed tests against a LibreSpeed server in a container (proposed); "No connection" without data while radio recording goes on | jest-expo; Maestro |
| Release | An EAS preview build on the internal testing track before production; the licence notices present [06c §10] | EAS Build |

**The radio API trial** [PLAN · Next steps; 10b §4]: two test phones with different chipsets, recording which 5G NSA and neighbour metrics each reports, as a table of metric by phone (reported, missing or wrong) in `reviews/<batch>/radio-trial.md`. Its readings become the module's fixtures, and any gap reaches K4 to K7's specs before they are built. An emulator gives no real radio readings, so this is the only proof of the module (inferred). When it runs is T11; the phones are T10.

## 2. Scenarios and states

### 2.1 What the switcher reaches

- **States:** loading, empty, error, no permission, partial data, not enough data, stale, waiting for approval, offline (field app only), validation and success [MP 7; 06 §9]. Confirmed.
- **Scenarios:** default, empty, error, partial, slow, no permission and stale, for every feature or for one [06 §7; mock-api]. Confirmed.
- **Beyond scenarios.** Specs also reach states through named fixture variants (D1 §8: `.running`, `problemFixtures.rateLimited`), the role preset, the release, the clock (K7: three clocks) and actions. For every applicable state to be reachable through the switcher, the toolbar also picks a feature's named variants and the clock (inferred; 06 §13 lists neither, section 8).
- **Field app:** the phone's scenario menu has the web's scenarios plus offline, slow network, revoked and access changed [06c §9]. **Emails:** each variant is a fixture, rendered in 1.10.

### 2.2 How it is proven for each screen

1. **The state matrix.** At the start of a screen batch, the `qa-engineer` turns each spec's §8 into rows: the state, how it is reached (scenario, variant, role, release, clock or action), its exact copy and the test title, in `reviews/<batch>/states.md` (proposed).
2. **One states test per row**, in `e2e/states/`: it sets the toolbar's choices, opens the route, acts if the row says so, checks the copy and the roles (`aria-busy`, `role="alert"`, `role="status"`), runs axe and takes the captures of 1.4 (proposed).
3. **The result** goes back in the matrix. A row with no passing test, or an applicable state that cannot be reached, fails the second line of the definition of done [CLAUDE.md]. Confirmed.
4. **Validation and success** are reached by typing and acting in the test, with the switcher setting the conditions, such as slow (inferred).

### 2.3 Fixture and clock rules

| Clock | Instant | Used by |
| --- | --- | --- |
| `referenceMorning` | Wednesday 18 Nov 2026 · 08:40 Asia/Riyadh (05:40 UTC) | Every screen, overlay and email by default; the designed captures (D1-Q5) |
| `afternoon` | 18 Nov 2026 · 15:00 Asia/Riyadh | K7, K14 |
| `afterWindow` | Saturday 21 Nov 2026 · 08:40 Asia/Riyadh | K7, K14, D10's judged change (K14-Q9) |

- **The reference day**, 17 Nov 2026: loaded at 06:12, analysed at 06:38, the report at 07:00, data health 92 of 100, 4 files, 31 issues [mock-api; D1 §6]. Confirmed.
- **One clock module.** App code reads the time only through it, never straight from the system (inferred: otherwise no fixture clock applies). In mock builds it starts at the toolbar's clock and runs on from there. The clocks are defined once (T6).
- **In tests:** Vitest and jest-expo use fake timers with the system time set to the clock; Playwright sets the page clock to it and holds it still for captures; pytest sets the API's clock (1.8). One flow runs with the browser's zone far from the workspace's, such as `Pacific/Auckland`, to prove no formatter falls back to it [06 §12]; captures run in UTC (proposed).
- **Fixtures**, confirmed [06 §7; mock-api; MP 4]: typed with the generated types and each parsed by its Zod schema; the designed screens use the export's values (NR_0412_2, PSCell change success 51.5 % against 74.5 %, Transport "High · 82%", R-12, North region with 956 cells); long lists come from @faker-js/faker on one fixed seed; missing values stay missing, never 0, and every figure carries its unit; mock writes change an in-memory copy for the page's life, so a test reloads to reset; fixture files stay under 250 lines [MP 6.2]; the copy check reads them [scripts/checks/config.mjs].

## 3. Naming and traceability

- **Titles** start with the screen ID, then what the person sees or does, as the spec's §13 words it: "D4 approves the note" [MP 6.7; build-screen step 11]. Confirmed. A test run once per state adds the state after " · ", as E7 AC1 asks: "E7 matches the reference at 1440 in both themes (V1) · decided today" (proposed).
- **Not in identifiers.** File names are kebab-case by feature and level, such as `issue-analysis.flow.spec.ts`; no screen ID in a file, function or variable name [MP 6.7]. Confirmed.
- **pytest.** A function name is an identifier, so it names the behaviour without the ID, and the title goes in a marker: `@pytest.mark.spec("M4", "M4 goes once per address, after approval when held")` (proposed). Maestro flows carry the title in their header (proposed, checked in Phase 7).
- **Tags** in Playwright: `@flow`, `@states`, `@visual`, `@a11y`, `@perf` and `@quarantine`, so each level runs alone (proposed).
- **Tracing.** A new check, `scripts/checks/trace-tests.mjs` (proposed), reads the test titles in every spec's §13 and finds each in the batch's test files. Its table (criterion, title, file, result) goes in `reviews/<batch>/trace.md` and feeds the matrix in 12. A criterion with no test is listed in the report and leaves the batch not done [qa-engineer; batch-report].
- **Changes.** When a criterion must change, the spec changes first, then the test, and the report says so (inferred [build-screen step 1]).

## 4. Running the tests

### 4.1 Locally

| When | What runs | Who |
| --- | --- | --- |
| Each file write | Format, lint and the rule checks on that file; a violation blocks [after-edit] | The hook |
| End of each turn | The rule checks on every touched file; then `typecheck`, `lint` and `test` in each touched JavaScript package with installed modules; `ruff`, `mypy` and `pytest -q -m "not integration"` in `apps/api` once its `.venv` exists; at most 240 s a command; never blocking twice in a row [stop-gate] | The hook |
| While building | The suites of the screens or module in hand: Playwright by tag, `pytest -m integration` for the module | The builder, the `qa-engineer` |
| Batch exit | The CI stages of 4.2 for the touched packages, and from 3.1 every web suite | The `qa-engineer`, before the report |

What the stop-gate needs (inferred from `stop-gate.mjs`): each package's `test` script runs its unit tests once and exits, with no watch mode, well inside 240 s; Playwright, Testcontainers and Maestro never run under `test`; every Python test that needs a container carries the `integration` marker. Proposed script names beside the four `CLAUDE.md` fixes: `e2e` (Playwright, filtered by tag) and `emails:preview` (Mailpit).

### 4.2 CI

The Architecture runs lint, type checks, unit tests, cross-tenant isolation tests, a migration dry run on a copy of the schema and the golden-set gate on every pull request, in GitHub Actions [ARCH · Release pipeline]. No remote exists yet and Claude never pushes [CLAUDE.md]; T7 says where CI runs until then. The stages, each stopping the run when it fails:

1. The rule checks with `--all --directives`, their self-test and the hook proofs.
2. A frozen install; typecheck and lint of every package.
3. The contract: lint, and types regenerated with no difference.
4. Unit tests: Vitest (web, emails, tokens), jest-expo (field), pytest without `integration`.
5. Build checks: the live build holds no mock or toolbar module; a mock build refuses a real API address or secret [06 §7, §17]; JavaScript per route.
6. From Phase 4, `pytest -m integration` on Testcontainers: migrations, catalogue and isolation, repositories, jobs and events, idempotency, ETags, the audit chain.
7. Schemathesis against the seeded API.
8. The golden-set gate, on recorded responses.
9. Playwright: flows, states, accessibility and visual, on the mock build in Phase 3 and on the live stack from Phase 6.
10. The Mailpit preview of every email.
11. From Phase 7, Maestro on an Android emulator.
12. Performance: LCP and layout shift, reported, and a gate from 6.3.

Stages 1 to 5 run on every change; 6 to 12 on every pull request that touches their package and on every merge to `main`; everything nightly (proposed).

### 4.3 Flake policy

The step 1D brief sets the rule: a flaky test is fixed or quarantined with a backlog item, never retried silently. How it holds (proposed):
- **Flaky** means a test that fails, then passes, with no change to code or data.
- **No retries.** Vitest, Playwright, jest-expo and pytest run with no retry, and no rerun plugin is added. Waits are on conditions (Playwright's web-first assertions, `expect.poll`), never a fixed sleep or a longer timeout that hides a race.
- **On a flake** the test is fixed in the same batch, or quarantined: tagged `@quarantine` (in pytest, the `quarantine` marker), with a backlog item naming the test, the failure, the trace and the batch that fixes it, at most two batches later. Quarantined tests still run, in their own job that does not block, and every report gives their result.
- **A quarantined test that covers an acceptance criterion** leaves that criterion unmet: the report says so and the batch is not done [batch-report; CLAUDE.md].
- **Visual noise is not a flake.** Renders differ by about 0.01 %; anything over 0.1 % is a failure [02 · P13].

### 4.4 Results and reports

- **Per batch**, in `docs/implementation/reviews/<batch>/` [visual-qa; MP 11]: `tests.md`, each suite's passed, failed and skipped counts, and every failure with its title, expected and actual result, and trace or screenshot path [qa-engineer]; `visual/`, with captures, references, side-by-side and diff images and the diff table; `states.md`; `a11y.md`, axe by screen and state and the keyboard walk; `perf.md`; `trace.md`; and the reviewers' tables, `design-review.md` and `security-review.md` [design-reviewer; security-reviewer]. File names proposed.
- **Raw output** (Playwright's HTML report and traces, coverage, JUnit files) stays in each package's ignored `test-results/`, `playwright-report/` and `coverage/` folders, which the rule checks skip [scripts/checks/config.mjs]; the review cites their paths (proposed).

## 5. Each batch's test exit

The definition of done has seven lines [CLAUDE.md; MP 12]: **D1** the specs are met and the designed screens match; **D2** every state through the switcher; **D3** the five breakpoints; **D4** typecheck, lint, unit, flow and accessibility tests pass; **D5** the comment, size and token rules; **D6** the specs, `PROGRESS.md` and the matrix updated; **D7** no open reviewer failure.

**Every batch** (D4 to D7): `run-checks.mjs --all --directives`, with every tool directive listed; typecheck, lint and unit tests of every touched package; the trace check with no criterion missing; no unexplained quarantine; the reviewers that 10 names [batch-report].

| Batch type | Batches | Must pass before the report, besides the above | Lines |
| --- | --- | --- | --- |
| Web foundation | 2.1 to 2.5 | 2.1: `typecheck`, `lint` and `test` on the empty app, one Playwright run with axe, the hooks' commands. 2.2: the token test, no theme flash, reduced motion and solid surfaces. 2.3: the 20 gallery captures within 0.1 %, every kit part unit-tested and axe-clean in both themes. 2.4: C1's criteria at the test widths, the shell diff, every 06b route answering. 2.5: every fixture parses, each mock service per scenario, the store helper, the toolbar reaching every state of a sample feature, the build checks, the JavaScript budget | D1, D3 to D7; D2 from 2.5 |
| Screen | 3.1 to 3.6, 3.8, 3.9 | Every criterion's test; the state matrix complete; captures at the test widths in both themes; axe and the keyboard walk; the JavaScript budget; the two-blur check; in 3.1 the 26 designed captures within 0.1 % | D1 to D7 |
| Emails | 3.7 | 1.10 for every variant: render, text part, size, links, axe, copy, the Mailpit preview; the hand check as T5 decides | D1, D2, D4 to D7 |
| API foundation | 4.1 to 4.5 | ruff, mypy and pytest; migrations apply, roll back and dry-run; the catalogue and isolation suites; the audit chain; jobs, events, idempotency and ETags; the realm and token checks (4.3); the seed equals the fixtures (4.5) | D4 to D7 |
| Backend module | 5.1 to 5.9 | Unit and repository tests; an isolation test for every new table; every new endpoint through Schemathesis; an audit event for every state change; the migration; the module's security tests (1.9); from 5.4 the golden-set gate; mock against live for its endpoints [backend-module, "Done when"] | D1, D4 to D7 |
| Integration | 6.1 to 6.3 | The web suites on the live stack; the 26 designed captures again; the four end-to-end flows with Mailpit; the live bundle check; the performance gates; the three security families in full before any pilot (proposed, section 8) | D1 to D7 |
| Field app | 7.1 to 7.6 | jest-expo; each K spec's Maestro flows on emulators at Android 10 and the latest; offline, revoked and access changed; TalkBack and 200 % font scale; the telephony tests; at 7.6 the radio trial report (1.11) | D1 to D7 |
| Hardening | 8.1 to 8.4 | The full security run; the accessibility audit; the performance budgets on the live build; a restore rehearsal from backups [ARCH · Quality targets, "Recovery"] | D4 to D7 |

## 6. Test data

### 6.1 One set of fixtures for the web, the emails, the phone and the seed

- **Phase 3.** The typed fixtures in each feature's `mocks/` are the source [06 §7]. The emails and the field app keep their own copies, since they import nothing from `apps/web` (M4 §6; 06c §3).
- **Phase 4.** The seed is "shared with the frontend fixtures (one source for both)" [MP 10 · Phase 4; 10b, batch 4.5]. How, proposed (T6): a script exports the records behind the web fixtures to JSON in `packages/contracts/fixtures/`; the API's seed loads them through its services, never with SQL that skips row-level security, under the fixtures' clock; a test reads each seeded record back through the API and compares it with its fixture; the emails' and the phone's copies are checked against the same JSON.
- **The seed holds** the fixture workspaces (North region and South region), one person per role preset, the reference day with its loads, run, issues, notes, approvals, replies and reports, and the fixtures' own IDs, so links in emails and in the seeded API agree (inferred).
- **Not seed data:** the golden set and any client file. Client data never enters the repository unless it is anonymised and the user approves (T9); development uses "synthetic data and anonymised sample files" [ARCH · Environments].

### 6.2 Fake values that must never look real

The specs mark their fixtures "all fake" (F7, J11, M4 §6). These rules make that checkable (inferred from MP 8.5, CLAUDE.md rule 9 and the `security-reviewer`'s item 6; the reserved ranges come from the standards named).

| Kind | Rule | Example |
| --- | --- | --- |
| Email addresses | Reserved domains only: `example.com`, `example.org`, `example.net`, and names under `.example` [RFC 2606] | `layla.haddad@example.com`, `noc-alerts@operator.example` |
| Web addresses | The same domains; `.test` for local hosts [RFC 6761] | `https://cellscribe.example` |
| Phone numbers | A range set aside for fiction, such as the United Kingdom's +44 7700 900000 to 900999 | `+44 7700 900123` |
| IMSIs and IMEIs | IMSIs on the test network code, MCC 001 and MNC 01 [ITU-T E.212]; IMEIs that fail their check digit | `001010000000042` |
| IP addresses | The documentation ranges 192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24 and 2001:db8::/32 [RFC 5737; RFC 3849] | `203.0.113.10` |
| Operators and brands | "Sample Telecom" and "the operator"; no real operator's name or logo [MP 8.5]; a vendor's name only as the name of its file format | — |
| People | Invented names; never a real employee, client contact or public figure | "Bilal Ahmed" (J3) |
| Keys, tokens, passwords | Marked as fixtures and never in any real provider's key format; the fixture password lives in the seed or fixture file and is never written in chat [CLAUDE.md rule 9] | J15's `newKeyOnce`, labelled as a fixed fake value |
| Money | The fixtures' plan prices only; no card or bank number anywhere | "INV-2026-011" (J18) |
| Places and text | Invented sites and coordinates, never an operator's site list; cells named as the export names them; complaint texts invented, and masked wherever a model would see them [07 §10] | `NR_0412_2` |

A string shaped like a real secret in a fixture is a review failure [security-reviewer]. The copy check reads the fixtures too [scripts/checks/config.mjs].

## 7. Questions, approved on 20 Nov 2026 (02c §2)

**For the user.** T-numbers are local to this plan; each gets a P number when 02 records it.

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| T1 | Visual checks for the 83 undesigned screens **Approved, P117.** | (a) Captures only, judged by the design reviewer. (b) Once a batch is approved, its 1440 and 390 captures in both themes become baselines in `apps/web/e2e/baselines/`, checked at 0.1 % with Playwright's screenshot assertion, and changed only by a batch that changes that screen, with the reviewer's sign-off | (b): it catches a kit change that breaks a screen nobody is looking at; at four images a screen, the repository stays small |
| T2 | One pinned environment for pixel diffs. The reference used Playwright 1.64.1 and Chromium build 1248; ADR 0006 records 1.65.1 for the web; another browser or font build can move more than 0.1 % of pixels **Approved, P116.** | (a) Render B3's set and run every diff in one Playwright container image, pinned with the web's Playwright and using the fonts the app self-hosts; a browser upgrade re-renders the set from the clean boards in its own batch, never in a batch that changes screens. (b) Run the diffs with `scripts/reference`'s Playwright 1.64.1. (c) Pin the web to 1.64.1 | (a): B3 is rendered anyway before 3.1; the image pull needs approval |
| T3 | The build Playwright tests **Approved, P116.** | (a) A production-mode mock build with the toolbar, served by `next start`; 06 §13 then reads "development builds" as builds that are not live. (b) The development server, with its overlay switched off for captures | (a) |
| T4 | The "mid-range laptop" profile [MP 6.12] **Approved, P116.** | (a) The CPU slowed 2×, 10 Mbps down and 40 ms round trip, five cold loads, the median; 4G for the worklist. (b) Lighthouse, a new dependency | (a), recorded in `perf.md` with each run |
| T5 | The emails' hand check (B30) and a rendering service **Approved, P117.** | (a) Split B30: 3.7 ends on render tests, axe and the Mailpit preview; the hand check in Gmail, Outlook and Apple Mail, light and dark, moves to 5.6, once B15's sender reaches real inboxes, done by a person with screenshots in `reviews/5.6/`. (b) A paid rendering service, which needs an account, a cost and fixture emails sent to a third party. (c) Keep the hand check in 3.7, with a test sending account set up early | (a); (b) only if a client reports a rendering fault |
| T6 | One source for the clocks and the shared fixtures **Approved, P117.** | (a) The clocks and the seed's records live once in `packages/contracts/fixtures/` (JSON plus a typed module); the web's and the phone's `lib/mock/clock.fixtures.ts`, and the emails' fixtures, re-export them, so the specs' paths hold; the API's seed loads the JSON. (b) Copies in each package, compared by a check | (a) |
| T7 | Where CI runs before a remote exists **Approved, P117.** | (a) Write the GitHub Actions workflows at 2.1 and in Phase 4, to run once the user pushes; until then each batch exit runs the same stages locally with one script. (b) Local runs only, with CI written in Phase 8 | (a) |
| T8 | Test tools outside ADR 0006 **Approved, P117.** | An OpenAPI linter with custom rules (Redocly CLI or Spectral) at 2.5; Hypothesis for the number checker at 5.4; Maestro and the Android JUnit tools at 7.1; a secret scanner at 8.1; no Lighthouse | Ask for each at its batch, with its name, licence and size |
| T9 | The golden set: data, storage and "agreement" **Approved, P118.** | Data: (a) a synthetic set from the fixtures with answers set by code, which proves the harness only; (b) pilot cell-days labelled by two senior engineers [PLAN · Next steps]. Storage of client data: (c) in the repository, anonymised, with the client's consent; (d) outside it, fetched by CI from protected storage. Agreement, which ARCH leaves undefined: (e) at least 18 of the top 20 cells in common; (f) the likely cause matches on at least 90 % of them | (a) at 5.4, then (b) before the pilot; (d); gate on both (e) and (f) |
| T10 | Phones for the field app **Approved, P118.** | (a) Two physical Android test phones with different chipsets, plus emulators for Maestro. (b) A cloud device farm, which needs an account and sends the app to a third party | (a), bought before Phase 7; (b) only if the pilot names models we lack (02 §8) |
| T11 | When the radio trial runs. The Product plan runs it "alongside the MVP, so device gaps surface early"; 10b puts it at 7.6 **Approved, P118.** | (a) A short trial batch during Phase 5: a development build with the telephony module and a raw readings screen, on the two phones. (b) Keep 7.6. (c) At the start of 7.4 | (a): the gaps reshape K4 to K7 before they are built |

**Approved as P119:** C1-5, E7-Q6 (a), D1-Q5 and 06 Q17, as 1.4 sets them (A1-Q2 is the media plan's). Still proposed: the folders, script names, tags, markers and file names above.

## 8. Found while writing this plan

- **06 §13, line 324:** the toolbar's controls have no named fixture variant and no clock, yet D1 §8 and K7 reach states that way and the definition of done needs every state through the switcher (2.1). Fixed at step 2.5 if approved.
- **06 §13, line 323:** the toolbar loads "only in development builds"; T3 decides whether a production-mode mock build counts.
- **ADR 0006, line 32, and PROGRESS, line 32:** two Playwright versions, so two browser builds (T2).
- **Backlog B30, line 36:** the hand check is due "before the emails batch is done", but no sender reaches real inboxes until B15 (line 21, Phase 5 step 6) (T5). Batch 3.7 [10, line 59] also needs Mailpit, which `infra/` brings in 4.1 [10b, line 9], so its image is asked for at 3.7.
- **System Architecture, line 328:** "90% agreement … on the top 20 cells" does not say what agrees (T9).
- **Product plan, line 339, against 10b, line 56:** when the radio trial runs (T11).
- **Product plan, line 337, against 10b, line 64:** the security tests belong to the MVP's weeks 11 to 12, while 8.1 comes after V1 and the field app; this plan runs them in their modules and in full at 6.3 (section 5).
- **`visual-qa` skill, line 35:** it sets the release to V1 but not `field` and `manager_pages` off (C1-5), nor `change_proposals` on for E7; the main thread updates it once this plan is approved.
- **`stop-gate.mjs`, line 14:** it filters on a pytest `integration` marker that no plan file defined; 1.8 and 4.1 define it.

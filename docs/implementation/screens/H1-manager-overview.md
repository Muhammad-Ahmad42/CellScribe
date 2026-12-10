# H1 · Manager overview

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | H1 · Manager overview [INV · H1] |
| Route | `/w/[workspaceId]/manager`, route group `(app)`, inside the app frame (C1); rail area Manager, in More on phones [06b · H1, Rail areas] |
| Release | V1, flag `manager_pages` [06b · Flags]. In the MVP the rail item and the route are absent (flag off: A9 [06 §8]); managers get summaries by email (M4, M5) and approve from E7 [INV · H]. Parts need their own flags: Open worklist `web_workspace`; compliance packs `compliance_packs`; external replies `external_sends` |
| Label | inferred [INV · H1]. Not designed. The read and its fields are **inferred**; the figures' wording is proposed |
| Can see it | `manager_views.read`: Manager and Viewer [07b · 4]. Two cards need their own capability: Top issues `issues.read`, What waits for you `approvals.read`. A card the person may not see is not rendered |
| Can act on it | Open an issue: `issues.read`. Approve: each item's `allowed_actions` decides [F3; 07 §11], over `approvals.decide.<type>` (07b · 4). Open a compliance pack: `compliance_packs.read`. A Viewer sees every figure and every action disabled with its reason. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Dashboard · D1 Home" [patterns · D1], the model for dashboards, as F1 does: D1's plain page header; the Key KPIs section's cards (grid `minmax(min(220px, 100%), 1fr)`, gap 16); the bottom row of a Top issues card (`flex: 2 1 560px`) beside a side card (`flex: 1 1 300px`); E7's item rows for the approvals card [board d1-home; board e7-approvals]. Screenshots: `reference/screenshots/d1-home--midnight.png`, `d1-home--daylight.png`, `e7-approvals--midnight.png`. It is not one of the six designed screens, so no pixel match applies.

## 3. Purpose, entry points and exits

Show a manager the workspace's health at a glance, the biggest problems and the items that wait for their approval [INV · H1].

- **Entry.** The rail's Manager item [06b · Rail areas]; the crumb "Manager" on H2 and H3; M8 for items that have no page of their own opens E7, not here.
- **Exits.** D4 (an issue); D2 (V1) or E6 (Top issues' link); E7 and each item's page (Review); G3 (a compliance pack, `?pack=`); H2 and H3 (the header); O6 for an external reply (V1).

## 4. Layout

Inside C1: main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Widths follow D1's rules (D1 §4); nothing here is measured.

| Region | Rule [patterns · D1; 05b §7.3] | Kit and utilities |
| --- | --- | --- |
| Page header, plain | Title and Mist line (gap 2) at the start; secondary "Team workload" and "Operations" at the end (gap 8); aligned to the bottom; wraps with gap 16 | `PageHeader` |
| Banner slot | The partial and stale banners, between the header and the health section, full width | `Banner` warning, `StaleBanner` |
| Health section | A `section`: heading row 24 ("Workspace health", a Mist hint "14 days to 17 Nov", and at the end a SegmentedControl "Cards", "Table"), gap 12, then a grid `minmax(min(220px, 100%), 1fr)`, gap 16 | `grid-fit` with `--container-kpi-grid`; heading `text-section-heading` |
| Health card | `article` Card, padding 16 × 18, gap 4: the label (`text-label` Mist, with a small critical Pill when the figure is critical); the figure (`text-figure-lg`) with the Sparkline 96 × 28 at the end; the line (`text-meta` Mist) | D1's KPI card: `py-4 px-card-compact-inline gap-1` |
| Table view | In place of the cards: a Table of 14 day rows by 5 columns, in the frame that scrolls sideways | `Table` |
| Bottom row | Flex row that wraps, gap 16, stretched | `flex flex-wrap items-stretch gap-4` |
| Top issues | D1's card, five rows | `grow-2 basis-split-main min-w-0 p-0 overflow-hidden`; `min-w-card-table` |
| What waits for you | `aside` Card, `flex: 1 1 300px`, padding 18 × 20, gap 10: head (title, the count in `text-head-count`), up to five rows of E7's compact form, then tertiary sm "Open approvals" and, with `compliance_packs`, "Open compliance packs" | `grow basis-split-side py-card-block px-card-inline gap-card-tight` |

**Health cards** (five): Availability; Critical issues; Major issues; Users affected; Attempts affected. A word unit is `text-figure-unit` Mist. **Waiting rows:** the type word (`text-label` Mist) over the title (a link, 600), the waiting time in Mist at the end, and below it the actions: secondary sm "Review", primary sm "Approve" (or "Approve and send" for a reply), as E7 draws them.

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Card, Table, Sparkline, SegmentedControl, Pill (critical, success, warning, outline; small), Confidence, Button (secondary, primary, tertiary; small), Banner (warning), StaleBanner, ViewOnlyBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton`, `Gate` [06 §8]. O6 and O7 are overlays with their own specs. No new component.
- Icons, proposed [05 §9]: `chevron-right`, `circle-check`, `triangle-alert`, `octagon-alert`, `inbox`, `activity`, `mail`, `shield-check`, `send`.
- Code home. The route file composes features and nothing imports across them [06 §2.3; 02 · P39], as D1's does:

| Part | Feature | Store (inferred names) | Capability |
| --- | --- | --- | --- |
| Header, health section | `manager` | `manager-overview-store`, service `manager-overview-service` (`.mock.ts`, `.http.ts`) | `manager_views.read` |
| Top issues | `worklist` | `top-issues-store`, the card D1 uses | `issues.read` |
| What waits for you | `approvals` | the approvals store that E7, D1 and C1 share | `approvals.read` |

  Components in `manager`: `components/health-section.tsx`, `health-card.tsx`, `health-table.tsx`. Copy namespace `manager`; the cards of other features use their own namespace [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Today | date | — | "Wednesday 18 Nov 2026" in the workspace zone, named in the line's Tooltip "Times in Asia/Riyadh (UTC+03:00)" (P59) | the clock; `/v1/me` → `workspaces[].time_zone` | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 08:40 Asia/Riyadh); `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager) |
| Overview | `ManagerOverview` | — | the page | `GET /v1/workspaces/{ws}/manager/overview?days=14` (**inferred**: no source has it; it is a read over D1's loads, issues and KPI reads) | `features/manager/mocks/manager-overview.fixtures.ts` · `managerOverviewFixtures.referenceDay` (day 2026-11-17) |
| Day, workspace | `YYYY-MM-DD`; string | — | the line "data for 17 Nov"; the workspace name | `day`, `workspace_name` (inferred) | `referenceDay` ("North region") |
| Availability | `value`, `target`, `unit`, `trend[14]` | % | "99.2%", "Target 99.0%"; critical Pill when below target | `availability` (**inferred**; which KPI and its target are H1-Q1 and D1-Q7) | 99.2, 99.0; 14 daily values ending 99.2 |
| Issue counts | `critical`, `major`, `trend_critical[14]`, `trend_major[14]` | issues | "4" and "11"; the line "of 31 issues" for the total (inferred, D1's run counts) | `issues` (inferred) | 4, 11, total 31 |
| Impact | `users`, `attempts`: integers or null, each with `missing_reason`; `trend[14]` | users; attempts | "1,760" "users affected"; "4,812" "failed attempts" (the nouns come from the KPI catalogue [D4 · 6]); null: "—" with its reason in a Tooltip, never 0 | `impact` (**inferred**, N14: the count with its unit, never the score; H1-Q2) | 1,760 and 4,812 (D4's figures for the leading issue, **proposed** as the day's total); `.noCounters` null |
| Trend days | 14 dates | — | the Table's rows, "4 Nov" to "17 Nov" | `days[]` | 2026-11-04 to 2026-11-17 |
| Partial, stale | the `partial` mark with `files_loaded`, `files_expected`; the `stale` mark | files | the banners (section 8); stale after 26 hours by default, decided by the API [02 · N17] | `partial`, `stale` [06 §6.4] | `.partial` (3 of 4); `.stale` (arrived 17 Nov 06:12) |
| Top issues | five issues, as D1 §6 | — | D1's table | `GET /v1/workspaces/{ws}/issues?limit=5` [04 §4] | `features/worklist/mocks/issues.fixtures.ts` · `issuesFixtures.topFive` |
| Waiting for you | count; up to five items: `subject_type`, `label`, `requested_at`, `allowed_actions`, `target` | items | "Note · NR_0412_2" 2 h; "External reply · regulator desk" 40 min; "Compliance pack · week 46" 15 min | `GET …/approvals?limit=5` and `…/approvals/summary` (inferred, E7 §6) | `features/approvals/mocks/approvals.fixtures.ts` · `approvalsFixtures.waitingForYou`, `.summary` |
| Decision write | `decision` `approved`, `content_hash` | — | — | `POST …/approvals/{id}/decision` with an `Idempotency-Key` [07 §11] | the mock write of E7 §6 |
| Capabilities, flags | — | — | parts shown or disabled | `/v1/me` | `meFixtures.twoWorkspaces`, `.viewer` (proposed), `.engineerNoApprovals`, `.managerV1` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.approvalAlreadyDecided`, `.contentChanged` |

- Every time is in the workspace zone [06 §12]; figures use tabular numerals; a missing value is a dash with its reason.
- **Live updates** [06 §6.5]: the approvals card follows `approval.requested`, `approval.decided` and `reset`, refetching in place; the overview and Top issues follow `reset` and `issue.created`, folded into one refetch, with data kept on screen meanwhile.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open team workload | Header, secondary | H2 | `manager_views.read` | none | H2 opens | — |
| Open operations | Header, secondary | H3 | `manager_views.read` | none | H3 opens | — |
| Switch cards and table | SegmentedControl | Shows the table view or the cards; sets `?view=table` (inferred); focus stays | `manager_views.read` | none | the section changes | — |
| Open an issue | A cell name in Top issues | D4 for that issue | `issues.read` | none | D4 opens | — |
| Open worklist; Open results | Top issues head | V1 with `web_workspace`: D2 for the day. Otherwise E6 for the run | `issues.read`; `analyses.read` | none | the page opens | Hidden when not allowed |
| Review | Secondary sm "Review" or the title | The item's page as E7's Review (E7 §4.2) | that page's view | none | the page opens | Plain text when not allowed |
| Approve | Primary sm "Approve" | Posts the decision; the row leaves; the count follows | `approve` in `allowed_actions` | none for a note, a report or a compliance pack | Toast "{Type} approved · {label}" with "View {note, report, pack}" | Section 8 |
| Approve and send (external reply, V1) | Primary sm | O6 confirms the send first [INV · O6; E7 §7] | `approve`; `external_sends` | O6 | Toast "Reply approved · {label}" with "View reply" | O6's spec |
| Reject | Not offered here (H1-Q5) | Review opens the item, where O7 is reachable | — | — | — | — |
| Open approvals | Tertiary sm | E7 | `approvals.read` | none | E7 opens | — |
| Open compliance packs | Tertiary sm | G3 | `compliance_packs.read`, `compliance_packs` | none | G3 opens | Hidden when not allowed |
| Retry | A part's error state | Reloads that part only | as the part | none | the part fills | the error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8]. While a decision runs its button shows its loading form and the other buttons are disabled.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | every read answers | Title "Manager overview". Line "Wednesday 18 Nov 2026 · North region · data for 17 Nov". Buttons "Team workload", "Operations". Section "Workspace health", hint "14 days to 17 Nov", "Cards", "Table". Cards: "Availability" "99.2%" "Target 99.0%"; "Critical issues" "4" "of 31 issues"; "Major issues" "11" "of 31 issues"; "Users affected" "1,760" "5G users kept on LTE only"; "Attempts affected" "4,812" "failed attempts" (the lines are D4's). Top issues: D1's rows; "Open worklist" (or "Open results"). Side card: "What waits for you" "3"; "Note · NR_0412_2" 2 h; "External reply · regulator desk" 40 min; "Compliance pack · week 46" 15 min; "Open approvals"; "Open compliance packs" | default |
| Loading | first load | The title shows at once; the data part of the line is a 12-high Skeleton; each card is a skeleton in its own shape (12, 32 and 12-high blocks; Top issues its head and five 48-high rows; the side card three rows); `aria-busy="true"` on each | slow |
| Error, one card | that read fails | ErrorState in the card: "Couldn't load workspace health", "Couldn't load issues" or "Couldn't load your approvals"; then the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost."; "Reference {traceId}"; "Retry". The rest works | error, for one feature |
| Rate limited | 429 | As error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Empty | no analysed day yet | EmptyState, full page form, `inbox` icon: "No data yet" · "Workspace health appears here after the first analysis." · "Open analyses" (E1, `analyses.read`; plain text without it) | empty |
| Empty, one card | nothing waits | "Nothing waits for you" · "Items that need your approval appear here." · "Open approvals". Top issues: "No issues on 17 Nov" · "All 956 cells stayed within their normal range." | empty, for one feature |
| Not enough data | fewer than 14 days of history | The cards show the day's figure; in place of the sparkline an outline Pill with the dashed circle "Not enough data"; the hint reads "{n} of 14 days"; the Table view lists the days there are | `managerOverviewFixtures.notEnough` |
| Partial data | the `partial` mark | Warning Banner: "**Partial data.** 3 of 4 files loaded for 17 Nov; the figures may change." with tertiary "Open data health" (E4, `loads.read`) | partial |
| Stale | the `stale` mark | StaleBanner: "**Stale data.** The last file arrived 17 Nov 2026 · 06:12." with tertiary "Check data sources" (J7, `sources.read`) | stale |
| Missing count | `impact` value null | "—", with the reason in a Tooltip such as "No counters in the source" | `.noCounters` |
| Waiting for approval | an item waits for the manager | The side card's rows carry "waiting {time}" as E7's, with the approver named by Review's page | default |
| View only | the person has no approve action | Info `ViewOnlyBanner` above the side card: "View only. Ask an admin for the manager role to approve." Buttons disabled with their reasons | `meFixtures.viewer` |
| No permission | `manager_views.read` missing, or 403 | A8 in place [06 §3.3]; a card whose capability is missing is not rendered; a 403 also refreshes `/v1/me` | no permission |
| Success | an approval finishes | The toasts of section 7 | default |
| Not applicable | Validation, Offline | No form; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- Opens O6 (external reply, V1) from Approve and send. The frame's O1 to O4 and O14 apply [C1]. O7 is reached through Review.
- No email is sent from H1, and none links here [06b · Emails]. M8 for a compliance pack opens G3, and for other items E7 or their page.
- O4's help for the page (**proposed**): "Manager overview shows workspace health, the top issues and what waits for your approval."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Header on one row; the five health cards on a row of up to five (the grid fits as many as 220 allows); Top issues and the side card side by side |
| Laptop, 1024 to 1279 | Icon rail, padding 24. Health cards three to a row; Top issues and the side card side by side, narrower |
| Tablet, 768 to 1023 | Menu sheet. Health cards two to three to a row; Top issues and the side card stacked at full width; the table scrolls sideways in its frame [05 §6.2] |
| Phone, under 768 | Bottom bar (Manager sits in More), padding 16. One column; the header's buttons wrap under the line, full width. Health cards one to a row. Top issues becomes a list of cards as D1's. The Table view scrolls sideways in its frame. Approve and Review stack full width |

Controls keep their drawn size and grow their hit area to 44 on coarse pointers [02 · DS5]. Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

05 §8 presets only (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise [C1] | Fade |
| Sparklines | first render | One line reveal over `--dur-panel`; a refresh moves to the new value over `--dur-panel` | Drawn at once |
| Cards and table | switching the view | Fade over `--dur-fast` | At once |
| A decided row | after Approve | Leaves with a fade over `--dur-panel` | At once |
| Buttons, links | hover, press | Colour at `--dur-fast`; the busy icon spins | Still icon |
| Toasts | after an approval | Slide over `--dur-panel` | Fade |
| Skeletons | loading | The export's 1.6 s pulse | Still |

## 12. Accessibility

- `h1` is the title; the document title "Manager overview · CellScribe". Each card is a `section` labelled by its `h2`; "Workspace health" is an `h2` and each health card an `article` labelled by its metric. The line's Tooltip names the zone and its accessible name ends "…, times in Asia/Riyadh" (P59).
- Sparklines are `aria-hidden`, since the card states the figure; the trend is available to everyone as the Table view, with `scope="col"` headers and a caption "Workspace health, 4 to 17 Nov". The SegmentedControl is a group named "Health view" with `aria-pressed`.
- Status is an icon and a word: "Critical", "Major", "Below target", "Not enough data". Visible labels begin the accessible names [WCAG 2.5.3]: "Approve Note NR_0412_2", "Review Compliance pack week 46", "Open approvals".
- Keyboard order: header buttons, the view switch, the health cards (no stops, they are text), Top issues' links, the side card's rows and buttons, its links. Live data changes are not announced; C1 announces the count. Toasts are `role="status"`, failures `role="alert"`.
- The Top issues frame is focusable and named as D1's. `--focus-ring` on every control; AA in both themes; cards solid under reduced transparency or solid surfaces.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `manager_pages` off the route answers A9 and the rail has no Manager item | "H1 is absent when manager pages are off" |
| 2 | The five cards show the fixture figures with their units, and a null count shows a dash with its reason | "H1 shows health figures with units and dashes" |
| 3 | The Table view lists 14 days and the same figures as the cards | "H1 offers a table view of the trends" |
| 4 | Top issues lists five rows; a cell opens its D4; the link follows `web_workspace` | "H1 lists the top issues and opens each one" |
| 5 | Approve on a note posts one decision with one idempotency key, the row leaves, the rail count follows | "H1 approves a note from the side card" |
| 6 | An external reply opens O6 before it is sent | "H1 asks O6 before sending an external reply" |
| 7 | A Viewer sees every figure and every action disabled with its reason | "H1 is view only for a viewer" |
| 8 | A card without its capability is not rendered | "H1 shows only the cards the person may see" |
| 9 | One feature's error fills only its card, with Retry | "H1 keeps the page working when one card fails" |
| 10 | Partial, stale, empty and not enough data show the copy of section 8 | "H1 shows partial, stale, empty and not enough data" |
| 11 | An `approval.decided` event refreshes only the side card | "H1 refreshes one card per live event" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10 | Playwright: "H1 at the test widths" |
| 13 | No serious or critical axe violation in both themes, in default, empty, error and partial | Playwright: "H1 passes accessibility checks in both themes" |

**Before the V1 build:**

None of these blocks the MVP.

- **H1-Q1 (user) · Availability and its target.** Which KPI "availability" is and where the target comes from (D1-Q7; J6). Options: (a) the KPI the workspace marks as availability in J6, with the target it sets. (b) Fixed names. Recommendation: (a).
- **H1-Q4 (user) · Critical and warning.** The inventory says "critical and warning issues"; the severity scale is critical, major, minor (S11). Options: (a) show Critical and Major, with Major in the warning colour as D1 does. (b) Show a warning count that adds major and minor. Recommendation: (a).
- **H1-Q5 (user) · Reject on H1.** The inventory names "approve" only. Options: (a) Review opens the item, where reject is reachable (as written). (b) Add Reject here with O7. Recommendation: (a): one place to give a reason.
- **H1-Q6 (user) · Viewers.** 07b gives `manager_views.read` to Viewers. Recommendation: keep, with approve disabled.
- **H1-Q2 (architect) · Totals of users and attempts.** Whether the day's total sums issues, counts distinct users, or counts the leading episodes only, since issues overlap. Recommendation: the API computes one total per day over episodes and states its basis in a `basis` field; the web shows it as given.

**Settled by ADR 0010 (20 Nov 2026):**
- **H1-Q3 · ADR 0010 (rule 3):** a screen that shows several modules' data gets one composed read from the API, with a status per part; the web never composes across services. Whether Top issues and approvals keep their own reads is not stated.

**For a later step:**
- The inferred endpoint and fields are fixed with the contract at step 2.5. The fixed 14-day window is the inventory's; the totals in the fixture are proposed until H1-Q2 is settled.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).

# D10 · Change verification

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D10 · Change verification |
| Route | `/w/[workspaceId]/changes/[changeId]`, route group `(app)`, inside the app frame (C1) [06b · D10]. Query, all **inferred** [06b · Rules; 06 §10]: `?verification=` for an earlier verdict (the latest when absent), `?kpi=` for the KPI in the chart and the per-cell table, `?view=table` for the chart's table view |
| Release | V1, flag `changes` [06b · Flags]. With the flag off the route is Page not found (A9) [06 §8]. Field results and "Plan a field visit" need `field` (V1); cell links need `web_workspace` (V1) |
| Label | confirmed [INV · D10; PLAN · Functionality map, Fix verification; DID · Key screens, Verification]. The verdict's confidence is named by the inventory but has no column and no method in any source (Q5). Per-cell results, acceptance and both write endpoints are **inferred** |
| Can see it | `changes.read`: Readers, that is Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4] |
| Can act on it | Accept the verdict and Run again: `verifications.run`, Engineer [07b · 4], and the action in the verification's `allowed_actions` [F3]. Open the change email (F3): `agent_runs.read`. Open a cell (D5): `cells.read`. Open a field session (K14): `field_sessions.read`. Plan a field visit (K13): `visits.read` to open it, `visits.plan` to plan there [07b · 4] |

## 2. Reference

Not designed. It follows "Detail and evidence · D4 Issue analysis" [patterns · D4]: board `reference/extracted/boards/d4-issue-analysis.html`, screenshots `reference/screenshots/d4-issue-analysis--midnight.png` and `reference/screenshots/d4-issue-analysis--daylight.png`.

- The main column takes D4's "What happened" card (the headline figure with its "vs" line, the trend chart, the view switch) and D4's compact table from "Fault signature that fired" for the KPIs, the cells and the field results [board D4].
- The Verdict card takes the place of D4's Note card: its accent border while it waits, its label and value lines, its actions at the foot. Confidence is drawn as D4's causes ("High · 82%" with the meter) [board D4].
- "How it was compared" uses RuleRows [05 §10.1]; "Open the change email" follows F5's "Open the email run" [board F5]. The header with breadcrumbs follows E6, D4 and F5 [patterns · Page header].
- As D14's decision card in the same feature, the Verdict card comes first when the columns wrap [D14 spec].

## 3. Purpose, entry points and exits

Judge one change: before and after per KPI and per cell, the pass or fail verdict with its confidence and how it was compared, so an engineer can accept the verdict or run it again [INV · D10; DID · Key screens].

- **The rules.** Before: the same hours over the 7 days before the change; after: the agreed days, 3 by default. Rates with counters by ratio of sums and a two-proportion test; levels by a Mann–Whitney test on hourly values. Below a KPI's minimum sample, "not enough data". The change passes when the targeted KPI improves or holds and no guard KPI worsens beyond its tolerance; it fails when any guard KPI does. Field results at the same test points join the verdict when they exist [DID · Before-and-after statistics; PLAN · Field app, Change validation].
- **Who does what.** Analysis computes the statistics; `workflow.verification` stores the verdict, one or more per change [04 · 2; DID · Table catalogue]. A fail suggests the rollback [DID · Change validation, step 6; ARCH · Other flows].
- D10 shows no model-written text: every figure and the verdict are computed by code [ARCH · Key decisions 10] (inferred: no source puts a note on this page).
- **Entry points.** D9's summary link, and D9 after registering; K14's "Open the change" [06b · D10, K14]; the address typed.
- **Exits.** The crumb "Changes" (D9); "Open the change email" (F3); a cell (D5, `?tab=changes`); a field session (K14); "Plan a field visit" (K13, which names D10 among its entry points [06b · K13]).
- **Frame.** Current rail area: Changes.

## 4. Layout

Inside C1; main as the shell gives it, 20 at the top under breadcrumbs, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header with breadcrumbs:** crumbs "Changes › {summary}"; the title with the verdict pill beside it; a Mist meta line; at the end, secondary "Open the change email" when the change came from the email [patterns · Page header].
2. **Banners**, full width, only when they apply: an earlier verdict (info), running again (info), partial (warning).
3. **Body**, gap 16, aligned to the top, as D4. From 1280: two columns, main (basis 600, grows 2) and side (basis 340, grows 1) [05b §7.3]. The Verdict card is first in the document and is placed at the top of the side column; the side column's other cards follow it. When the columns wrap, the order is: the Verdict card, the main column, the other side cards.
   - **Main column**, a stack with gap 16:
     - **Before and after**: head with the title, the KPI Select (`?kpi=`) and the "Chart" · "Table" switch; the headline figure as D4's, `text-figure-xl`, with "vs {before} before the change"; a line in the result's status colour with its icon; the TrendChart (640 × 196 [05b §7.6]) or its table.
     - **By KPI**: compact table, columns KPI (with a Mist role line), Before, After, Change, Test, Samples, Result.
     - **By cell**: compact table for the KPI in `?kpi=`, columns Cell, Before, After, Change, Result.
     - **Field results at the same points** (`field` only): a Mist line naming both sessions, then a compact table, columns Point, Test, Before, After, Change.
   - **Side column**, a stack with gap 16:
     - **Verdict** card, padding 18 × 20, gap 14, with the accent border while the verdict waits for acceptance [board D4]: title and pill; "How sure" with the Confidence meter; four label and value lines; the accepted line; the failed banner; "Accept verdict" (primary, full width), "Run again" (secondary, full width); a Mist hint.
     - **How it was compared**: RuleRows.
     - **The change**: label and value lines; the cells' names, ten at most, with "Show all {count}".
     - **Verdicts for this change**, when there is more than one: one row per verdict, the current one marked.

Chart parts: the KPI line and area (`s-line`, `s-area`) across both windows; the before average as the dashed comparison (`s-cmp`); the change as the proposed `marker` part (D8 §5). The normal band is left out: the line is the change's cells together, and a band is one cell's normal [DID · Rollups and baselines].

## 5. Components

- **Kit.** PageHeader with Breadcrumbs, Card (accent), Pill, Confidence, TrendChart, SegmentedControl, Select, Table (compact, with VisuallyHidden captions), RuleRow, Banner (info, warning, critical; compact), Button (primary block, secondary, tertiary), Link, Toast, Tooltip, `NotEnoughData`, `PartialData`, ErrorState, LoadingState, Skeleton, `ActionButton`, `Gate` [components; 05 §10; 06 §8].
- No new component beyond the TrendChart's proposed `marker` part, proposed with D8.
- **Code home.** Feature `changes` [06 §2.2], beside D9, D13 and D14: `components/change-verification-view.tsx`, `components/before-after-card.tsx`, `components/kpi-results-table.tsx`, `components/cell-results-table.tsx`, `components/field-results-card.tsx`, `components/verdict-card.tsx`, `components/comparison-method-card.tsx`, `components/change-facts-card.tsx`, `components/verdict-history.tsx`, and D9's `components/change-verdict-pill.tsx`. Services: D9's `services/changes-service.ts` and `services/verifications-service.ts` (`.mock.ts`, `.http.ts`). Store `store/change-detail-store.ts`, keyed by change in the workspace's store registry [06 §6.3]. Hooks `hooks/use-change.ts`, `hooks/use-verification.ts`, `hooks/use-verdict-actions.ts`. Copy in `changes`.

## 6. Data

Reads: `GET /v1/workspaces/{workspaceId}/changes/{changeId}` (**inferred**, D9-Q6) for the change, and `GET /v1/workspaces/{workspaceId}/verifications/{verificationId}` [DID · Endpoints] for the verdict, whose fields beyond the DDL are **inferred**. Fixtures: D9's rows in `features/changes/mocks/changes.fixtures.ts` (`changePassed`, `changeWaiting`, `changeChecking`, `changeFailed`, `changeNotEnoughData`, `changeRerun`) and `features/changes/mocks/verifications.fixtures.ts`. Texts are **proposed** as in D9; numbers and days are the sources' where noted.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Summary, reference | strings | — | the title; the reference in the change card | change → `summary`, `ticket_ref` [DID · Workflow] | `changePassed`: "X2 link repaired on ring R-12", "CR-2291" |
| Cells | array `{ id, name }` | cells | "23 cells" in the meta line; names in the change card | change → `cells` (`cell_ids` [DID · Workflow]; names **inferred**) | `changePassed`: 23 on ring R-12, NR_0412_2 first [board E6] |
| Done, window, window end | RFC 3339; integer; RFC 3339 | days | "18 Nov 2026 · 07:00 Asia/Riyadh"; "3 days, to 21 Nov · 07:00" | change → `done_at` (null until the change is done), `status` (`planned`, `done`, `cancelled`; a window opens only when done; ADR 0010 · P128), `window_days` [DID · Workflow]; `after_window_end` (**inferred**) | `changePassed`: 2026-11-18T04:00:00Z, 3 |
| Rollback plan | string or null | — | the change card; the failed banner | change → `rollback` [DID · Workflow] | `changeFailed`: "Set the offset back to its earlier value." |
| Origin | as D9 | — | meta line; the change card's "Registered" | change → `origin`, `email_id`, `registered_by`, `registered_at` (**inferred**, D9) | `changePassed` (from the email) |
| Verdict state | as D9 | — | the pill | change → `verdict_state` | every row |
| Verdicts | array `{ id, verdict, decided_at, accepted }` | — | "Verdicts for this change" | change → `verifications` (**inferred**: one or more per change [DID · Table catalogue]) | `changeRerun` (two) |
| Running | `{ job_id, step }` or null | — | the checking state; the step's name in Mist | change → `running` (**inferred**: long work answers 202 with a job link [DID · Conventions]) | `changeChecking` |
| Windows | before and after ranges | — | "11 Nov · 07:00 to 18 Nov · 07:00"; "18 Nov · 07:00 to 21 Nov · 07:00" | verification → `before_range`, `after_range` [DID · Workflow] | `verificationPassed` |
| Per-KPI results | array `{ kpi { code, name, unit, kind }, role, before, after, difference, test, p_value, samples { before, after, unit }, result }`; kind `rate` or `level`; role `target` or `guard`; test `two_proportion` or `mann_whitney` | the KPI's; samples in attempts or hours | "74.5%", "92.0%", "+17.5 points", "Two-proportion · p 0.001", "{before} · {after} attempts", tabular | verification → `oss_result.kpis`. Before, after, difference, test, p-value and sample size are the DDL's [DID · Workflow]; `role` and `result` are **inferred** from the pass rule | `verificationPassed`: PSCell change success 74.5% to 92.0%, p 0.001 [DID · Examples, webhook]; four guard rows **proposed** |
| Result | enum `improved`, `held`, `worse_within_tolerance`, `worse_beyond_tolerance`, `not_enough_data` | — | the pill (section 8; Q3) | in each KPI and cell row (**inferred**) | `verificationFailed` (a guard worse beyond tolerance) |
| Per-cell results | array `{ cell { id, name }, kpi_code, before, after, difference, result }` | the KPI's | as the KPI rows | verification → `oss_result.cells` (**inferred**: the inventory asks per cell [INV · D10]; the DDL names per KPI only) | `verificationPassed` |
| Series | per KPI: points `{ period_start, value, window }`, window `before` or `after`; `before_average` | the KPI's | the chart and its table; hours "17 Nov · 14:00" | verification → `series` (**inferred**) | `verificationPassed` (240 hourly points from faker on a fixed seed, around 74.5% before and 92.0% after) |
| Field results | `{ before_session, after_session, points[] }`; session `{ id, at, by }`; point `{ name, test, before, after, difference, unit }`, test `download`, `upload`, `latency`, `web` | Mbps, ms, s | the field card | verification → `field_result` [DID · Workflow, "the same test points before and after, when taken"]; the session links **inferred** | `verificationWithField` (four points, **proposed** values: K7 §6's Site 0174 table, 1C) |
| Verdict | enum `pass`, `fail`, `not_enough_data` | — | the pill | verification → `verdict` [DID · Workflow] | every verification |
| Confidence | `{ level, value }`; level `high`, `medium`, `low` from the API; value 0 to 1 | % | "High · 94%", the word with its percentage and the meter [02 · I9] | verification → `confidence` (**inferred**, Q5) | `verificationPassed` (0.94, **proposed**) |
| Judged at | RFC 3339 | — | "21 Nov 2026 · 07:05 Asia/Riyadh" | verification → `decided_at` [DID · Workflow] | 2026-11-21T04:05:00Z [DID · Examples] |
| Accepted | `{ by, at }` or null | — | "Accepted by {name} on {day} · {time} {zone}" | verification → `accepted` (**inferred**) | `verificationAccepted` |
| Allowed actions, version | string[] `accept`, `rerun`; integer | — | wakes the buttons; `If-Match` on accept | verification → `allowed_actions` [F3]; `version` [0007 · B8] (**inferred** here) | `verificationPassed` (both); `verificationEarlier` (none) |
| Partial mark | `{ missing_hours }` or null | hours | the partial banner | verification → `partial` [06 §6.4] | `verificationPartial` |
| Workspace time zone | IANA zone | — | named in the meta line and every time | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh", as B5) |
| Capabilities, flags | `Capability[]`; flags | — | gates the actions and links | `GET /v1/me` | `meFixtures.engineer`; `meFixtures.viewer` |

**Writes** (**inferred** paths):
- Accept: `POST /v1/workspaces/{workspaceId}/verifications/{verificationId}/acceptance` with `If-Match` and an `Idempotency-Key`; answers 200 with the verification.
- Run again: `POST /v1/workspaces/{workspaceId}/changes/{changeId}/verifications` with an `Idempotency-Key`; answers 202 with the job link [DID · Conventions]; the new verdict arrives with a finished-verification event.

Scenarios [06 §7, §13]: default `changePassed` with `verificationPassed`; partial `verificationPartial`; slow; error (503); no permission (403); not found (404). Feature scenarios: `changeWaiting`, `changeChecking`, `changeFailed`, `changeNotEnoughData`, `changeRerun`, `verificationWithField`, `verificationAccepted`. Empty does not apply: a change exists or is not found.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Accept the verdict | Primary "Accept verdict" in the Verdict card | `POST …/acceptance` with `If-Match`; the card records who and when, loses its accent border and hides the button; D9's row says "Accepted" | `verifications.run`, and `accept` in `allowed_actions` | none: it records a judgement and sends nothing (Q1) | Toast "Verdict accepted · {summary}"; the line "Accepted by you on {day} · {time} {zone}" | Alert toast "Couldn't accept the verdict" with "Retry"; 412: the conflict banner and a reload |
| Run it again | Secondary "Run again" | `POST …/verifications`; the checking state shows; when the comparison finishes, the new verdict becomes the latest and the earlier one moves to "Verdicts for this change" | `verifications.run`, and `rerun` in `allowed_actions` | none: earlier verdicts are kept | Toast "Running the comparison again. The verdict updates here."; on completion the live region says "New verdict: {verdict}" | Alert toast "Couldn't start the comparison" with "Retry"; 409: alert toast "A comparison is already running for this change." |
| Choose a KPI | The KPI Select | Sets `?kpi=` (the KPI it should improve by default, left out of the address) | anyone who can see it | none | The chart and "By cell" show that KPI | — |
| Switch the view | SegmentedControl "Chart" · "Table" | Sets `?view=table`, or drops it | anyone | none | The table replaces the chart | — |
| Open an earlier verdict | A row in "Verdicts for this change" | Sets `?verification=`; the earlier-verdict banner shows; the buttons hide | anyone | none | The page shows that verdict | The verdict cards' error state |
| Open a cell | A cell name in "By cell" or the change card | Opens D5 at `?tab=changes` [06b · D5] | `cells.read`, with `web_workspace` | none | D5 opens | Plain text with the flag off; disabled with its reason without the capability |
| Open a field session | "Open session" in the field card | Opens K14 [06b · K14] | `field_sessions.read`, with `field` | none | K14 opens | Disabled with its reason |
| Plan a field visit | Tertiary "Plan a field visit" in the field card | Opens K13 for this change (Q10) | `visits.read`, with `field` | none | K13 opens | Disabled with its reason |
| Open the change email | Secondary "Open the change email" | Opens F3 for the email [06b · F3] | `agent_runs.read` | none | F3 opens | Disabled with its reason |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus: from `required_roles`, or the API's reason when `allowed_actions` leaves an action out [06 §8; 0009 · C13].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default, passed | verdict pass (default scenario) | Crumbs "Changes › {summary}". Title "{summary}" and pill "Passed". Meta "{count} cells · done {day} · {time} {zone} · from the change email" (or "· registered by {name}"). Button "Open the change email" |
| Before and after | a verdict exists | Title "Before and after"; select label "KPI"; switch "Chart", "Table". Headline "{after}" · "vs {before} before the change"; line "{difference} after the change · {result}", such as "+17.5 points after the change · Improved". Legend "{kpiName}", "Before the change, average", "The change"; marker label "Change · {day} · {time}". Table view headers "Hour", "{kpiName}", "Window" ("Before", "After") |
| By KPI and By cell | a verdict exists | "By KPI" · Mist "Each KPI across the change's cells". Headers "KPI", "Before", "After", "Change", "Test", "Samples", "Result"; role lines "Should improve", "Guard". "By cell · {kpiName}" with headers "Cell", "Before", "After", "Change", "Result". Results: "Improved" (success, check); "Held" (neutral, dot); "Worse, within tolerance" (warning, triangle); "Worse, beyond tolerance" (critical, octagon); "Not enough data" (outline, dashed circle), its values "—" with "Too few samples" (Q3) |
| Field results | `field` on | Title "Field results at the same points"; line "Before: {day}, {name} · After: {day}, {name}", each with "Open session". Headers "Point", "Test", "Before", "After", "Change"; tests "Download", "Upload", "Latency", "Web page load" [PLAN · Functionality map, Field app]. With none: "No field results for this change." and "Plan a field visit" |
| Verdict card | a verdict exists | Title "Verdict" and pill. "How sure" with "{level} · {value}%". Lines "KPI it should improve" · "{kpiName} · {result}" (or "None set"); "Guard KPIs" · "{held} held · {worse} worse beyond tolerance"; "Field results" · "Joined the verdict" or "None"; "Judged" · "{day} · {time} {zone}". "Not accepted yet", or "Accepted by {name} on {day} · {time} {zone}". Buttons "Accept verdict", "Run again". Hint "Run it again after late files or new field results arrive." |
| How it was compared | always | RuleRows: "Before" · "{range}, the same hours over the 7 days before"; "After" · "{range}, {n} days"; "Rates" · "Ratio of sums, two-proportion test"; "Levels" · "Mann–Whitney test on hourly values"; "Minimum sample" · "Set per KPI; below it, Not enough data"; "Pass" · "Improves or holds, and no guard KPI worse beyond its tolerance"; with `field`, "Field results" · "Join the verdict when they exist" [DID · Before-and-after statistics] |
| The change | always | Lines "What", "Cells" (with "Show all {count}"), "Done", "Window" · "{n} days, to {day} · {time}", "Rollback plan" (or "None registered"), "Change reference" (or "—", "None given"), "Registered" · "From the change email, {day} · {time}" or "By {name}, {day} · {time}" |
| Failed | verdict fail (`changeFailed`) | Pill "Failed". In the Verdict card, a compact critical banner: "**This change failed.** Roll it back with its plan: {rollback}", or "**This change failed.** No rollback plan was registered with it." [DID · Change validation, step 6] |
| Not enough data | verdict not_enough_data (`changeNotEnoughData`) | Pill "Not enough data". In the Verdict card, `NotEnoughData`: outline pill "Not enough data" · "{count} of {total} KPIs had too few samples, so CellScribe does not guess." Hint "Run it again once more data has arrived." No confidence is shown |
| Waiting for the window | `changeWaiting` | Pill "Waiting for the window". Before and after: "The comparison starts when the window closes on {day} · {time} {zone}." Verdict card: "CellScribe judges this change on {day} · {time} {zone}." with no buttons. "By KPI" and "By cell" are hidden. Field card: "No field results yet." and "Plan a field visit" |
| Checking | `changeChecking` | Pill "Checking". Verdict card: "Comparing before and after. The verdict shows here when it is ready." and the job's step in Mist when the API gives one. With an earlier verdict, info banner: "**Running again.** The verdict below is from {day}; the new one replaces it when the comparison ends." |
| Earlier verdict | `?verification=` names an older one | Info banner: "You are viewing an earlier verdict, from {day} · {time}." with tertiary "Show the latest". The buttons are hidden |
| Partial data | `partial` set (partial scenario) | Warning banner, the data-health strip: "**{count} hours have no data in the windows.** The verdict uses the hours that arrived." |
| Loading | first load (slow scenario) | The meta line; in skeleton, the headline (a 40 line), a block the chart's height, two compact tables of four rows, the Verdict card (a pill, two 16 lines, two 40 buttons); `aria-busy="true"` |
| Error | a read fails (error scenario) | The change fails: in the main column, critical icon and "Couldn't load this change" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" when there is one · "Retry". The verdict fails: the result cards and the Verdict card show "Couldn't load the verdict" with the same lines; the change card keeps working |
| Not found | 404, a change of another workspace, or the flag off | Page not found (A9) in place [07 §5] |
| No permission | no `changes.read`, or 403 (no-permission scenario) | Access denied (A8) in place. Without `verifications.run` both buttons are disabled with the reason, such as "Engineers accept and rerun verdicts" from `required_roles` |
| Conflict | 412 on accept | Warning banner: "This verdict changed since you opened it. It now shows the latest." The store reloads |
| Success | accepted, or rerun started | The toasts of section 7 |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Empty, Stale, Validation, Offline and Waiting for approval do not apply: a change exists or is not found, a verdict carries its own windows, there is no form, and a verdict waits for no approval [PLAN · What it handles, "Sent automatically, internal only"].

## 9. Overlays and emails

- No overlay of its own. O14 Session ending at the root; the frame's O1 to O4 (C1) [06 §4].
- O4's help for this page: "CellScribe compares the same hours before and after the change, for each KPI and cell. Accept the verdict when it is right; run it again after late files or new field results."
- No email from this page. A change registered from the change email gets its verdict as the agent's reply in that thread, internal only (M6) [PLAN · What it handles; 06b · M6]. Whether a rerun sends a second reply is for the M6 spec: the agent sends one reply per inbound email [ARCH · Agent design].
- Live updates: the store reloads on mount, keeping old data on screen, and when the events store reports job progress or a finished verification for this change; the event names are fixed with the contract (D9-Q6) [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The two columns side by side (they need 956); the Verdict card heads the side column |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the columns wrap: the Verdict card first, then the main column, then the other side cards, as D14 |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the compact tables scroll inside their cards [05 §6.2]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. "Open the change email" sits under the meta line at full width. The KPI select and the view switch stack. KPI, cell and field rows become cards [board tables]: the name and the result pill, then "Before {before} · After {after} · {difference}", then the test line. The Verdict card's buttons are full width, stacked |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout [06 §4]; reduced motion: fade.
- The chart: one line reveal on first render over `--dur-panel`; choosing another KPI or verdict plays a data transition over `--dur-panel` [05 §8]. Reduced motion: drawn at once.
- A new verdict swaps the pill, the lines and the tables without motion; the table view swaps without motion. "Show all" opens the cell list without motion.
- Toasts slide in and out over `--dur-panel`; reduced motion: fade. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` with the summary; the verdict pill sits beside it with its word. The breadcrumbs are a `nav` labelled "Breadcrumb".
- The Verdict card is a `section` named "Verdict", first in the document so its actions come first at every width; the other side cards sit in an `aside` named "About this change". Each card has an `h2`.
- The chart is `role="img"` with a sentence: "{kpiName} across {count} cells: {before} before the change on {day}, {after} after." The switch gives its table view [06 §10].
- The tables have captions ("Before and after by KPI", "Before and after by cell, {kpiName}", "Field results at the same points"), `th` with `scope="col"`, and tabular figures with units. Each result is a pill with an icon and a word [MP 6.11]; a missing value is a dash with its reason in VisuallyHidden text.
- Confidence reads "How sure: High, 94 percent".
- One polite live region announces "Verdict accepted" and "New verdict: {verdict}"; failures use `role="alert"`.
- Keyboard order: the header's button, the Verdict card's buttons, the main column's select, switch and links, then the side cards' links. A disabled button stays focusable and exposes its reason through the tooltip and `aria-describedby`.
- `--focus-ring` on every control; AA in Midnight and Daylight, the chart's lines at 3:1 [05 §13]; the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `changes` off, or for an unknown change, the page is A9 | "D10 is not found with the flag off or for an unknown change" |
| 2 | "By KPI" shows before, after, change, test with its p-value, samples and result, with units and tabular numerals | "D10 shows before and after per KPI" |
| 3 | "By cell" shows each cell for the KPI in `?kpi=`; changing the KPI updates the chart and the table | "D10 shows before and after per cell" |
| 4 | The verdict shows as a pill, and its confidence as a word with its percentage | "D10 shows the verdict with its confidence" |
| 5 | "How it was compared" shows both windows and the tests | "D10 shows how the change was compared" |
| 6 | Accept posts with `If-Match` and an idempotency key, then shows who accepted; a 412 shows the banner and reloads | "D10 accepts a verdict" and "D10 reloads after a conflict" |
| 7 | Run again posts once, shows Checking, and shows the new verdict when it finishes, with the earlier one listed | Playwright: "D10 runs the comparison again" |
| 8 | Without `verifications.run`, or with the action missing from `allowed_actions`, the buttons are disabled with a reason | "D10 explains disabled verdict actions" |
| 9 | A failed verdict shows the rollback plan, or says none was registered | "D10 suggests the rollback on a failed verdict" |
| 10 | Waiting, checking, not enough data, earlier verdict, partial, error and no-permission states show their copy | "D10 shows its states" |
| 11 | Field results show only with `field`, and each session opens K14 | "D10 shows field results with the field flag" |
| 12 | The chart has a table view; under reduced motion it draws at once | "D10 shows the chart as a table and without motion" |
| 13 | Under 768 the Verdict card comes first and rows become cards | Playwright: "D10 shows the verdict first on a phone" |
| 14 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "D10 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · What accepting does.** The sources give the action only [INV · D10]. Options: (a) it records who and when; nothing else changes; Run again stays possible, and a new verdict needs its own acceptance; (b) accepting closes the change to further runs. Recommendation: (a).
- **Q2 · Run again with a longer window.** Options: (a) the same windows, with the data that has arrived since; (b) the engineer may lengthen the after window after "Not enough data". Recommendation: (a) in V1; (b) is an edit of the change (D9-Q5).
- **Q3 · Result words per KPI (proposed).** "Improved", "Held", "Worse, within tolerance", "Worse, beyond tolerance", "Not enough data", from the pass rule [DID · Before-and-after statistics]. Recommendation: accept.
- **Q4 · A ticket on a fail.** The sources say a failed verdict "opens a ticket" [ARCH · Other flows; PLAN · Validating a change, step 5]; the inventory gives D10 no such action, and ticketing is V1 (`integrations`). Options: (a) the ticketing integration opens it on its own, and D10 shows its reference when the API gives one; (b) an "Open a ticket" button here. Recommendation: (a), set with the J15 spec.
- **Q5 (architect) · The verdict's confidence.** Named by the inventory [INV · D10]; `workflow.verification` has no column for it and no source gives a method. Options: (a) computed by code from the tests that decided the verdict, shown with I9's word; (b) no confidence, the tests and samples only. Recommendation: (a), defined with the analysis design; never a model's own rating [ARCH · Key decisions 10].
- **Q6 (architect) · Shape and endpoints.** Per-cell results inside `oss_result`; `accepted_by`, `accepted_at` and `version` on `workflow.verification`; the series; `GET /changes/{id}`, the acceptance and rerun paths. Fixed with the contract at step 2.5.
- **Q7 (architect) · Hourly values on daily data.** The levels test runs on hourly values [DID · Before-and-after statistics], yet a V1 workspace may send daily data only [02 · DM2]. Options: (a) a daily form of the test, stated by the analysis design; (b) "Not enough data" for levels without hourly data. Recommendation: (b) until the analysis design says otherwise.
- **Q8 (architect) · Guard KPIs.** Where the guard KPIs and their tolerances are kept, with D9-Q2 and backlog B14.

**For a later step:**

- **Q9 · Ticket links.** `workflow.ticket_link` still points at a case only [04b · workflow], which P8 removes; the workflow migration and the J15 spec settle what a ticket for a failed change links to.
- **Q10 · Field links.** K13 takes the change (such as `?change=`) and K14 links back; the K specs fix the parameters.
- **Q11 · A second reply.** Whether a rerun's verdict reaches the change email's thread is for the M6 spec.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q10 · Field links, the 06b part.** 06b's D10 row lists `?verification=`, `?kpi=` and `?view=`. The K-spec part stays under "For a later step".

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).

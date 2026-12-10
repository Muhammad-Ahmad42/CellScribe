# H3 · Operations

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | H3 · Operations [INV · H3] |
| Route | `/w/[workspaceId]/manager/operations`, route group `(app)`, inside the app frame (C1); rail area Manager (current), opened from H1. Query: `?period=` (06b · H3); absent means the default, 14 days (**proposed**, H3-Q1) |
| Release | V1, flag `manager_pages` [06b · Flags]. With the flag off: A9 [06 §8] |
| Label | inferred [INV · H3]. Not designed. The read, the period values and the meaning of "on time" are **inferred**, **proposed** or **decision**; section 6 and the questions mark each |
| Can see it | `manager_views.read`: Manager and Viewer [07b · 4]. The links to F2, F6 and G1 need `threads.read`, `replies.read` and `reports.read`, and hide without them |
| Can act on it | Change the period: `manager_views.read`. Nothing else writes. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Dashboard · D1 Home" [patterns · D1], as H1 does: the plain page header, a summary row of KPI cards, and a bottom row of a table card beside a side card [board d1-home]. The data-health chart follows D4's "What happened" trend chart with its period switch [patterns · D4; board d4-issue-analysis]. Screenshots: `reference/screenshots/d1-home--midnight.png`, `d4-issue-analysis--midnight.png` and the Daylight pair.

## 3. Purpose, entry points and exits

Show a manager how the email agent, the reports and the data pipeline performed over a period [INV · H3].

- **Entry.** H1's header "Operations"; a shared address with `?period=`. The rail's Manager item opens H1 and stays current here [06b · Rail areas].
- **Exits.** H1 (the crumb "Manager"); F2 (a type, "Open emails"); F6 (sent replies); G1 (reports); E4 for a day's data health (a point on the chart, **proposed**).

## 4. Layout

Inside C1: main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Widths follow D1's rules (nothing here is measured).

| Region | Rule [patterns · D1, D4; 05b §7.3] | Kit and utilities |
| --- | --- | --- |
| Page header, plain | Crumb "Manager"; title and Mist line (gap 2) at the start; at the end a SegmentedControl "Last 7 days", "Last 14 days", "Last 30 days" (30 high buttons in a 36 track) | `PageHeader`, `Breadcrumbs`, `SegmentedControl` |
| Banner slot | The partial and stale banners, full width | `Banner`, `StaleBanner` |
| Summary row | Grid `minmax(min(220px, 100%), 1fr)`, gap 16; four cards as D1's KPI cards: "Emails handled", "Sent on their own", "Reports on time", "Data health" | `grid-fit` with `--container-kpi-grid`; `py-4 px-card-compact-inline gap-1` |
| Middle row | Flex row that wraps, gap 16, stretched | `flex flex-wrap items-stretch gap-4` |
| Emails by type | Card with no padding, `flex: 2 1 560px`, clipped; head "Emails by type" and a tertiary sm "Open emails"; a Table at least 620 wide: Type, Emails, Sent on their own, Approved before sending, seven rows of 48 | `grow-2 basis-split-main min-w-0 p-0 overflow-hidden`; `min-w-card-table` |
| Side column | `aside`, `flex: 1 1 300px`, a stack, gap 16: "Replies", then "Reports" | `grow basis-split-side min-w-0 flex flex-col gap-4` |
| Replies, Reports | Card 18 × 20, gap 10: the title; RuleRows; tertiary sm link at the foot | `py-card-block px-card-inline gap-card-tight`; `RuleRow` |
| Data health | Full-width Card: head ("Data health", a Mist hint, at the end a SegmentedControl "Chart", "Table"), then a TrendChart of one point a day over the period, or the Table | `Card`, `TrendChart`, `Table` |

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Breadcrumbs, Card, RuleRow (P14), Table, SegmentedControl, TrendChart, Sparkline, Pill (success, warning, critical, outline; small), Button (tertiary sm), Banner (warning), StaleBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. No new component.
- Icons, proposed [05 §9]: `circle-check`, `clock`, `circle-x`, `mail`, `file-text`, `chevron-right`, `inbox`.
- Code home, feature `manager` [06 §2.2]: `components/operations-summary.tsx`, `emails-by-type-card.tsx`, `replies-card.tsx`, `reports-card.tsx`, `data-health-card.tsx`, `period-switch.tsx`; `services/operations-service.ts` (`.mock.ts`, `.http.ts`); `store/operations-store.ts` in the workspace registry [06 §6.3]; the period is read from the URL with nuqs [06 §10]. The email type words come from F1's `lib/email-types.ts`; where H3 and the `email-agent` feature share them is P39's rule: they move to `lib/` (H3-Q4). Copy namespace `manager`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Period | enum `7d`, `14d`, `30d` | days | the SegmentedControl; default `14d`; the default is left out of the address [06 §10] | `?period=`, sent on to the read | URL; **proposed** values (H3-Q1) |
| Operations | `Operations` | — | the page | `GET /v1/workspaces/{ws}/manager/operations?period=` (**inferred**: no source has it) | `features/manager/mocks/operations.fixtures.ts` · `operationsFixtures.last14Days` (4 Nov to 17 Nov 2026), `.last7Days`, `.last30Days` |
| Days | first and last `YYYY-MM-DD`, cut in the workspace zone | — | hint "4 Nov to 17 Nov"; the line "Wednesday 18 Nov 2026 · North region" | `from`, `to` | 2026-11-04, 2026-11-17 |
| Emails by type | seven of `{ email_type, count, sent_on_its_own, approved_then_sent }`; `email_type` as F2 §6 | emails | the table in F2's order; 0 is a real count and shows "0" | `emails.by_type[]` (**inferred**; counts as F1's `by_type`) | **proposed**: Scheduled KPI report 14; Analysis request 46; Customer complaint 9; Alarm or outage notice 12; Change completed 11; Management or regulator request 4; Unknown 3; total 99 |
| Replies | `sent_on_its_own`, `approved_then_sent`, `waiting`: integers | replies | "60 of 73"; RuleRows "Sent on their own" 60, "Approved, then sent" 13 | `replies` (**inferred**; the same counts F6 lists) | 60, 13, 0 |
| Reports | `on_time`, `late`, `not_delivered`, `total`: integers | reports | "13 of 14"; RuleRows "Delivered on time" 13, "Delivered late" 1, "Not delivered" 0 | `reports` (**inferred**; on time means H3-Q2) | 13, 1, 0, 14 |
| Late reports | `{ report_id, title, due_at, sent_at }[]` | — | a Tooltip on the "Delivered late" row: "Daily KPI report · 15 Nov, due 07:00, sent 07:25" | `reports.late[]` (inferred) | 2026-11-15, due 04:00 UTC, sent 04:25 UTC |
| Data health | `{ day, score }[]`, score 0 to 100 or null | points | "92"; the chart's y axis 0 to 100; a null day is a gap with the reason "No data arrived" | `data_health[]` (inferred; the score is D1's `health_score`) | 14 values ending 92 on 17 Nov (**proposed** earlier values); one `null` in `.withGap` |
| Partial, stale | marks as D1 | files | the banners | `partial`, `stale` [06 §6.4] | `.partial`, `.stale` |
| Time zone | IANA zone | — | the line's Tooltip, P59 | `/v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` |
| Capabilities, flags | — | — | links shown or hidden | `/v1/me` | `meFixtures.twoWorkspaces`, `.viewer`, `.engineerNoApprovals` |
| Error | `AppError` | seconds | section 8 | problem+json | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

- A day's data health score is the integer 0 to 100 of D1; the cards show counts with "of", not percentages, so no ratio is worked out in the web (the API owns every figure [03 §9]).
- Times use the workspace zone; the fixture clock is `clockFixtures.referenceMorning`. Tabular numerals; a missing value is a dash with its reason.
- **Live updates** [06 §6.5]: the store refetches on `reset` and when the page regains focus; no per-event refresh (inferred: 07 §8 names no event for these totals).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Change the period | A SegmentedControl button; arrow keys move between buttons | Sets `?period=` (default left out), replaces the history entry, refetches; the old data stays on screen with `aria-busy` until the new arrives | `manager_views.read` | none | The figures change; a polite status says "Showing 4 Nov to 17 Nov" | The cards keep the old period's figures under an alert toast "Couldn't load {period}. Showing the last period." and the control returns to it |
| Switch chart and table | The data-health SegmentedControl | Shows the Table view or the chart; sets `?view=table` (inferred) | `manager_views.read` | none | The card changes | — |
| Open emails; open a type | "Open emails"; a type word | F2, with `?type=` for a type (F2 has no range filter, H3-Q3) | `threads.read` | none | F2 opens | Plain text when not allowed |
| Open sent replies | "Open sent replies" in Replies | F6 | `replies.read` | none | F6 opens | Hidden when not allowed |
| Open reports | "Open reports" in Reports | G1 | `reports.read` | none | G1 opens | Hidden when not allowed |
| Open data health | A point on the chart, or its row in the Table | E4 for that day's load | `loads.read` | none | E4 opens | Plain text when not allowed |
| Open the manager overview | The crumb | H1 | `manager_views.read` | none | H1 opens | — |
| Retry | A part's error state | Reloads that part only | as the part | none | the part fills | the error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the read answers | Crumb "Manager". Title "Operations". Line "Wednesday 18 Nov 2026 · North region". Control "Last 7 days", "Last 14 days" (pressed), "Last 30 days". Cards: "Emails handled" "99" "4 Nov to 17 Nov"; "Sent on their own" "60 of 73" "replies"; "Reports on time" "13 of 14" "1 late"; "Data health" "92" "17 Nov", with the sparkline. Card "Emails by type", "Open emails"; columns "Type", "Emails", "Sent on their own", "Approved before sending"; the seven type words as F2's. Card "Replies": "Sent on their own" 60, "Approved, then sent" 13, "Open sent replies". Card "Reports": "Delivered on time" 13, "Delivered late" 1, "Not delivered" 0, "Open reports". Card "Data health", hint "Score from 0 to 100, one point a day", "Chart", "Table" | default |
| Loading | first load, or a new period | Title and crumb show at once; each card is a skeleton in its own shape (12, 32 and 12-high blocks; seven 48-high rows; a chart block); a new period dims the old figures and sets `aria-busy="true"` | slow |
| Error, one card | that part's read fails | ErrorState in the card: "Couldn't load operations", the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost."; "Reference {traceId}"; "Retry". The read is one call, so all cards fail together; the control still works | error |
| Rate limited | 429 | As error, with "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| Empty | nothing arrived in the period | EmptyState, `inbox` icon: "Nothing in this period" · "No emails, reports or data arrived between {from} and {to}." · no button: the period control above is the way out | `operationsFixtures.empty` |
| Empty, no emails | `emails.total` 0 with other data | The email card and Replies show "0" with the line "No emails in this period"; the seven rows show "0" as plain text | `.noEmails` |
| Not enough data | fewer days than the period | The hint reads "{n} of {days} days"; the chart draws the days there are; an outline Pill with the dashed circle "Not enough data" in the card head | `.partialPeriod` |
| Partial data | the `partial` mark | Warning Banner "**Partial data.** 3 of 4 files loaded for 17 Nov; the data health may change." with tertiary "Open data health" | partial |
| Stale | the `stale` mark | StaleBanner "**Stale data.** The last file arrived 17 Nov 2026 · 06:12." with tertiary "Check data sources" | stale |
| Data gap | a day has `score` null | The chart breaks at that day; the Table shows "—" with the reason "No data arrived" in a Tooltip | `.withGap` |
| Late report | `late` above 0 | The row shows a warning icon and "Delivered late"; its Tooltip names the report, due time and sent time | default |
| No permission | `manager_views.read` missing, or 403 | A8 in place [06 §3.3]; a link without its capability is hidden | no permission |
| Not applicable | Validation, Waiting for approval, Offline, Success | No form and no write; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- H3 opens no overlay. The frame's O1 to O4 and O14 apply [C1].
- No email is sent from H3, and none links here [06b · Emails].
- O4's help (**proposed**): "Operations shows emails handled, replies sent on their own, reports delivered on time and the data-health trend for a period."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The SegmentedControl at the end of the header; four summary cards in a row; Emails by type beside the side column; the chart full width |
| Laptop, 1024 to 1279 | Icon rail, padding 24; summary cards two to four a row; the same bottom layout, narrower |
| Tablet, 768 to 1023 | Menu sheet; summary two to a row; Emails by type and the side column stacked at full width; the table scrolls sideways in its frame [05 §6.2] |
| Phone, under 768 | Bottom bar (Manager in More), padding 16. The control drops under the line, full width, its three buttons equal. One column. Emails by type becomes a list of cards as the Tables board draws them: the type (600), then "{n} emails · {a} on their own · {b} approved". The chart keeps its height and narrows; its point labels drop to the first and last day |

Controls grow their hit area to 44 on coarse pointers [02 · DS5]. Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

05 §8 presets only (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise | Fade |
| Chart line | first render | One line reveal over `--dur-panel` | Drawn at once |
| Chart and figures | a period change | The line and figures move to the new values over `--dur-panel`; the old figures dim over `--dur-fast` | At once |
| Chart and table | switching the view | Fade over `--dur-fast` | At once |
| Skeletons, buttons, toasts | as H1 | as H1 | as H1 |

## 12. Accessibility

- `h1` is the title; the document title "Operations · CellScribe". Each card is a `section` labelled by its `h2`. The line's Tooltip names the zone and its accessible name ends "…, times in Asia/Riyadh" (P59).
- The period control is a group named "Period" whose buttons use `aria-pressed`; changing it moves no focus and a polite status says "Showing 4 Nov to 17 Nov".
- The chart is `role="img"`, named "Data health, 0 to 100, 4 to 17 Nov, latest 92" (**proposed**), with its table view reachable by the "Table" button for everyone [DID · Accessibility]. Sparklines are `aria-hidden`.
- Figures such as "60 of 73" are one text node with a hidden "replies went out on their own" so a reader hears the meaning. Status is an icon and a word ("Delivered late", "Not enough data").
- Keyboard order: the crumb, the period control, the summary cards (no stops), the table's links, the side cards' links, the chart switch, then the chart's points as a list. The Emails by type frame is focusable and named "Emails by type table" when it scrolls.
- `--focus-ring` on every control; AA in both themes; the chart's line, band and gap meet 3:1 in both; cards solid under reduced transparency or solid surfaces.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Without `?period=` the page shows 14 days with that button pressed; the address stays clean | "H3 defaults to 14 days" |
| 2 | Choosing a period sets `?period=`, refetches, and keeps the old figures dimmed until the answer | "H3 changes the period" |
| 3 | A bad `?period=` falls back to 14 days | "H3 ignores an unknown period" |
| 4 | The cards show 99, "60 of 73", "13 of 14" and 92 for the fixture | "H3 shows the period's figures" |
| 5 | The seven type rows follow F2's order; 0 shows "0" | "H3 lists emails by type" |
| 6 | The Table view lists the same scores as the chart; a null day is a dash with its reason | "H3 offers a table view of data health" |
| 7 | "Delivered late" names the report, due time and sent time in its Tooltip | "H3 explains a late report" |
| 8 | Links to F2, F6, G1 and E4 hide or turn to plain text without their capability | "H3 hides links without permission" |
| 9 | Partial, stale, empty, not enough data and gap show the copy of section 8 | "H3 shows its data states" |
| 10 | With `manager_pages` off the route answers A9 | "H3 is absent when manager pages are off" |
| 11 | A failed period change keeps the last period's figures and shows the toast | "H3 keeps the last period after a failed change" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10 | Playwright: "H3 at the test widths" |
| 13 | No serious or critical axe violation in both themes | Playwright: "H3 passes accessibility checks in both themes" |

**Before the V1 build:**

None of these blocks the MVP.

- **H3-Q1 (user) · The periods.** The inventory says "change the period" and 06b gives `?period=`; no source lists the values. Options: (a) 7, 14 and 30 days, default 14 (as written, matching H1's 14-day trends). (b) Today, week, month. (c) Any date range. Recommendation: (a).
- **H3-Q2 (user) · "On time".** No source defines it. Options: (a) delivered at or before the schedule's due time plus a grace set in J12. (b) Delivered on the due day. Recommendation: (a), with the grace as a J12 setting; the fixture uses a grace under 25 minutes, so 07:25 counts late.
- **H3-Q3 (architect) · Range filters on the linked lists.** F2 and F6 take one `?day=`, not a range, so "Open emails" cannot carry the period. Options: add `?from=` and `?to=` to F2 and F6; or link unfiltered (as written). Recommendation: link unfiltered until F2 gains a range.
- **H3-Q4 (architect) · Where the email type list lives.** F1's `lib/email-types.ts` is shared by F2 and F3; H3 would be a third reader (P39). Recommendation: it moves to `lib/`, with 06 Q20.

**Settled by ADR 0010 (20 Nov 2026):**
- **H3-Q5 · ADR 0010 (rule 3):** one composed `manager/operations` read with a status per part, as written.

**For a later step:**
- The inferred endpoint and fields are fixed with the contract at step 2.5. The fixture values other than 92 are proposed; the export has no operations figures.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).

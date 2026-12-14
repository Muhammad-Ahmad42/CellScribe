# G1 · Reports

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | G1 · Reports [INV · G1] |
| Route | `/w/[workspaceId]/reports`, route group `(app)`, inside the app frame (C1); rail area Reports, bottom-bar item 3 [06b · G1, Rail areas]. Query: `?kind=` (`daily`, `weekly`, `monthly`, `on-demand`; several, comma-separated), `?state=` (`ready`, `generating`, `failed`), `?day=` (`YYYY-MM-DD`); absent means all [06b · G1: "filters in the URL"] |
| Release | MVP (no flag) [INV · G1]. V1 part: "Open compliance packs", which opens G3 under `compliance_packs` [06b · G3, Flags] |
| Label | confirmed [INV · G1]. The list's path is the source's [04 §4]; its filters, its order and most row fields are **inferred** (section 6) |
| Can see it | `reports.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. A field engineer or a care agent gets A8 |
| Can act on it | Open a report and use the filters: `reports.read`. Create a report (O10): `reports.create`, held by EN and MG [07b · 4], and by the workspace admin (approved, P103). Open schedules (J12): `schedules.read`. V1: Open compliance packs, `compliance_packs.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. G1 takes the list form that E1 already takes from "List and queue · E7 Approvals" [patterns · E7; E1 §2]: E7's other tabs give the table in a frame, and E6's issues table gives the toolbar and the footer [patterns · E6].

- Boards: `reference/extracted/boards/e7-approvals--decided-today.html` (plain header, a table in a frame); `e6-analysis-results.html` (toolbar with a title, a hint and a SegmentedControl; footer "Showing 8 of 31"; the report card's pills); `inputs.html` · Filters (chips, the Day control); `tables.html` · On a phone and Cell rules; `dialogs-and-feedback.html` (the stale banner).
- Screenshots: `reference/screenshots/e7-approvals--midnight--decided-today.png` and `e7-approvals--daylight--decided-today.png`; `e6-analysis-results--midnight.png`; `inputs--midnight.png`; `tables--midnight.png`.
- A report is named as D1 and E6 name it: "Daily KPI report · 17 Nov" [D1 §8; E6 §4.1].

## 3. Purpose, entry points and exits

List every report CellScribe built, whether daily, weekly, monthly or on demand, with its period, groups, data-health score and state, so a person can open one or create one [INV · G1; 02 · N16].

- **Entry points.** The rail's Reports and bottom-bar item 3 [06b · G1, Rail areas]; the "Reports" crumb on G2; the address typed.
- **Exits.** A report's title opens G2 in every state; G2 shows a report still being built and one that failed [06b · G2]. "Create a report" opens O10 [06b · O10]. "Open schedules" opens J12, where schedules live [INV · G; 06b · J12]. V1: G3 [06b · G3].

## 4. Layout

Inside C1. Main as the shell gives it: at most 1180 wide, padding 24 × 28 × 40, regions 20 apart. The page header is the plain form, as on E1 and E7: G1 is the first page of its area, so it has no breadcrumbs [patterns · shell, Page header].

1. **Page header**: the title and a Mist line; at the end, secondary "Open schedules" and primary "Create a report"; V1 adds secondary "Open compliance packs" before them. The row is 50 high.
2. **Stale banner**, when the API marks the list stale (section 8).
3. **Reports**, a table frame (`cs-tablewrap`) across the main width, as on E1:
   - Toolbar, as E6's: padding 14 16 12 20, wraps, gap 12. At the start, the card title "All reports" over a Mist 12/16 hint naming the time zone. At the end, the filters in a row that wraps, gap 12: the state SegmentedControl, the kind chips, the Day control [board inputs · Filters]; tertiary "Clear the filters" while a filter is set.
   - Table: 48 rows, a sticky header; at least the width of E6's issues table (`min-w-issues-table`), scrolling sideways in its frame below it [patterns · E6].
   - Footer, as E6's: padding 8 12 8 20, a top hairline; the Mist count at the start, small tertiary "Show more reports" with `chevron-down` at the end.

| Column | Content | Alignment |
| --- | --- | --- |
| Report | The title as a link (500, `primary-text`), padded 20 at the start as on E6; under it in Mist 12/16 the kind and the recipients: "Daily · to the Optimisation team", "On demand · no recipients" | start |
| Period | "17 Nov"; "9 to 15 Nov"; "Oct 2026" | start, tabular |
| Groups or cells | "All cells"; "North cluster, Central"; "North cluster and 2 more", the rest in a Tooltip; "12 cells" | start |
| Data health | "92 of 100", or "—" with its reason; with the partial mark, a 12/16 `warning` line under it with `triangle-alert`: "3 of 4 files" | end, tabular |
| State | The state pill (section 8); with data changed after sending, a 12/16 `warning` line under it with `triangle-alert`: "Data changed after sending" | start |

Rows are not click targets as a whole; the title is the link, as on E1 and E6 (inferred).

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader (plain), Button (primary; secondary; tertiary sm), SegmentedControl, Chip (filter, `aria-pressed`), the Day control (IconButton sm outline and Button secondary sm, as the Inputs board draws it), Table (frame, sticky header, `num` cells), Pill (neutral, success, critical), Link, Tooltip, StaleBanner, Toast, Skeleton, LoadingState, EmptyState, ErrorState, Card (phone rows), VisuallyHidden, ResourceView, ActionButton and Gate [06 §6.4, §8]. No new component.
- The Day control is now used by two features, E1's `analyses` and G1's `reports`, so it moves from `analyses` to `components/ui/day-filter.tsx` [MP 6.4; P39; E1 §5] (inferred).
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `clock`, `circle-check`, `circle-x`, `triangle-alert`, `chevron-down`, and the Day control's own.
- Code home: feature `reports` [06 §2.2]. `components/reports-table.tsx`, `report-row.tsx`, `report-card.tsx` (phones), `reports-filters.tsx`, `reports-header-actions.tsx`, `report-state-pill.tsx` (shared with G2 and D1's latest-report card, all in `reports`). `services/reports-service.ts`, the one D1 and E6 use, gains `list`, with `.mock.ts` and `.http.ts`. `store/reports-store.ts` in the workspace's registry [06 §6.3]; `hooks/use-reports.ts`; `lib/report-labels.ts` (period, scope and kind text, presentation only, shared with G2); `lib/reports-query.ts` (nuqs parsers). Copy in `reports` [06 §12].

## 6. Data

Days are `YYYY-MM-DD` in the workspace zone and instants UTC, shown in the zone [06 §12]. Figures use tabular numerals; a missing value is "—" with its reason, never 0 [components · Table].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Reports | page of `Report` | — | one row each, newest first by `created_at` | `GET /v1/workspaces/{ws}/reports?kind=&state=&day=&limit=50&cursor=`: the path [04 §4]; the filters, the order and `created_at` **inferred**; cursor paging [DID · Conventions] | `features/reports/mocks/reports.fixtures.ts` · `reportsFixtures.list` |
| ID, title | uuid; display text | — | the link; "Daily KPI report · 17 Nov", "Weekly KPI report · week 46" | `data[].id`, `data[].title`, as D1 and E6 read them | `reportsFixtures.list` |
| Kind | enum `daily`, `weekly`, `monthly`, `on_demand`; `compliance_pack` and `verification` from V1 | — | "Daily", "Weekly", "Monthly", "On demand" | `data[].kind` [07b · 2; 02 · N16] | as above |
| Period | `{ from, to }`, days | — | one day "17 Nov"; a calendar month "Oct 2026"; otherwise "9 to 15 Nov", or "28 Dec 2025 to 3 Jan 2026" across years; the year shows when it is not this year (proposed) | `data[].period` [07b · 2] (shape **inferred**) | as above |
| Scope | `{ all }`, or `groups[] { id, name }`, or `cell_count` | cells | "All cells"; names joined with ", ", from three on "{first} and {n} more"; "12 cells" | `data[].scope` (**inferred**, as `delivery.schedule.scope` [07b · 1]; O10 sets it [INV · O10]) | as above |
| Recipients | `recipient_list { name }` or null | — | "to the Optimisation team"; null: "no recipients" | `data[].recipient_list`, as D1 and E6 read it | as above |
| Data health | integer 0 to 100, or null with `health_reason` | points of 100 | "92 of 100"; "—" with "Not scored yet" or "Not scored: the report couldn't be built" | `data[].health_score` [PLAN · Functionality map: "a data-health score on every report"]; the reason **inferred** | as above |
| Partial mark | `{ files_loaded, files_expected }` for a day, `{ days_partial, days }` for a longer period, or null | files; days | "3 of 4 files"; "2 of 7 days partial" (proposed) | `data[].partial` [06 §6.4; ARCH · When things go wrong: it "goes out marked partial"] (shape **inferred**) | `reportsFixtures.listPartial` |
| State | `status`: `generating`, `built`, `waiting_for_approval`, `sent` or `failed`; `sent_at`; `failure { stage, at, reason }`, `stage` `build` or `delivery`; `approver_label`; `approval { status, decision, requested_at }`; `data_changed_after_sending` | — | the pill and its lines (section 8) | `data[]`: the fields D1 and E6 read; `generating`, `failure` and `approval` **inferred** (G1-Q1) [03 §5] | as above |
| Stale mark | `{ last_arrival_at, usual_at }` or null | — | the stale banner | the response's `stale` [06 §6.4; 02 · N17] | `reportsFixtures.listStale` |
| Next cursor | string or null | — | shows "Show more reports" | `next_cursor` [DID · Conventions] | `reportsFixtures.list` |
| Time zone | IANA zone | — | the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager) |
| Capabilities, flags | — | — | parts shown, hidden or disabled | `/v1/me` | `meFixtures.twoWorkspaces`, `.engineerNoApprovals`, `.viewer`, `.mvpRelease` |
| Error | `AppError` | seconds for `retryAfter` | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

`reportsFixtures.list` holds 76 reports for North region from 17 Sep to 18 Nov 2026, generated on the fixed seed [06 §7], so a second page exists: a daily report for each day from 17 Sep to 17 Nov, weekly reports for weeks 38 to 46, monthly reports for September and October, and three on demand (proposed). Fixed rows, against the fixture clock `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh):

- "Daily KPI report · 17 Nov": all cells, 92 of 100, sent 07:00 to the Optimisation team, the values of `reportsFixtures.latestDaily` [D1 §6; E6 §6].
- "On-demand report · 10 to 16 Nov": North cluster and Central, to RAN optimisation, generating since 08:31.
- "On-demand report · 17 Nov": 12 cells, no recipients, 88 of 100, built 08:05.
- "Weekly KPI report · week 46": 9 to 15 Nov, all cells, 90 of 100, sent 16 Nov · 07:00.
- "Monthly KPI report · October 2026": 1 to 31 Oct, all cells, 91 of 100, sent 1 Nov · 07:00.
- "Daily KPI report · 14 Nov": not sent; delivery failed 15 Nov · 07:05 with "The email service didn't accept it." (1C, emails: outbound mail goes through the sender interface [07 §12], so a disconnected mailbox is not the cause). A report that couldn't be built at its time sends nothing, and G2 and O3 say why (P111).
- "Daily KPI report · 12 Nov": sent 13 Nov · 07:00; data changed after sending.
- "Daily KPI report · 9 Nov": the build failed with "No analysis for 9 Nov: a file couldn't be read.", as E1's failed run of that day [E1 §6].

`reportsFixtures.listPartial` adds "Daily KPI report · 15 Nov" with 3 of 4 files; `.listEmpty` holds none; `.listStale` is the list with the stale mark (last file 17 Nov · 06:12, usual time 06:00, as E1's).

**Filters** (URL, nuqs, defaults left out of the address; the navigation entry's `query` lists them) [06 §3.2, §10; 06b · G1]:

| Parameter | Values | Default | Control |
| --- | --- | --- | --- |
| `state` | `ready`, `generating`, `failed` [INV · G1] | none: all | SegmentedControl. Ready covers built, waiting for approval and sent; Failed covers a failed build and a failed delivery; the API maps them (inferred) |
| `kind` | `daily`, `weekly`, `monthly`, `on-demand`; several, comma-separated; `on-demand` maps to `on_demand` | none | Chips |
| `day` | `YYYY-MM-DD` | none: "Any day" | The Day control; it keeps the reports whose period holds that day (inferred) |

- Paging: 50 a page, the source's example size; "Show more reports" appends the next page through `loadMore` [DID · Conventions; 06 §6.4].
- G1 lists the four kinds of N16 only. Compliance packs open in G3 and verification reports on D10, both V1 (inferred) [06b · G3, D10].
- Live updates: the store follows `report.ready` and `report.sent` [07 §8]; `job.progress` with resource `report`, the report's ID and version null (batch 5.6), for a build or a send that fails (**inferred**: 07 §8 names no failure event); and `reset`. It refetches the pages loaded so far, keeping the rows on screen, and folds a burst into one refetch [06 §6.5]. A report created elsewhere appears at the top.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a report | The title; on phones the card's title | Opens G2 for the report [06b · G2] | `reports.read` | none | G2 opens | A9 when it no longer exists (404) [06 §6.2] |
| Create a report | Primary "Create a report"; the empty state's button | Opens O10 (section 9) | `reports.create` | O10 is the form | O10's; then the new row (section 9) | Disabled, with its reason from `required_roles`, in the settled form "Needs the {roles} role." [06 §8; 0009 · C13; 02b §5] |
| Open schedules | Secondary "Open schedules" | Opens J12 [INV · G; 06b · J12] | `schedules.read` | none | J12 opens | Hidden when not allowed, as D1 hides its page links |
| Open compliance packs (V1) | Secondary "Open compliance packs" | Opens G3 [06b · G3] | `compliance_packs.read`; flag `compliance_packs` | none | G3 opens | Hidden without the flag or the capability |
| Filter by state | A segment | Sets `?state=` and loads the first page | `reports.read` | none | The table shows the matches; the footer's count follows; announced | The frame's error state |
| Filter by kind | A chip | Toggles its value in `?kind=` | `reports.read` | none | as above | as above |
| Filter by day | The Day control: the day button opens the browser's own date input (E1-Q1); Previous and Next step one day; Next is disabled on today, as drawn | Sets `?day=` | `reports.read` | none | as above | as above |
| Clear the filters | Tertiary "Clear the filters"; the filtered empty state's button | Removes `state`, `kind` and `day` | `reports.read` | none | All reports show | — |
| Show more reports | Small tertiary in the footer | Loads the next page | `reports.read` | none | Rows join at the foot; focus stays on the button; announced | Alert toast "Couldn't load more reports" with "Retry"; the rows shown stay |
| Retry | "Retry" in the error state | Loads the first page again | `reports.read` | none | The table shows | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the list loads | Title "Reports". Line "Every report, whether daily, weekly, monthly or on demand". Buttons "Open schedules", "Create a report". Toolbar "All reports", hint "Times in {zone} · UTC{offset}". Segments "All" · "Ready" · "Generating" · "Failed". Chips "Daily" · "Weekly" · "Monthly" · "On demand". Day "Any day", or the day as "17 Nov 2026". Headers "Report" · "Period" · "Groups or cells" · "Data health" · "State". Footer "{count, plural, one {Showing # report} other {Showing # reports}}" · "Show more reports" | default |
| State pills | per row, from `status` and `approval` | Generating: neutral pill, `clock`, "Generating". Built with recipients: neutral pill, `clock`, "Not sent yet" (as E6). Built with no recipients: success pill, `circle-check`, "Ready" [INV · G1]. Waiting for approval: neutral pill, `clock`, "Waiting for review" (as E6), Tooltip "Waiting for {approver_label} since {time}", such as "Waiting for the assigned reviewer since 06:52" (as D1). Sent: success pill, `circle-check`, "Sent 07:00", or "Sent 16 Nov · 07:00" before today. Delivery failed: critical pill, `circle-x`, "Not sent" (as E6), Tooltip "Delivery failed at {time}". Build failed: critical pill, `circle-x`, "Build failed", Tooltip `failure.reason`. Approval rejected: neutral pill, `circle-x`, "Rejected"; expired: neutral pill, `clock`, "Expired" (proposed, as E7's decided pills) | default |
| Dashes | a figure is missing | "—", with its reason in a Tooltip and in the cell's accessible name: "Not scored yet", "Not scored: the report couldn't be built" [05 §4.3; board tables] | default |
| Loading | first load | The toolbar's controls render; the table shows eight skeleton rows in the columns' shape; `aria-busy="true"` on the frame | slow |
| Empty | no report exists | In the frame, the Cards board's form: "No reports yet" · "Reports appear here once the first daily report is built, or when someone creates one." · small secondary "Create a report", disabled with its reason without `reports.create` [02 · P12] | empty |
| Empty, filtered | the filters match nothing | "No reports match these filters" · "Try another state, kind or day." · small secondary "Clear the filters" | empty, with a filter set |
| Error | the list fails | In the frame: critical icon, "Couldn't load the reports" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The header and its buttons keep working | error |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits until then | error, with `problemFixtures.rateLimited` |
| Partial data | a report built with fewer files than expected | Its Data health cell adds `triangle-alert` "3 of 4 files", Tooltip "1 expected file was missing; the report went out marked partial" [ARCH · When things go wrong] | partial |
| Stale | the API marks the list stale, 26 hours by default | StaleBanner above the table: "**Stale data.** Last file {date} · {time}, usual time {time}; the report will be late." [board dialogs-and-feedback; 02 · N17] | `reportsFixtures.listStale`, through the `stale` scenario |
| Waiting for approval | a report is held [02 · N1] | The pill and its Tooltip name who must approve and since when (State pills) | set in the test, with `reportsFixtures.heldForApproval` |
| Data changed | `data_changed_after_sending` | The `warning` line "Data changed after sending" under the pill [03 §5] | default (12 Nov) |
| No permission | no `reports.read`, or 403 | A8 in place [06 §3.3]. Without `reports.create`, "Create a report" is disabled with its reason | no permission |
| Success | O10 created a report; a live event | The new row shows "Generating" at the top and takes focus; O10's toast is its spec's. A row in view that changes is announced once: "{title} ready", "{title} sent", "{title} couldn't be built" | default, then O10 |
| Not applicable | Not enough data, Validation, Offline | G1 holds no note and no form; O10 holds the form; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

| Overlay | Trigger | Opens | Passed | On close |
| --- | --- | --- | --- | --- |
| O10 New report | "Create a report", in the header or the empty state | A drawer over G1 that reuses J12's schedule fields (approved, P103), as O10's spec sets; it keeps its draft [06b · O10] | nothing: O10 reads its groups, KPIs and recipient lists itself (its spec) | Created: the list reloads its first page, the new report shows at the top as "Generating", and focus moves to its title. Cancelled: focus returns to the trigger and the page does not change |

- The frame's O1 to O4 and O14 (C1); O11 stays open over G1 while an upload runs [INV · O11].
- O4's help for G1 (proposed): "Every report CellScribe built, with its period, groups, data-health score and state. Open one to see it as it was sent, or create one. Schedules live in Settings."
- Emails: G1 sends none, and no email links here; M4 links to G2 [06b · Emails].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4. The table fits the 1124 inner width at 1440; below 1298 it scrolls sideways in its frame, by 16 at 1280, as E6's [05 §6.2]. Padding 28 [02 · DS4] |
| Laptop, 1024 to 1279 | The icon rail; padding 24. The filters wrap under the toolbar's title when they do not fit; the table keeps its minimum width and scrolls sideways in its frame below 1114, its header sticky |
| Tablet, 768 to 1023 | The menu sheet; padding 24. As laptop, with the filters on two lines; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The header's buttons sit under the line at full width, stacked, primary last. The toolbar stacks: the title and hint; the SegmentedControl, scrolling sideways in its track if needed; the chips, wrapping; the Day control. Rows become cards as the Tables board draws them (padding 12 × 14, gap 6, 8 apart), each title a link: the title (600) with the state pill at the end; "Daily · 17 Nov · All cells"; "Data health 92 of 100 · to the Optimisation team" in Mist; the partial and changed lines when set. "Show more reports" at full width |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page | Arrival | The template's fade with the 8 px rise at `--dur-panel` [C1] | The fade alone |
| Segments, chips, buttons | Hover, press | Colour at `--dur-fast` | The same |
| Rows and pills | New, refreshed or changed | They appear and swap without motion | The same |
| O10 (a drawer, 1C, overlays) | Open, close | Slides in from the inline end over the scrim, `--dur-panel` (its spec) | Fade |
| Toasts; tooltips | Show, hide | Slide at `--dur-panel`; fade at `--dur-menu` | Fade; instant |
| Skeleton | Loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- `h1` "Reports"; document title "Reports · CellScribe". The table has a visually hidden caption "Reports, newest first"; headers are `th scope="col"`.
- The SegmentedControl is `role="group"` named "State", each button `aria-pressed`. The chips are a group named "Kind", each `aria-pressed`. The Day control is `role="group"` named "Day": "Previous day", "Choose a day, now {day or Any day}", "Next day" (as E1).
- A pill's Tooltip is also in its accessible name: "Waiting for review, waiting for the assigned reviewer since 06:52, Asia/Riyadh". Each pill and line carries an icon and a word, never colour alone [MP 6.11]. A dash's reason is in its cell's name: "Data health not scored yet".
- While the frame overflows, it is focusable (`tabindex="0"`), `role="region"`, named "Reports table" (as D1-Q3).
- Keyboard order: "Open compliance packs" (V1), "Open schedules", "Create a report"; the filters; "Clear the filters"; each row's title; "Show more reports". Every control shows `--focus-ring`.
- Live region: one polite `role="status"`. After a filter change: "{count, plural, one {Showing # report} other {Showing # reports}}"; after a live change in view, the lines of section 8's Success. Nothing on the first load. Toasts are `role="status"`, failures `role="alert"`.
- AA in Midnight and Daylight; the frame and the phone cards turn solid under reduced transparency or solid surfaces (P43). At 320 wide the cards reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each row shows the title link, the kind and recipients line, the period, the groups or cells, the data health and the state; figures are right-aligned in tabular numerals | "G1 lists reports with their period, groups, data health and state" |
| 2 | Reports come newest first, 50 a page; "Show more reports" sends the cursor and appends | "G1 pages through reports with the cursor" |
| 3 | The filters write `state`, `kind` and `day` to the URL, defaults left out; opening that address shows the same view | Playwright: "G1 keeps its filters in the URL" |
| 4 | Every row's title opens G2, whatever its state | Playwright: "G1 opens a report preview from its title" |
| 5 | "Create a report" opens O10; after O10 creates one, it shows "Generating" at the top with focus on its title | "G1 opens New report and shows the new report" |
| 6 | Without `reports.create`, "Create a report" is disabled, focusable and gives its reason; without `reports.read`, A8 renders in place | "G1 explains Create a report for a role that cannot create" and Playwright: "G1 shows Access denied without reports.read" |
| 7 | Each status shows its pill and words; a held row's Tooltip names who and since when; a changed report shows its line | "G1 shows each report state" |
| 8 | A missing score is a dash with its reason, never 0; a partial report shows "3 of 4 files" with its icon | "G1 shows a dash with its reason and the partial mark" |
| 9 | The stale banner shows with the stale mark | "G1 shows the stale banner" |
| 10 | The empty, filtered empty, error and rate-limited states show their copy | "G1 shows its empty and error states" |
| 11 | `report.ready` and `report.sent` refresh a row in view without a reload and announce it once | "G1 refreshes rows on live report events" |
| 12 | "Open schedules" opens J12; "Open compliance packs" exists only with `compliance_packs` on | "G1 links to schedules, and to compliance packs only in V1" |
| 13 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the rows are cards | Playwright: "G1 at the test widths" |
| 14 | No serious or critical axe violation in both themes at 1440, 1024 and 390, in default, empty and error | Playwright: "G1 passes accessibility checks in both themes" |

**Settled by ADR 0010 (20 Nov 2026):**

- **G1-Q1 · ADR 0010:** (a); one `status` (`generating`, `built`, `waiting_for_approval`, `sent`, `failed`) with `failure { stage, at, reason }`; `run_id` for daily reports; other reports record the runs they read in `delivery.report_run` (proposed table). G1's three filter states map onto `status` in the API. A report sent to a list while J10's reviewer-first switch is on shows `waiting_for_approval` (P123).

**For a later step:**

- **G1-Q2 · Contract (step 2.5):** the list's filters, order and `created_at`; `scope` and `partial` for a period; how `ready` and `failed` map; and an event for a failed build or send, which 07 §8 does not name.
- **G1-Q3 · O10's spec:** `reports.create` belongs to EN and MG, while a schedule, which O10 may add, needs `schedules.manage`, held by WA alone [07b · 4; INV · O10]. Approved, P103: the workspace admin also holds `reports.create`, and the schedule part needs `schedules.manage`. O10's spec settles whether recipients are required (G1 shows "no recipients" either way) and whether an external list may be picked before `external_sends` (V1).

**Built in batch 3.5** (27 Nov 2026):

- Filters in the address (`kind`, `state`, `day`), cursor paging and the stale mark come from `GET reports` (W49).
- The fixtures hold 76 reports; §6 is corrected to match (P234, approved 27 Nov 2026).

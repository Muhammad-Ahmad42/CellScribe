# D4 · Issue analysis

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D4 · Issue analysis |
| Route | `/w/[workspaceId]/issues/[issueId]`, route group `(app)`, inside the app frame (C1). `?figure=<factId>` opens O5 [06b · D4, Overlays] |
| Release | MVP (no flag) [INV · D4]. Built to the reference with the release at V1; section 4.2 says what the MVP hides [02 · P25]. V1 parts: the by-hour view (hourly facts, DM2), alarm evidence (alarms) and the ring of sites (topology), of which only the by-hour view has a flag, `hourly_data` (V1, proposed in 06b); the others follow what the API returns (D4-Q1); "Ask about this issue" `ask`; "Open cell page" `web_workspace`; "Raise a P1 ticket" `p1_tickets` [06b · Flags] |
| Label | confirmed [INV · D4]. The note editor, the fallback note, the empty and error forms and most response fields are **inferred**; section 6 marks each |
| Can see it | `issues.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. The Note card also needs `notes.read` (Readers). A care agent or a field engineer sees A8 |
| Can act on it | Approve or reject the note: `notes.approve` (RV, MG) [02 · P3] and the note's `allowed_actions` [07 §11]. Edit the note and tick suggested actions: `notes.edit` (EN, RV, MG). Accept or reject a cause: `issues.label` (EN, RV, MG; approved, P60), so the reference persona, a Manager, can. Open a figure or a source: anyone who can see the page. V1: ask `questions.ask`; the cell page `cells.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Designed: "Detail and evidence · D4 Issue analysis" [patterns · D4].
- Boards: `reference/extracted/boards/d4-issue-analysis.html` and `d4-issue-analysis--reject-the-note.html`.
- Screenshots at 1440: `reference/screenshots/d4-issue-analysis--midnight.png`, `--daylight.png`, `--midnight--reject-the-note.png` and `--daylight--reject-the-note.png`.
- Measurements: `reference/extracted/measurements.json`, key `d4-issue-analysis` (page 1440 × 1734).
- Fidelity: the four captures match within 0.1 % (P13) at release V1 with `field` and `manager_pages` off (C1-5), against the reference set without release tags and notes (backlog B3), with the Demo data badge masked (06 Q17), the viewport at the page height (C1) and the fixture clock `clockFixtures.referenceMorning`, 18 Nov 2026 · 08:40 Asia/Riyadh (D1-Q5).

Where the board and the plan part ways, D4 follows the board and says so:
- The "V1" tags in the header and on "Raise a P1 ticket" are design notes [02 · S3].
- The passed number check is an info banner on the brand tint, while 05 §3.3 gives a passed check the status green; the word "match" carries the meaning.
- The legend says "learned from 8 weeks"; the database design keeps 28 days (D4-Q3).
- Accept and Reject on the causes are enabled for the reference persona, a Manager, because `issues.label` now includes Reviewers and Managers (approved, P60); the board needs no change.
- Times carry no visible zone; the zone is named in a tooltip and the accessible name (approved, P59).
- The reference set of B3 applies the approved corrections (approved, P58).

## 3. Purpose, entry points and exits

Explain one issue (one cell, one KPI, one day) so a reviewer can approve, edit or reject its grounded note and an engineer can confirm or correct its likely cause [INV · D4].

- **Entry points.** E6: the cell name, the "Waiting for you" pill, and "Review" or "Open" in the notes table [board E6]; D1's top issues (P58); E7's "Review" on a note [board E7]; M8 for a note [06b · Emails]; O3 [INV · O3]; D7's issue list (D7-Q2). V1: D2, D3 and O16 [06b · D4].
- **Exits.** The crumbs to E1 and E6. "All fault signatures" opens D7 with no `?family=` filter, as its label says (this answers D7-Q6). "See what is missing" opens E4; the empty Suggested actions card opens J13 [06b · J13]; V1: D11 and D5. Overlays O5, O7 and O8 (section 9).
- **Pending review.** Until a note is approved, the daily reply carries it marked "pending review" [02 · N1], and E6's report card counts these. D4 adds no line for it, as drawn; the hint says where an approved note goes.

## 4. Layout

### 4.1 Desktop, measured at 1440 (Midnight, on the image)

Inside the app frame (C1), rail area Analyses [C1 · 4.1]. Main is padded 20 × 28 × 40 under breadcrumbs, regions 20 apart; the page header has breadcrumbs [patterns · shell, Page header]. "About" marks a value read from the screenshot; the rest is measured or is the board's CSS.

| Part | Rule [board D4; 05b] | At 1440 | Kit and utilities |
| --- | --- | --- | --- |
| Header | Crumbs "Analyses / Daily load · 17 Nov / NR_0412_2"; 8 below, the title row (wraps, ends aligned, space between, gap 16). Title block, gap 6: `h1` "NR_0412_2 · PSCell change success"; a row wrapping at 8 × 12: the critical pill, then "17 Nov · site 0412, sector 2 · n78 · part of episode R-12" (13/20 Mist, tabular; "site 0412" is left out when the cell has no site). Actions, gap 8 (V1): secondary "Ask about this issue" (`message-square`), tertiary "Open cell page" | 1124 × 86 at y 85; crumbs 20; title row 58 at y 113 | `PageHeader`, `Breadcrumbs`, `text-page-title`, `gap-stack-tight`, `text-secondary` |
| Body | A row that wraps, gap 16, aligned to the top | 1124 × 1503 at y 191 | `flex flex-wrap items-start gap-4` |
| Main column | `flex: 2 1 600px`, a stack, gap 16 | 712 wide at x 278 | `basis-detail-main grow-2 min-w-0` |
| Side column | `aside`, `flex: 1 1 340px`, a stack, gap 16 | 396 × 867 at x 1006 | `basis-detail-side grow min-w-0` |
| What happened | Card 18 × 20, gap 14. Head: the title and the SegmentedControl "Chart period": "14 days", "17 Nov by hour" (V1). Headline, wrapping at 6 × 16 on the baseline: "51.5%" (`text-figure-xl`); "vs **74.5%** normal for this cell (range 71.8 to 77.2%)", 14/20, the range in Mist; "23.0 points below · lowest in 90 days" (`text-secondary-strong`, in the severity's colour). The TrendChart at full width. Legend, 12/16 Mist, wrapping at 6 × 18: a 16 × 2 line "PSCell change success"; 14 × 10 swatches "Normal for this cell, learned from 8 weeks" and "Network-wide episode" | about y 191 to 593 | `Card` (`py-card-block px-card-inline gap-card-loose`), `SegmentedControl`, `TrendChart`, `gap-x-trend-legend` |
| Chart geometry | viewBox 640 × 196 at 100 % width; from 1600 the viewBox is the frame's own width, as on phones, so the text keeps its size (approved, P173). Plot x 40 to 630; y 10 is 80 % and y 147.1 is 50 %; a grid line every 10 points, labels end-aligned at x 32; day labels at y 186: the first, the seventh and the last. The band runs from the low to the high of the normal. The episode is shaded from half a day before its first day to x 638, y 4 to 164, labelled "Episode R-12" at x 570, y 160 in the text colour. Line 2.25; dots r 3.5 on earlier episode days and r 4.5 on the issue's day [05b §7.6] | — | d3-scale geometry, inline only in `components/data-viz` |
| How serious | Card 18 × 20, gap 12. A grid of three, minimum 180, gap 16; each a stack, gap 2: label (`text-label` Mist), figure (`text-figure-lg`), line (`text-meta` Mist). "Failed changes" · "4,812" · "of 9,930 attempts"; "Users affected" · "1,760" · "5G users kept on LTE only"; "Severity" · the critical pill in a 32-high slot · "Second day below normal on a busy cell" | about y 610 to 763 | `grid-fit` with `--container-figure-grid`, `h-figure-slot` |
| Likely causes | Card 18 × 20 × 10, gap 4. Head with "Rejecting a cause asks for a reason" (12/16 Mist), 6 below. Rows: a hairline above, padding 10 × 0, wrapping with space between, gap 8 × 16: the name block (minimum 220: the name at 500 14/20 over a 12/16 Mist line); `Confidence` with its 96 meter and "High · 82%"; "Accept" (secondary sm) and "Reject" (tertiary sm), gap 4 | about y 780 to 1018 | `pb-card-list-end`, `mb-cause-list-head`, `py-cause-row`, `min-w-cause-name-min`, `w-conf-bar-lg` |
| Evidence | Card 18 × 20, gap 12. Head "Evidence for the leading cause" with "Each line opens its source rows". A grid of two, minimum 280, gap 8 × 28. Column heads (`h3`, 500 12/16, a 16 icon, gap 6, 4 below): "For" (`plus`, `success`), "Against" (`minus`, Mist). `EvidenceRow`s: the text at 14/20, then its `SourceLink` md | about y 1036 to 1418 | `EvidenceRow`, `SourceLink` md, `gap-x-evidence` |
| Fault signature that fired | Card 18 × 20, gap 12. Head with tertiary sm "All fault signatures", pulled 8 to the end. A row wrapping at 8 × 16: "Transport · X2 degradation" (600) over "Fired on 23 cells today · 4 times in the last 90 days" (13/20 Mist, tabular); the neutral pill "3 of 3 conditions met" (`circle-check`). A compact table, at least 520 wide, scrolling in its frame: "KPI the rule reads"; "Condition" (Mist); "On 17 Nov" (figures, end-aligned); "Met" (`check` and "Yes", 13 px) | about y 1436 to 1694 | `-me-2`, `Table` compact, `min-w-signature-table` |
| Note | Card 18 × 20, gap 14, accent border. Head "Note" with the primary pill "Waiting for you" (`clock`). A stack, gap 6: "Written by CellScribe" (`pencil` 14, `text-label` Mist, gap 6) over the text (`text-prose`), whose figures are `FigureLink` note. The info banner, compact: "**Number check:** 5 of 5 figures match the source rows". A `dl`, gap 10, 13/20: "Data used" and "Not checked", labels in `text-label` Mist, 2 below. Actions: a hairline above, 14 above, gap 8: primary block "Approve note" (`check`); a row, gap 8, of secondary "Edit" (`pencil`) and danger-quiet "Reject", each half; the hint "Approved notes go into tomorrow's report and the cell's history." (12/16 Mist) | about y 191 to 791 | `Card` accent (`border-card-accent`), `Banner` info (`py-banner-compact px-3`), `pt-card-actions` |
| Suggested actions | Card 18 × 20, gap 12. Head with "From the action library" (12/16 Mist). `Checkbox` rows aligned to the top, the box nudged 1: the title (14/20) over a 12/16 Mist line: "Check the X2 transport link on ring R-12" · "Transport team · procedure TR-07"; "Hold parameter changes on the ring until the link is cleared" · "RAN optimisation"; "Raise a P1 ticket" (V1, disabled) · "Needs a named approver". The foot "Ticked actions are added to the note." (12/16 Mist) | about y 808 to 1058 | `Checkbox` (`mt-check-nudge`) |
| Reject state | O7's dialog as the board draws it: 460 wide, glass, 20 from the viewport's edges, centred, over the plain scrim, "The cause is wrong" pressed | about 460 × 420, centred on y 867 | O7's spec (section 9) |

Daylight keeps the geometry on solid surfaces [05 §7]. The fixture's 14 daily values, read from the board's line, are 74.1, 75.0, 74.6, 73.9, 75.3, 74.8, 74.2, 75.6, 74.9, 74.4, 75.1, 74.7, 63.8 and 51.5 % for 4 to 17 Nov, with a flat band of 71.8 to 77.2 %.

### 4.2 What the MVP hides [02 · P25]

Texts come from the API. In the MVP the API cannot cite alarms, hours or a ring, so the MVP fixture carries the right column; only the header actions, the period switch and the P1 row are hidden by the interface. Every MVP value is **proposed**.

| Part | At V1, as drawn | In the MVP | Why |
| --- | --- | --- | --- |
| Header actions | "Ask about this issue", "Open cell page" | none | `ask` and `web_workspace` off |
| Period switch | "14 days" · "17 Nov by hour" | not rendered; the 14-day chart alone | hourly facts are V1 [DM2]; D4-Q1 |
| Alarm evidence | For: "An X2 link alarm has been active on site 0412 since 01:14" · `alarms_17nov.csv · row 233` | absent | no alarm data is loaded |
| Hourly wording | "X2 setup success on the cell fell to 90.2% from a normal 99.7%, in the same hours"; condition "Falls in the same hour" | "…from a normal 99.7% on the same day"; "Falls on the same day" | daily facts only |
| The ring | "Shared with 22 cells on ring R-12"; "22 other cells on ring R-12 dropped in the same hour"; "Check the X2 transport link on ring R-12"; "Hold parameter changes on the ring until the link is cleared" | "Shared with 22 other cells in episode R-12"; "22 other cells in episode R-12 dropped on the same day"; "Check the X2 transport link shared by episode R-12"; "Hold parameter changes on these cells until the link is cleared" | no topology; the network-wide episode is MVP [DM4]; its naming is D4-Q8 |
| Second cause's line | "No change registered on the site in 7 days" | "Handover success on the cell stayed normal" | the change register is V1 |
| Note | the drawn text, 5 figures; Data used "Daily KPI file, 17 Nov · alarm log, 17 Nov · this cell's 8-week normal" | "PSCell change success on NR_0412_2 fell to [51.5%] on 17 Nov, well below its normal [74.5%]. X2 setup success fell to [90.2%] on the same day. [22] other cells in episode R-12 show the same drop, so the shared transport link is the likely cause, not the radio." Check "4 of 4 figures match the source rows". Data used "Daily KPI file, 17 Nov · this cell's 8-week normal". Not checked "Busy hour: no hourly data in this file · alarms: no alarm log loaded · transport counters from the backhaul team" | brackets mark checked figures |
| P1 ticket | the disabled "Raise a P1 ticket" row | absent | `p1_tickets` off |

### 4.3 Forms the board does not draw (inferred)

- **Editing.** "Written by CellScribe" gives way to the label "Note text"; the text becomes a `Textarea` (`text-prose`, as tall as the text) with the help "Figures are checked against the source rows again when you save." The banner and the `dl` stay. The actions become primary block "Save the note" and secondary block "Cancel"; the hint hides.
- **Fallback.** After two failed checks, the note is the API's fixed sentence, then a compact facts table, "Fact" and "Value", each value a `FigureLink` [07 §10].
- **No note.** The text, banner, `dl` and actions give way to an outline pill and one line (section 8).
- **Decided.** The actions give way to one 13/20 line: "Approved by {name} at {time}." or "Rejected by {name} at {time} · {reason}."; the hint stays.
- **Narrow chart.** Under 768 the chart is drawn at its frame's width, 196 high, with labels at their own 11/14 size and only the first and last day labelled.

## 5. Components

- Kit: `PageHeader` with `Breadcrumbs`, `Card` (accent), `SegmentedControl`, `TrendChart` with its screen-reader table, `Pill` (critical, warning, neutral, success, primary, outline), `Confidence` (wide), `Button` (primary block, secondary, secondary sm, tertiary sm, danger-quiet), `EvidenceRow`, `SourceLink` md, `FigureLink` note, `Banner` (info, warning, critical), `Table` compact, `Checkbox`, `Field`, `Textarea`, `Tooltip`, `Toast`, `VisuallyHidden`, `Skeleton`, `LoadingState`, `ErrorState`, `NotEnoughData`, `PartialData`, `StaleBanner`, `WaitingForApproval`, `ActionButton`, `Gate`, `SectionBoundary` [05 §10, §10.1; 06 §8, §9, §14]. EvidenceRow, SourceLink and FigureLink note are approved (P14).
- No new component: the headline row, the cause row and the note editor are compositions in the feature.
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `octagon-alert`, `triangle-alert`, the filled dot (Minor), `message-square`, `pencil`, `clock`, `circle-check`, `check`, `plus`, `minus`, `x`, the dashed circle.
- Code home: feature `worklist` [06 §2.2]. `components/`: `issue-header.tsx`, `issue-trend-card.tsx`, `issue-impact-card.tsx`, `likely-causes-card.tsx`, `cause-row.tsx`, `evidence-card.tsx`, `signature-card.tsx`, `note-card.tsx`, `note-text.tsx`, `note-editor.tsx`, `note-decision-line.tsx`, `suggested-actions-card.tsx`. `services/`: `issues-service.ts`, `notes-service.ts`, `cell-series-service.ts`, each with `.mock.ts` and `.http.ts`. `store/`: `issue-store.ts` and `note-store.ts` in the workspace's store registry [06 §6.3]. `hooks/`: `use-issue.ts`, `use-issue-note.ts`, `use-cell-series.ts`. `schemas/note-edit-schema.ts`. Copy in `worklist` [06 §12]. O5 and O8 are `worklist`'s; O7 is `approvals`', which makes it 06 Q20's.

## 6. Data

The baseline follows N6 (a), still open: in the MVP one daily baseline per cell and KPI, the median as the normal and the 10th to 90th percentiles as its range, over a window the API reports; no weekday or hour profile [02 · N6; 04 §7.10]. Days are `YYYY-MM-DD` in the workspace zone and instants UTC, shown in the zone (06 §12; P59). Figures use tabular numerals with units; a missing figure is "—" with its reason, never 0.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Cell | `{ id, name, site, sector, band }`; `site` is null when the cell has no site (batch 5.3), as `sector` and `band` may be | — | "NR_0412_2" in Inter; "site 0412, sector 2 · n78"; each part that is null is left out, "sector 2 · n78" with no site | `GET /v1/workspaces/{workspaceId}/issues/{issueId}` → `cell` [DID · Examples]; `sector` and `band` from the minimal site upload (**inferred**, P27) | `features/worklist/mocks/issues.fixtures.ts` · `issuesFixtures.nr04122`, with the ID of `issuesFixtures.topFive` row 1 (D1) |
| KPI | `{ code, name, unit, better }` | — | the title "{cell} · {KPI}"; `better` decides "below" or "above" | → `kpi` [DID · Examples, Schema definitions] | `issuesFixtures.nr04122` |
| Day | `YYYY-MM-DD` | — | "17 Nov" in the meta line and the crumb; "On 17 Nov" in the table | → `day` | as above |
| Run | `{ id, kind, day, status, superseded_by }` | — | the middle crumb, named as E1 names runs: "Daily load · 17 Nov" [board D4] | → `run` (**inferred**) | as above; `issuesFixtures.superseded` |
| Value, normal, range | numbers | the KPI's unit | "51.5%", "vs 74.5% normal for this cell", "(range 71.8 to 77.2%)", one decimal as drawn | → `value`, `normal` (`baseline` in [DID · Examples]); `band.low` and `band.high` (**inferred**) | as above |
| Gap | number; integer | points for a rate, else the KPI's unit; days | "23.0 points below"; "· lowest in 90 days" when set | → `gap`, `lowest_in_days` (**inferred**) | as above |
| Baseline window | integer | days | the legend's "learned from 8 weeks": whole weeks, else days (D4-Q3) | → `baseline_window_days` (**inferred**) | as above (56) |
| Marks | `coverage { hours, of }`, null on daily data, which keeps no hour count (batch 5.3); `partial { files_loaded, files_expected, load_id }`; `stale { last_file_at }` | hours; files | not drawn; the strip and the banner (section 8) | → `coverage` [DID · Examples]; marks [06 §6.4] | `issuesFixtures.partial`, `.stale` |
| Severity | enum `critical`, `major`, `minor`; reason | — | pill with icon and word [02 · S11]; "Second day below normal on a busy cell" | → `severity` [DID · Analysis]; `severity_reason` (**inferred**) | as above; `issuesFixtures.minor` (NR_0614_3) |
| Impact counts | `{ failed, attempts, users }`, each a number or null with `missing_reason`; `attempt_noun`, `user_note` from the KPI catalogue | failed attempts; attempts; users | "Failed changes" · "4,812" · "of 9,930 attempts"; "Users affected" · "1,760" · "5G users kept on LTE only"; null shows "—" and its reason, such as "No counters in the source". The score is never shown [02 · N14] | → `impact_counts` (**inferred**, N14); the nouns and notes (**inferred**, with backlog B14) | as above |
| Episode | `{ id, name, started_on, network_wide, cell_count }` or null | — | "part of episode R-12"; the shading and its label; the legend reads "Episode on this cell" when `network_wide` is false (**proposed**) | → `episode` [DID · Examples]; `name`, `network_wide` (**inferred**, DM4) | as above; `issuesFixtures.onItsOwn` (NR_0291_3) |
| Causes | array `{ code, family, name, line, confidence_pct, confidence_word, signature_id, label, allowed_actions }` | % | "Transport · X2 link degraded"; its line; "High · 82%" and the meter at 82 %. The word comes from the API; its cut-offs are not agreed [02 · I9]. `label` `{ verdict, by_name, by_you }`, null until labels exist (batch 5.5). `allowed_actions` holds `accept` and `reject` for a caller with `issues.label` on a current run, offered from batch 5.3 although the labelling route waits for 5.5; otherwise each is in `withheld_actions` with `missing_capability` and the roles that would allow it, or `superseded` | → `causes` [DID · Examples]; the rest **inferred** | as above (82, 14 and 4 %, as drawn) |
| Not enough data | `{ reason, load_id }` or null | — | the reason line | → `not_enough_data` (**inferred**) | `issuesFixtures.notEnoughData` (NR_0107_2: "The files for NR_0107_2 cover 3 of the 14 days needed, so CellScribe does not guess." [board cards]) |
| Evidence | array `{ side, text, sources: [{ fact_id, file, rows }] }` | rows | the text as given; a SourceLink "kpi_daily_17nov.csv · row 14,220" or "· 22 rows" | → `evidence` (**inferred**; "evidence for and against" [PLAN · Functionality map]) | as above |
| Signature | `{ id, family, name, fired_cells_today, fired_90d, conditions: [{ kpi_name, condition, value, unit, met }] }` or null | cells; times | as drawn; "{met} of {n} conditions met" | → `signature` (**inferred**; `analysis.cause.signature_id` [07b · 2]) | as above |
| Series | array `{ day, value, low, high }`, 14 days to the issue's day | the KPI's unit | the chart and its table | `GET …/cells/{cellId}/series?kpi={code}&from={day − 13}&to={day}` [04 §4] (query **inferred**) | `features/worklist/mocks/series.fixtures.ts` · `seriesFixtures.nr04122Daily` |
| By-hour series (V1) | 24 `{ hour, value, low, high }` | the KPI's unit | "17 Nov by hour" | the same with `grain=hour` (**inferred**) | `seriesFixtures.nr04122Hourly` |
| Note body | segments `{ text }` or `{ figure: { text, fact_id, check } }`; `check` is `match` or `held` | — | `text-prose`; a matched figure is a `FigureLink`; a held figure is never shown | `GET …/notes/{noteId}` (**inferred**: the source has only `PATCH /notes/{id}` [DID · Endpoints]), from the issue's `note_id` | `features/worklist/mocks/notes.fixtures.ts` · `notesFixtures.waitingForYou` |
| Author | `{ kind: model or person, name }` | — | "Written by CellScribe", or "Edited by {name}" [02 · P33] | → `written_by` (**inferred**) | as above; `notesFixtures.edited` |
| Number check | `{ matched, total, mismatches: [{ figure, source_value }] }` | figures | "5 of 5 figures match the source rows"; each mismatch listed [DID · Components] | → `number_check` [04b · ai.number_check] | as above; `notesFixtures.figureHeld` |
| Data used, Not checked | arrays of strings | — | joined with " · " [07 §10; INV · E] | → `data_used`, `not_checked` | as above |
| Fallback | `{ sentence, facts: [{ label, value, unit, fact_id }] }` or null | — | 4.3 | → `fallback` (**inferred**) | `notesFixtures.fallback` |
| State and approval | `state`: `waiting`, `approved`, `rejected`, `expired`, `none`; `none_reason`: `not_enough_data`, `minor`; `approval { id, approver_name, waiting_for_you, requested_at, decided_by_name, decided_at, reason }` | — | the pill, the decision line, who and since when | → `state`, `approval` (**inferred**; subject `note` [07 §11]) | `notesFixtures.waitingForYou`, `.waitingForOthers`, `.approved`, `.rejected`, `.expired`, `.noneNotEnoughData`, `.noneMinor` |
| Suggested actions | array `{ id, title, owner, reference, selected, allowed, reason }` | — | checkbox rows; owner and reference joined with " · " | → `actions` (**inferred**; `ai.action` [07b · 1]; owner and reference with the J13 spec) | as above |
| Allowed actions | `edit`, `approve`, `reject`, `select_actions`, each with a reason when absent | — | `ActionButton`'s disabled form | → `allowed_actions` [F3]; reasons from `required_roles` [0009 · C13] | per fixture |
| Version | integer, sent as the `ETag` | — | `If-Match` on every change to the note; a decision sends the approval's content hash (P167) | → `version` [07b · 2] | every fixture |
| Me | user, zone, capabilities, flags | — | gates; the zone (P59) | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Muhammad Aziz, Manager, Asia/Riyadh), `.engineerNoApprovals`, `.reviewer` (**proposed**), `.viewer`, `.careAgent`, `.mvpRelease` |

Writes go through the store's `write` with an `Idempotency-Key`; a change to the note also sends `If-Match` [06 §6.4]:
- Approve: `POST …/approvals/{approvalId}/decision` with `{ "decision": "approved", "content_hash" }` [DID · Endpoints; 07 §11.4], the hash bound when the person pressed; a changed note answers 412 and shows its banner (approved, P167; E7-Q5).
- Edit: `PATCH …/notes/{noteId}` with `{ "text" }` [DID · Endpoints]; the answer holds the new version and its number check (**inferred**).
- Tick: `PATCH …/notes/{noteId}` with `{ "action_ids" }` (**inferred**).
- Accept a cause: `POST …/issues/{issueId}/labels` with `{ "cause_code": "x2_link_fault", "verdict": "accepted" }` [DID · Endpoints] (body **inferred**). Rejecting a cause and the note belong to O8 and O7.

Scenarios: default `issuesFixtures.nr04122` with `notesFixtures.waitingForYou`; release MVP `issuesFixtures.nr04122Mvp` with `notesFixtures.waitingForYouMvp`; empty `issuesFixtures.notEnoughData` (no cause, no note); partial `issuesFixtures.partial`; slow; error (503 on the issue, or one part with a per-feature override); no permission (403). Stale is reached through the `stale` scenario. Set in the test: superseded, minor, on its own, and the other note fixtures. Errors: `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.contentChanged`, `.approvalAlreadyDecided`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a figure's source | A `FigureLink` in the note or the facts table | Sets `?figure=<factId>`; O5 opens | anyone who can see the page | none | O5 opens | O5's spec |
| Open source rows | A `SourceLink` | The same, with the line's `fact_id` (**inferred**: O5 is the overlay that shows rows) | as above | none | O5 opens | O5's spec |
| Switch the period (V1) | "17 Nov by hour" | Loads the by-hour series; the headline stays the day's | as above | none | The chart redraws | The chart's error form; "14 days" stays pressed |
| Accept a cause | "Accept" on a row | `POST …/labels`; the row shows the success pill "Accepted by you" and keeps "Reject" | `issues.label` and `accept` in the cause's `allowed_actions` | none: the board's line asks a reason only to reject | In place; announced "Cause accepted" | Alert toast "Couldn't save your feedback" with the shared cause line and "Retry" |
| Reject a cause | "Reject" on a row | Opens O8 for the cause | `issues.label` and `reject` allowed | O8 is the form | O8's; the row shows "Rejected by you" | O8's |
| Approve the note | "Approve note" | `POST …/decision`; the pill "Approved"; the decision line "Approved by you at 08:41." A note with a figure held back cannot be approved: Approve stays disabled with "A figure doesn't match its source rows." until the note is edited or rewritten (approved, P61) | `notes.approve` and `approve` allowed; `allowed_actions` withholds `approve` while a figure is held | none: the note stays inside the company [02 · S4] | Toast "Note approved · NR_0412_2" with "Open results" (E6); focus moves to the decision line | Alert toast "Couldn't approve the note" with the cause line and "Retry" (same key). 409: warning banner in the card "**Someone already decided this note.** It now shows the latest state." 412: "**This note changed since you opened it.** It now shows the latest version." Both reload |
| Edit the note | "Edit" | The editor opens in place (4.3); focus moves into the text | `notes.edit` and `edit` allowed | none | — | — |
| Save the edit | "Save the note" | `PATCH`; the text, "Edited by you" and the number check update | as above | none | Toast "Note saved"; the new check is announced | Critical banner in the editor "Couldn't save the note" with the cause line; the text is kept. 412: "**This note changed since you opened it.** Your text is kept; check the latest version, then save again." 409 `/problems/approval-already-decided` (decided or expired) or `/problems/issue-superseded`: the note is read again (batch 5.4); a decided note is reviewed again only through D11's `add_answer`. 422: under the field; `add_answer` answers 422 until D11 is built (V1) |
| Cancel the edit | "Cancel" | Back to the note without the edit; leaving the page with changes raises the unsaved-changes guard [06 §10] | — | none: the person's own choice | Focus returns to "Edit" | — |
| Reject the note | "Reject" | Opens O7 for the note's approval | `notes.approve` and `reject` allowed | O7 is the form | O7's; the decision line "Rejected by you at {time} · {reason}." | O7's |
| Tick or untick an action | A checkbox | `PATCH` with the selected IDs | `notes.edit` and `select_actions` allowed | none | In place; announced "Added to the note" or "Removed from the note" | The box reverts; alert toast "Couldn't update the note" with the cause line and "Retry" |
| See what is missing | Tertiary sm in Not enough data | Opens E4 for `load_id` | `loads.read` | none | E4 opens | Disabled with its reason |
| Open all fault signatures | Tertiary sm "All fault signatures" | Opens D7 with no filter | `fault_signatures.read` | none | D7 opens | Disabled with its reason |
| Open the action library | Tertiary sm in the empty Suggested actions | Opens J13 | `library_actions.read` | none | J13 opens | Disabled with its reason |
| Ask about this issue (V1) | Header, secondary | Opens D11 with the issue, as D11's spec sets | `questions.ask`; `ask` | none | D11 opens | Hidden without the flag |
| Open the cell page (V1) | Header, tertiary | Opens D5 for the cell, its tab and KPI as D5's spec sets | `cells.read`; `web_workspace` | none | D5 opens | Hidden without the flag |
| Open a crumb | "Analyses"; "Daily load · 17 Nov" | E1; E6 of the run | `analyses.read` | none | The page opens | — |
| Open data health; Check data sources | The partial strip; the stale banner | E4 for the load; J7 | `loads.read`; `sources.read` | none | The page opens | Hidden when not allowed (as D1) |
| Retry | A part's error | Reloads that part | as the part | none | The part fills | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8]: "Needs the {roles} role.", built from `required_roles`, such as "Needs the Reviewer or Manager role."; "This note waits for {approver}."; "A newer analysis replaced this issue."; "A figure doesn't match its source rows." (approved, P61).

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | All reads answer | 4.1 at V1; 4.2 in the MVP | default |
| Loading | First load | No copy. Each card a skeleton in its own shape: header (12, 24, a pill and a 12 line); What happened (a 40 headline, a 196 chart); How serious (three 12, 24, 12 stacks); three 48 cause rows; two columns of three 20 and 28 pairs; three 32 condition rows; the Note (12, five 14 lines, a 40 banner, two 12 lines, a 40 button, a 40 row); three checkbox rows. `aria-busy="true"` on each | slow |
| Error, page | The issue fails: time-out, network, 5xx | In the main column, the in-card `ErrorState`: "Couldn't load this issue" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry". The aside does not show | error |
| Error, one part | The series or the note fails | In that card only: "Couldn't load the trend" or "Couldn't load the note" · cause line · "Nothing was lost." · "Retry"; the rest works | error, for one feature |
| Not found | 404 on the issue | A9 in place [06 §3.3] | set in the test |
| No permission | No `issues.read`, or 403 | A8 in place; a missing action capability shows the action disabled with its reason | no permission |
| Partial data | `partial` | `PartialData` strip under the header: "**Partial data.** 3 of 4 files loaded for 17 Nov; this issue may change." with tertiary sm "Open data health" (as D1) | partial |
| Not enough data, cause | `not_enough_data` | Likely causes holds the Cards board's form: outline pill "No likely cause", the reason line, tertiary sm "See what is missing" pulled to the text edge [05 §11]. Evidence and Fault signature do not show | empty |
| Not enough data, note | `none`, `not_enough_data` | Note card: outline pill "No note written" [board E6]; "There isn't enough data for a grounded note." No actions | empty |
| No note, minor | `none`, `minor` | Note card: "Minor issues get no note." [board E6]; notes are written for critical and major issues only (approved, P62) | `notesFixtures.noneMinor` |
| Waiting for you | `waiting_for_you` | Primary pill "Waiting for you"; since when in its accessible name: "Waiting for you, since 06:40" | default |
| Waiting for others | Waiting, not for you | Neutral pill (`clock`) "Waiting for {approver}"; "Approve note" and "Reject" disabled: "This note waits for {approver}." | `notesFixtures.waitingForOthers` |
| Approved | `approved` | Success pill "Approved"; "Approved by {name} at {time}." | after Approve |
| Rejected | `rejected` | Neutral pill (`x`) "Rejected"; "Rejected by {name} at {time} · {reason}." | after O7 |
| Expired | `expired` | Neutral pill (`clock`) "Expired"; "Nobody decided this note before its approval expired." [07 §11.7] | `notesFixtures.expired` |
| Figure held back | A mismatch | Warning banner: "**Number check:** {matched} of {total} figures match the source rows. Held back: {figure}; the source rows say {source_value}." One "Held back" sentence per mismatch [DID · Components]. A figure that matches no source row at all (`source_value` null, a stray number in an edit) reads "Held back: {figure}; it matches no source row." (batch 5.4). The held figure is not in the text. The Note card's "Approve note" is the disabled form, with the reason "A figure doesn't match its source rows." (approved, P61); "Edit" stays enabled | `notesFixtures.figureHeld` |
| Fallback | Two failed checks | The API's fixed sentence and the facts table [07 §10] | `notesFixtures.fallback` |
| Stale | `stale` [02 · N17] | `StaleBanner`: "**Stale data.** The last file arrived {date} · {time}." with tertiary sm "Check data sources" (as D1) | `issuesFixtures.stale` (the `stale` scenario) |
| Superseded | The run is `superseded` | Info banner under the header: "**A newer analysis replaced this one.** This issue is kept for the record." with tertiary sm "Open the newer analysis"; every write disabled: "A newer analysis replaced this issue." (the cause actions are withheld with `superseded`, D4 AC16) [DID · Rules the model enforces] | `issuesFixtures.superseded` |
| Editing; validation | After "Edit"; empty text or a 422 | 4.3; under the field: "Write the note before you save it." or the API's message; the text is kept | after Edit |
| Rate limited | 429 | A read: the error form with "Too many requests. Try again in {seconds} seconds."; a write: an alert toast with the same line | `problemFixtures.rateLimited` |
| Not applicable | Offline | A lost connection is an error [06 §9] | — |

## 9. Overlays and emails

| Overlay | Trigger | Opens | Passed | On close |
| --- | --- | --- | --- | --- |
| O5 Figure source | A note figure, a facts-table value, a SourceLink | Over D4, in the form O5's spec sets | `?figure=<factId>` [06b · Overlays] | The parameter goes; focus returns to the trigger. An address holding `?figure=` opens O5 over the loaded page |
| O7 Reject with reason | "Reject" in the Note card | A dialog centred in the viewport over the plain scrim, 460 wide [board D4 reject; 02 · DS2] | the note's approval ID, subject `note`, the note ID, the issue ID | After a decision the note reloads and focus goes to the decision line; on cancel, focus returns to "Reject" |
| O8 Cause feedback | "Reject" on a cause | A dialog over D4, as O8's spec sets | the issue ID and the cause's code | After a verdict the issue reloads that cause; focus returns to its row's buttons |

- The reject capture opens O7 from "Reject" and presses "The cause is wrong". The board's copy for O7: "Reject the note"; "The reason goes to the cell's history and helps CellScribe learn."; "Reason"; chips "A figure is wrong", "The cause is wrong", "Not enough evidence", "Other"; "What should it say instead?" with "For example: the transport team confirmed the ring was healthy overnight"; "Cancel" and the danger "Reject note". O7's spec owns its behaviour and its lists of reasons [02 · 6]. Where O5, O7 and O8 keep their data is 06 Q20.
- The frame's O1 to O4 and O14 (C1). O4's help (**proposed**): "One issue on one cell for one day: the KPI against its normal, how serious it is, the likely causes and their evidence, and the note. Every figure in the note opens the rows it came from."
- Emails: D4 sends none; M8 for a note links here [06b · Emails]. A decision starts the backend's decision job [07 §11].
- Live updates [06 §6.5]: the note follows `approval.requested` and `approval.decided` for its approval, and `reset`. Someone else's decision reloads it and is announced: "{name} approved this note." or "{name} rejected this note."; an open edit keeps its text and meets the 412 banner on save.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The side column keeps 396, its 1440 width; at 1920 the main column is 1052. From 1600 the chart is drawn at its frame's own width, 196 high, with its three day labels, so its text keeps its drawn size (approved, P173) |
| Desktop, 1280 and up | 4.1. At 1280 the columns are about 619 and 349 wide; padding 28 [02 · DS4] |
| Laptop, 1024 to 1279 | Icon rail, padding 24. Side by side down to 1068; below it the aside wraps under the main column, full width (D4-Q4) |
| Tablet, 768 to 1023 | No rail, padding 24. Side by side from 1004, stacked below. The conditions table scrolls in its frame; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16; one column in DOM order. V1 header actions wrap under the title, full width. The chart as in 4.3. Cause rows stack: the name, the meter and word, then "Accept" and "Reject". The conditions become cards [board tables], 8 apart, padding 12 × 14, gap 6: the KPI (600) with "Met · Yes" at the end, the condition in Mist, "On 17 Nov · 51.5%". The note's actions as drawn |

The grids follow their minimums at every width: How serious holds three figures a row from 572 of card content, two from 376, one below; Evidence holds two columns from 588, one below. At 390 both take one column.

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page | Arrival | The template's fade with the 8 px rise, `--dur-panel` [06 §4] | Fade |
| Trend line | First render | One line reveal along the path, `--dur-panel`, `ease-enter` | Drawn at once |
| Period switch (V1) | A new series | Data transition of the line and band, `--dur-panel` | Instant |
| Segments, buttons, checkboxes | Hover, press | Colour at `--dur-fast` | The same |
| Editor, decision line | Open, decide | Swap in place | — |
| O7 | Open, close | Scale 0.98 to 1 with a fade over the plain scrim, `--dur-panel` | Fade |
| Toasts; tooltips | Show, hide | Slide at `--dur-panel`; fade at `--dur-menu` | Fade; instant |
| Skeleton | Loading | The pulse, 1.6 s | Still |

No card lifts, since none is clickable as a whole. Pills, meters and counts change without motion.

## 12. Accessibility

- **Structure.** `main` holds the `h1`; each card is a `section` labelled by its `h2`, as the board marks them; "For" and "Against" are `h3`. The document title is "{cell} · {KPI} · CellScribe", set once the issue loads.
- **Chart.** `role="img"` with a sentence built from the data, as the board's: "Daily PSCell change success for NR_0412_2 from 4 to 17 November. It stayed inside its normal range of 71.8 to 77.2 percent for 12 days, fell to 63.8 percent on 16 November and to 51.5 percent on 17 November." Its table view is a `VisuallyHidden` table "for screen readers" [DID · Components]: caption "PSCell change success on NR_0412_2, by day"; columns Day, Value, Normal range, In the episode.
- **Names.** "Accept {cause}", "Reject {cause}"; SourceLink "Open the source rows: {file}, {rows}"; FigureLink "{figure}, open its source", `aria-haspopup="dialog"`; Confidence "Confidence high, 82%", the meter `aria-hidden`; severity and "Met" read their word, the icon hidden. Disabled actions expose their reason through `aria-describedby`. The header's meta line carries the Tooltip and accessible zone of P59.
- **Facts apart from model text** [INV · E]: the model's text sits under "Written by CellScribe"; checked figures are links to their source; the number check, "Data used" and "Not checked" are code's, in their own banner and `dl`.
- **Keyboard order.** Crumbs; V1 actions; the period switch; each cause's buttons; the source links; "All fault signatures"; the note's figures; "Approve note", "Edit", "Reject"; the checkboxes. The editor takes focus on open; Escape does nothing in it, so no text is lost by accident.
- **Live region.** One polite `role="status"`: "Cause accepted", "Added to the note", "Removed from the note", "Note saved. Number check: {matched} of {total} figures match.", "{name} approved this note." Toasts are `role="status"`, failures `role="alert"`.
- **Focus.** `focus-visible:focus-ring` on every control; after a decision, focus moves to the decision line (`tabindex="-1"`).
- **Contrast and surfaces.** AA in Midnight and Daylight, including the gap line in `critical`, Mist on glass, the meter on its track and the episode shading at 3:1 [05 §13]. Cards turn solid with reduced transparency or "solid surfaces" (P43).
- **Reflow.** At 320 wide nothing scrolls sideways; on tablets the conditions table scrolls in its own frame.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | At 1440 the default and reject states match the reference in Midnight and Daylight within 0.1 %, with section 2's settings | "D4 matches the reference at 1440 in both themes, with and without the reject dialog" |
| 2 | The crumbs read "Analyses / Daily load · 17 Nov / NR_0412_2" and open E1 and E6; Analyses is current | "D4 shows its breadcrumbs and marks Analyses" |
| 3 | At release MVP the header has no actions, the period switch is absent, and so is "Raise a P1 ticket" | "D4 hides the V1 parts at the MVP release" |
| 4 | The MVP fixture shows no alarm evidence, no hourly wording, no ring, and "4 of 4 figures" | "D4 shows the MVP issue without alarms, hours or the ring" |
| 5 | Headline, gap and chart follow the series; the chart has its sentence and a hidden 14-row table | "D4 draws the trend against the cell's normal with a table for screen readers" |
| 6 | Impact shows counts with units and never the score; a null count is a dash with its reason | "D4 shows impact as counts and a dash when one is missing" |
| 7 | A note figure and a SourceLink open O5 with `?figure=`; closing removes it and restores focus | "D4 opens the figure source from the note and the evidence" |
| 8 | Approve sends the decision with `Idempotency-Key` and the content hash, then shows Approved, its line and the toast | "D4 approves the note" |
| 9 | For an engineer, Approve and Reject are disabled and focusable with "Needs the Reviewer or Manager role."; Edit works | "D4 explains the approval a role cannot give" |
| 10 | Saving an edit sends `If-Match`, shows "Edited by you" and the new check; a 412 keeps the text and shows its banner | "D4 edits the note and keeps the text on a conflict" |
| 11 | Reject opens O7 with the approval; afterwards the card shows Rejected | "D4 rejects the note through O7" |
| 12 | Accept posts a label and shows "Accepted by you"; Reject on a cause opens O8 | "D4 records cause feedback" |
| 13 | Ticking an action patches the note; a failure reverts the box | "D4 adds and removes suggested actions" |
| 14 | Not enough data shows "No likely cause" with "See what is missing" to E4, and "No note written" | "D4 says not enough data instead of guessing" |
| 15 | A mismatch shows the warning banner listing each mismatch and hides the held figure, and "Approve note" is disabled with its reason (P61) | "D4 lists number-check mismatches" |
| 16 | Partial, stale and superseded show their banners; superseded disables every write | "D4 marks partial, stale and superseded issues" |
| 17 | A 404 shows A9, a 403 shows A8, and one failing part leaves the rest working | "D4 shows not found, access denied and per-part errors" |
| 18 | "All fault signatures" opens D7 with no filter | "D4 opens all fault signatures" |
| 19 | Someone else's decision reloads the note and is announced | "D4 refreshes the note on a live decision" |
| 20 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "D4 stacks its columns on narrow screens" |
| 21 | No serious or critical axe violation in both themes at the test widths, with O7 open and closed | Playwright: "D4 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §1):**

- **P60 (was D4-Q2):** Engineers, Reviewers and Managers may accept or reject a likely cause (`issues.label`).
- **P61 (was D4-Q5):** a note with a figure held back cannot be approved: Approve stays disabled, with its reason, until the note is edited or rewritten.
- **P58, P59 (D4 side):** the reference set of backlog B3 applies the corrections; the zone is named in a tooltip and the accessible name, with no new visible text.
- **P62:** notes are written for critical and major issues only; a minor issue shows its facts.

**Approved by the user on 24 Nov 2026 (02c §10):**

- **P164:** the withheld cause "Reject" keeps its drawn look until O8 (batch 3.3).
- **P167:** a decision sends the content hash, not `If-Match`.

**For a later step:**

- **D4-Q6 · Contract (step 2.5):** `GET /notes/{id}`, the content hash on the decision (settled, P167), the label body, the series query and the inferred fields of section 6.
- **D4-Q7 · V1 parts** with their specs: the by-hour view as `?period=hour` (proposed for 06b), changes and alarms as chart markers [DID · Components], and "Raise a P1 ticket" under `p1_tickets`.
- **D4-Q8 · Episode names without topology.** MVP fixtures keep "R-12" and drop "ring"; how the API names an episode is for the analysis design (backlog B14).
- **D4-Q9 · O8's two forms.** On D4, Accept records at once, as the board's "Rejecting a cause asks for a reason" implies; O8's accept form serves E6 (E6-Q2). The O8 spec confirms.
- **D4-Q10 · The note editor** (4.3) joins the gallery review at step 2.3 beside F5's "Edit", so notes and replies are edited the same way.

**Settled in the group review (main thread, 20 Nov 2026):**

- **D4-Q1 · A flag for the by-hour view.** `hourly_data` (V1, proposed in 06b) gates the by-hour view; the other V1 parts follow what the API returns.
- **D4-Q3 · The baseline window.** The API reports the baseline window; the fixtures keep the board's 8 weeks; the window itself is settled with N6 (backlog B13).
- **D4-Q4 · The note when the columns stack.** A "Go to the note" link where the columns stack (inferred: the note holds the page's main actions).

**Built in batch 3.2** (25 Nov 2026):

- The note takes 4,000 characters, checked on save and by the API (B65). Its text is a draft in the tab (P35, P180), with its version: reopened on a newer note, it says so. Its chart has its own error with Retry.

# D7 · Fault signatures

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D7 · Fault signatures |
| Route | `/w/[workspaceId]/fault-signatures`, route group `(app)`, inside the app frame (C1) [06b · D7] |
| Release | MVP (no flag) [06b · D7; PLAN · Functionality map] |
| Label | inferred [INV · D7]. The function is confirmed (fault signatures are an MVP function [PLAN · Functionality map]); the page, its table and its endpoints are **inferred**. The real list of signatures and causes is not known (N15, backlog B14) |
| Can see it | `fault_signatures.read`: Readers [07b · 4] |
| Can act on it | Open the issues a rule raised: `issues.read`. Filter and sort: anyone who can see it. Nothing here edits a rule (Q3) |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form [patterns · E7]: board `reference/extracted/boards/e7-approvals.html`, screenshots `reference/screenshots/e7-approvals--midnight.png` and `--daylight.png`. Each rule's detail reuses D4's card "Fault signature that fired" and its conditions table, `cs-table--compact`: board `reference/extracted/boards/d4-issue-analysis.html`, screenshots `reference/screenshots/d4-issue-analysis--midnight.png` and `--daylight.png`. Pills and the empty, error and loading forms follow the Cards board [02 · P12]; rows become cards on phones as the Tables board draws them [board tables].

## 3. Purpose, entry points and exits

Show the multi-KPI rules the workspace runs, the KPIs each one reads and how often it fired, so an engineer can see why a cause was named and open the issues a rule raised [INV · D7].

- Eight families: capacity, interference, coverage, mobility, accessibility, retainability, transport and power [PLAN · Functionality map]. A rule is an `analysis.fault_signature` row (family, code, name, KPI slots and conditions); `analysis.cause` carries the `signature_id`, so D4 shows the rule that fired and D7 counts it [07b · 1].
- **Entry points.** D4's tertiary "All fault signatures" in the card "Fault signature that fired" [board D4; 06b · D7]. No rail item in the MVP [06b · D7].
- **Exits.** "Open issues" opens the issues the rule raised (Q2, settled); a listed issue opens D4 [06b · D4]. Back to the previous page with the browser or the frame's navigation.

## 4. Layout

Inside the app frame (C1); main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header**, plain (as E7): the title and a Mist line [patterns · Page header].
2. **Filter row**: a segmented control of the eight families plus "All", bound to `?family=`; a Mist "Showing {count} rules". Wraps, gap 8.
3. **Rules table** in a card frame (`overflow-hidden`), as E7's other tabs draw it. Columns: Rule (family and name), KPIs it reads, Fired today, Last 90 days, Last fired, and an action column. Sorted by Fired today, descending, one sorted column (`?sort=`). Rule takes what is left and truncates with a tooltip [MP 7].
4. **Rule detail**: a row opens in place (a disclosure row) to D4's compact table, with columns "KPI the rule reads", "Condition", and the two actions "Open issues" and "Open a sample issue" (Q2). The rule's conditions come from the rule; the "On {day}" and "Met" columns of D4 belong to one issue and are not shown here.

## 5. Components

- Kit: PageHeader, Card, Table (compact, with VisuallyHidden for its caption), Pill (neutral, outline, success), SegmentedControl, Button (tertiary small), Tooltip, Banner, Skeleton, LoadingState, EmptyState, ErrorState, `StaleBanner`, `ActionButton` and `Gate` [06 §8; components].
- No new component. The disclosure row is the Table's row with an expanded panel; if the kit's Table has none, a "Table row, expandable" is **proposed**, extending the Tables board.
- Code home: feature `worklist` [06b · D7]: `components/fault-signature-table.tsx`, `components/fault-signature-detail.tsx`, `services/fault-signatures-service.ts` (`.mock.ts`, `.http.ts`), `store/fault-signatures-store.ts` in the workspace's store registry, `hooks/use-fault-signatures.ts`. Copy in `worklist` [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Family | enum: capacity, interference, coverage, mobility, accessibility, retainability, transport, power | — | "Transport" | `GET /v1/workspaces/{workspaceId}/fault-signatures` → `data[].family` (**inferred**) [07b · 1] | `features/worklist/mocks/fault-signatures.fixtures.ts` · `faultSignaturesSample` |
| Name | string | — | "X2 degradation", shown as "Transport · X2 degradation" [board D4] | the same, `data[].name` | `faultSignaturesSample` (the export's rule; the other rows are **proposed**, Q1) |
| Code | string | — | not shown; used for the row id and the link | the same, `data[].code` | `faultSignaturesSample` |
| KPIs it reads | array of `{ kpi_name, condition }` | — | KPI name, then the condition in words, as D4: "PSCell change success" · "More than 10 points below normal"; "X2 setup success" · "Below 95%"; "SgNB addition success" · "Falls in the same hour". The table cell shows the names, joined with commas, truncated with a tooltip | the same, `data[].kpis` (from `rule jsonb`) | `faultSignaturesSample` |
| Fired today | integer | cells | "23 cells"; tabular numerals; the latest counted day in the workspace zone | the same, `data[].fired_cells_today` (**inferred**; count over `analysis.cause`, over current runs only, those done and not superseded, a cell once a day; batch 5.3) | `faultSignaturesSample` (23) |
| Fired in the last 90 days | integer | times | "4 times" [board D4] | the same, `data[].fired_90d` (**inferred**; over current runs only) | `faultSignaturesSample` (4) |
| Last fired | day, `YYYY-MM-DD` | — | "17 Nov 2026"; a dash with the reason "Has not fired" when null | the same, `data[].last_fired_day` (**inferred**) | `faultSignaturesSample`; `faultSignaturesNeverFired` |
| Retired | RFC 3339, UTC, or null | — | a retired rule is hidden; no toggle in the MVP (Q4) | the same, `data[].retired_at` | `faultSignaturesSample` |
| Counted to | RFC 3339, UTC | — | "Counts to 17 Nov 2026 · 23:00 {zone}" in the Mist line: the end of the latest counted day | the same, `as_of` (**inferred**) | `faultSignaturesSample`; `faultSignaturesStale` |
| Issues it raised | array: issue id, cell name, severity, day | — | up to 10 latest, newest day first, then by rank, over current runs only (batch 5.3); severity as icon and word, Critical, Major or Minor [02 · S11]; cell name as D4 ("NR_0412_2") | `GET /v1/workspaces/{workspaceId}/fault-signatures/{signatureId}/issues` (P192; **inferred**; `GET /issues` is named [04 · 4]) | `features/worklist/mocks/issues.fixtures.ts` · `issuesForSignature` |
| Workspace time zone | IANA zone | — | named in the Mist line | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` |
| Version | integer | — | read only here | the same, `data[].version` | every fixture |

Scenarios: default `faultSignaturesSample`, empty `faultSignaturesEmpty`, partial `faultSignaturesPartial` (counts unavailable for some rows), stale `faultSignaturesStale`, slow, error (503), no permission (403). Not enough data does not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Filter by family | A segment | Sets `?family=`; the table narrows; the count line updates | anyone who can see the page | none | The table updates; the live region says "Showing {count} rules" | none |
| Sort | A column header | Sets `?sort=`; one column at a time | as above | none | The order changes | none |
| Open a rule | Row press, or Enter on the row's disclosure button | Opens the detail panel in place and loads the issues | as above | none | The panel opens | The panel shows its error state (section 8) |
| Open the issues a rule raised | Tertiary small "Open issues" in the panel or the row | Opens the list of issues the rule raised (Q2, settled); each issue opens D4 | `fault_signatures.read` and `issues.read` | none | The list opens | Disabled with its reason when `issues.read` is missing [06 §8] |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | rules loaded | Title "Fault signatures". Line "Rules that read several KPIs together to name a likely cause. Counts to {day} · {time} {zone}." Caption for screen readers: "Fault signatures". Headers "Rule", "KPIs it reads", "Fired today", "Last 90 days", "Last fired". Cells "{n} cells", "{n} times" with `cs-num`. Row action "Open issues". Panel title "{Family} · {name}", pill "{n} conditions", tertiary "Open issues" |
| Loading | first load (slow scenario) | The line and six table rows in skeleton, 48 high; `aria-busy="true"` on the table |
| Empty | no rule in the workspace (empty scenario) | In the table card, the Cards board's form: "No fault signatures yet" · "Rules appear here once your team agrees them with CellScribe." |
| Empty filter | a family has no rule | "No rules in {family}" · "Choose another family or clear the filter." · small secondary "Clear filter" |
| Never fired | a rule with `fired_90d` 0 | Cells "0 cells" and "0 times" are true counts, not missing values; Last fired shows "—" with the tooltip "This rule has not fired." |
| Error | the list fails (error scenario) | In the table card: critical icon and "Couldn't load the fault signatures" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry" |
| Error, issues | the issues of one rule fail | In the panel: "Couldn't load the issues" · cause line · "Nothing was lost." · "Retry"; the table keeps working |
| Partial data | `partial` names rows (partial scenario) | Warning banner above the table: "**Some counts are missing.** Those rules show a dash; the rest is current." The cells show "—" with the tooltip "Couldn't count this rule." Never a zero |
| Stale | `stale` is set: no file has arrived for longer than the workspace's stale limit, 26 hours by default [02 · N17]; not the age of `as_of`, which is old each morning before the day's file arrives (batch 5.3) | `StaleBanner` in amber: "**Counts may be out of date.** The last data arrived {day} · {time} {zone}." |
| No permission | no `fault_signatures.read`, or 403 | Access denied (A8) in place |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Offline, Validation and Success do not apply: no approval, no form, no write. Not enough data does not apply: a count is a count.

## 9. Overlays and emails

- O14 Session ending at the root; the frame's O1 to O4 (C1) [06 §4]. O4's help for this page: "A fault signature reads several KPIs together. When all its conditions are met on a cell, CellScribe names that cause."
- No overlay of its own. No email.
- Live updates: the store reloads on mount and keeps old data on screen; the events store may signal a finished analysis, which reloads the counts [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Full table, all columns; the detail panel spans the row |
| Laptop, 1024 to 1279 | The icon rail; "Last 90 days" and "Last fired" drop under "Fired today" in one cell; the filter segments wrap |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the KPIs column is hidden and shows in the panel; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Rows become cards [board tables]: name and family, then "Fired today" and "Last 90 days" as two Mist figures, then "Open issues" full width. The filter is a horizontally scrolling segmented control. The panel's table scrolls inside its own container, minimum 520 wide as D4 draws it |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout's template [06 §4]; reduced motion: fade.
- The detail panel opens with a height and fade change over `--dur-menu`; reduced motion: it appears without movement. Tooltips fade over `--dur-menu`. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Fault signatures". The table has a caption; each disclosure button has `aria-expanded` and `aria-controls`, and reads "{Family} · {name}, {n} cells today".
- The filter is a radio group named "Family"; the count line is a `role="status"` live region.
- Keyboard order: the filter, the table's sortable headers, each row's disclosure button, then the panel's actions. State and severity are icon plus word, never colour alone [MP 6.11].
- `--focus-ring` on every control; AA in Midnight and Daylight; the table card turns solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The table lists each rule with its family, name, KPIs, counts and last-fired day, sorted by Fired today | "D7 lists fault signatures sorted by today's count" |
| 2 | The family filter sets `?family=` and narrows the rows | "D7 filters by family through the address" |
| 3 | A row opens the conditions table with the KPI and condition of each slot | "D7 shows a rule's KPI conditions" |
| 4 | "Open issues" opens the issues the rule raised; each opens D4 | Playwright: "D7 opens the issues a rule raised" |
| 5 | A missing count shows a dash and its reason, never zero; a real zero shows 0 | "D7 never shows a missing count as zero" |
| 6 | The amber banner shows when the page's `stale` mark is set, that is when no file has arrived for 26 hours | "D7 shows the stale banner" |
| 7 | Without `fault_signatures.read` the page shows A8 | "D7 shows access denied without the capability" |
| 8 | The error state shows the cause line, "Nothing was lost." and Retry | "D7 shows the error state and retries" |
| 9 | Rows become cards under 768 | Playwright: "D7 shows cards on a phone" |
| 10 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "D7 passes accessibility checks in both themes" |

**For a later step:**

- **Q4 · Storage and counting.** `analysis.fault_signature` is inferred [07b · 1]. Who computes "fired today" and "last 90 days", and how a retired rule is shown, is a data-model matter; the endpoints above are **inferred** and fixed with the contract at step 2.5.
- **Q5 · Rail area.** From V1, which rail area D7 marks as current (inferred: Worklist). In the MVP no rail item is current [06b · D7].

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q1 · Fixture rules.** The fixture holds the export's rule and one placeholder for each other family (N15; backlog B14).
- **Q2 · Where "Open issues" goes in the MVP.** Until D2 exists in V1, the rule's panel lists its 10 latest issues, each opening D4; from V1, D2 with `?signature=`.
- **Q3 · Read only.** Read only.
- **Q6 · D4's link.** D4's link opens D7 with no `?family=`.

**Built in batch 3.3** (26 Nov 2026):

- Reads `GET …/fault-signatures` and the sub-path of one signature's issues (P192); family and sort stay in the address.
- The family filter is the kit's SegmentedControl (P205).

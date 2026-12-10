# H2 · Team workload

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | H2 · Team workload [INV · H2] |
| Route | `/w/[workspaceId]/manager/workload`, route group `(app)`, inside the app frame (C1); rail area Manager (current), opened from H1 [06b · H2, Rail areas]. Query: `?sort=` one sorted column (**proposed**) |
| Release | V1, flag `manager_pages` [06b · Flags]. It needs the V1 assignment data (`workflow.issue_state` assignees, V1) [06b · H2; INV · H]. With the flag off: A9 [06 §8] |
| Label | inferred [INV · H2]. Not designed. The read, the columns' exact meaning and the reassign flow are **inferred** or **decision**; section 6 and the questions mark each |
| Can see it | `manager_views.read`: Manager and Viewer [07b · 4]. The queue panel also needs `issues.read` |
| Can act on it | Open a person's queue: `issues.read`. Reassign: `issues.triage`, which 07b grants to Engineers only, so by default a manager sees "Reassign" disabled (H2-Q1, decision). Each issue's `allowed_actions` decides [F3]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" [patterns · E7] for its table in a card, and "Dashboard · D1 Home" for the summary row [patterns · D1]; the Tables board draws the sortable table with a dash for a missing value [board tables]. Screenshots: `reference/screenshots/e7-approvals--midnight--waiting-for-others.png`, `d1-home--midnight.png`, `tables--midnight.png`, and the Daylight pair. The in-place queue panel follows E7's Table inside a Card.

## 3. Purpose, entry points and exits

Show a manager who holds how much work, how long it has waited and how fast approvals move, so they can rebalance it [INV · H2].

- **Entry.** H1's header "Team workload"; the address typed. The rail's Manager item opens H1 and stays current here [06b · Rail areas].
- **Exits.** H1 (the crumb "Manager"); D4 (an issue in the queue panel); D2 (the "Open all in worklist" link).

## 4. Layout

Inside C1, main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Widths follow D1 and E7 (nothing here is measured).

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Page header, plain | Crumb "Manager" over the title; Mist line at the start; no action | `PageHeader`, `Breadcrumbs` |
| Banner slot | Partial and stale banners, full width | `Banner`, `StaleBanner` |
| Summary row | Grid `minmax(min(220px, 100%), 1fr)`, gap 16; three cards as D1's KPI cards: "Open issues", "Waiting for approval", "Approval turnaround" | `grid-fit` with `--container-kpi-grid`; `py-4 px-card-compact-inline gap-1` |
| People card | Card with no padding, clipped. Head (padding 14 16 12 20): title "People", a Mist hint, at the end a tertiary sm "Open worklist" (V1, `web_workspace`). A Table at least 680 wide (`min-w-approval-table`, as E7's tables) in a frame that scrolls sideways; rows of 48 | `Card`, `Table`; `min-w-approval-table` |
| Queue panel | A row opened under its person, full table width: head line, up to 10 issue rows (compact 32), foot link | `Table --compact`, `Button` |

**Columns of People:** Person (name at 500, a button that opens the queue; padding 20 at the start), Open issues (`num`), Notes (`num`), Approvals (`num`), Longest wait (`num`, with a Mist `text-meta` second line naming the item type), Approval turnaround (`num`), and the row action at the end: "Reassign" (tertiary sm, only on rows that hold open issues). The final row, "Not assigned", has no person and no turnaround. One column is sorted, with `aria-sort`; the default is Longest wait, longest first (proposed).

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Breadcrumbs, Card, Table (sortable, compact), Menu, Pill (outline, warning; small), Button (tertiary sm, secondary sm), Banner (warning, info), StaleBanner, ViewOnlyBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton`, `Gate` [06 §8]. No new component.
- Icons, proposed [05 §9]: `chevron-right`, `chevron-down` (the open row), `users`, `inbox`, `triangle-alert`.
- Code home, feature `manager` [06 §2.2]: `components/workload-summary.tsx`, `workload-table.tsx`, `person-queue-panel.tsx`, `reassign-menu.tsx`; `services/workload-service.ts` (`.mock.ts`, `.http.ts`); `store/workload-store.ts` in the workspace registry [06 §6.3]; The waiting-time formatter is E7's, in `lib/format` [E7 §5]. The assignee list is D2's service; under P39 and 06 Q20 where two features share it is the architect's (H2-Q5). Copy namespace `manager`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workload | `Workload`: `rows[]`, `totals`, `window` | — | the page | `GET /v1/workspaces/{ws}/manager/workload` (**inferred**: no source has it; it counts `workflow.issue_state` and `workflow.approval` [07b]) | `features/manager/mocks/workload.fixtures.ts` · `workloadFixtures.northRegion` |
| Person | `{ user_id, display_name }` or null for "Not assigned" | — | the name, truncated with a Tooltip; "you" is not used here | `rows[].person` (names through `core.member_names` [07b · 3]) | Omer Farooq, Sara Nasser, Bilal Ahmed, Muhammad Aziz (as D2 and B6); then "Not assigned" (**proposed** values) |
| Open issues | integer | issues | "6" | `rows[].open_issues` (inferred: issues in state `new` or `assigned` to the person, not dismissed) | 6, 4, 3, 0, and 18 not assigned (total 31, as D1's run) |
| Notes | integer | notes | "1" | `rows[].notes_waiting` (**inferred**; H2-Q4: notes on the person's open issues waiting for review) | 1, 0, 0, 0, 0 |
| Approvals | integer | items | "3" | `rows[].approvals_waiting` (inferred: items whose named approver is the person [02 · N3]) | 0, 0, 0, 3 (D1's: a note 2 h, an external reply 40 min, a compliance pack 15 min), 0 |
| Longest wait | `{ since: RFC 3339, kind: issue or approval }` or null | — | E7's rule: under 60 minutes "{m} min" (at least 1), under 24 hours "{h} h" in whole hours, else "{d} d"; the second line "issue" or "approval"; null: "—", reason "Nothing waiting" | `rows[].longest_wait` (inferred) | 2 d issue; 5 h issue; 1 d issue; 2 h approval (clock 08:40 against 06:40); the last row 1 d issue |
| Approval turnaround | integer minutes, or null | minutes | the median time from request to decision over the window, in E7's format: "38 min", "1 h"; null: "—", reason "No approvals decided in the last 14 days" | `rows[].approval_turnaround_min`, `totals.approval_turnaround_min`, `window` (**inferred**; H2-Q3: the statistic and the 14-day window are **proposed**) | 38 min for Sara Nasser, 1 h for Muhammad Aziz, null for the others; total 45 min |
| Totals | `open_issues`, `approvals_waiting`, `approval_turnaround_min` | issues; items; minutes | the summary cards: "31", "3", "45 min" | `totals` (inferred) | 31, 3, 45 |
| Queue | `{ issue_id, cell_name, kpi_name, severity, assigned_at, allowed_actions[] }[]`, up to 10, and `total` | — | rows "NR_0412_2 · PSCell change success" with the severity Pill and "2 d" | `GET /v1/workspaces/{ws}/manager/workload/{userId}/queue?limit=10` (**inferred**, as D2's rows; the user ID `unassigned` for the last row) | `workloadFixtures.queueOmer` (NR_0412_2 first, as D1's) |
| Assignees | `{ user_id, display_name }[]` | — | the Reassign menu | `GET /assignees` of D2 (**inferred**: people holding `issues.triage`) | `features/worklist/mocks/assignees.fixtures.ts` · `assigneesNorth` |
| Reassign write | `PATCH /issues/{issueId}` with `{ assignee_id }` and its version | — | — | D2's write [D2 · 7] with an `Idempotency-Key` | the mock write: the row counts move and the totals follow |
| Partial, stale | marks as D1 | files | the banners | `partial`, `stale` [06 §6.4] | `.partial`, `.stale` |
| Time zone | IANA zone | — | the line's Tooltip, P59 | `/v1/me` → `workspaces[].time_zone` | `meFixtures.twoWorkspaces` |
| Capabilities, flags | — | — | parts shown or disabled | `/v1/me` | `meFixtures.twoWorkspaces` (Manager: no `issues.triage`), `.engineer` (has it), `.viewer` |
| Error | `AppError` | seconds | section 8 | problem+json | `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.conflict` (409, **proposed**) |

- Times use the workspace zone; the fixture clock is `clockFixtures.referenceMorning`. Counts use tabular numerals; a missing value is a dash with its reason, never 0 (a real 0 shows "0").
- **Live updates** [06 §6.5]: the store refetches on `approval.requested`, `approval.decided`, `issue.created` and `reset`, folded into one refetch, with the data kept on screen; the open queue panel refetches with it.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a person's queue | The person's name | Opens the queue panel under the row (`aria-expanded`); one panel at a time; sets `?person=` (**proposed**) | `issues.read` | none | the panel shows | The panel's error state |
| Close the queue | The same name, or Escape in the panel | Closes it; focus returns to the name | `issues.read` | none | the panel closes | — |
| Reassign an issue | Tertiary sm "Reassign" on a queue row | Opens a Menu of assignees (not the current one); choosing sends `PATCH` and the row leaves the panel | `issues.triage` and the issue's `allowed_actions` | none: it is reversible by reassigning back | Toast "Reassigned {cell} to {name}" | Alert toast "Couldn't reassign {cell}. {cause line}"; a 409: "Someone changed {cell}. The list has been refreshed." |
| Open an issue | A cell name in the panel | D4 | `issues.read` | none | D4 opens | — |
| Open all in worklist | The panel's foot link, V1 | D2 for the day (D2 has no assignee filter, H2-Q2) | `issues.read`, `web_workspace` | none | D2 opens | Hidden when not allowed |
| Sort | A column header | Sets `?sort=`; one sorted column; focus stays | `manager_views.read` | none | rows reorder; the live region says "Sorted by {column}" | — |
| Open the manager overview | The crumb | H1 | `manager_views.read` | none | H1 opens | — |
| Retry | An error state's "Retry" | Reloads that part | as the part | none | the part fills | the error stays, with its reference |

Without `issues.triage`, "Reassign" shows disabled and focusable with its reason from `required_roles` on hover and focus [06 §8; 0009 · C13]. While a write runs the row's buttons are disabled so one click sends one request.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the read answers | Crumb "Manager". Title "Team workload". Line "Wednesday 18 Nov 2026 · North region". Cards: "Open issues" "31" "18 not assigned"; "Waiting for approval" "3" "Oldest 2 h"; "Approval turnaround" "45 min" "Median, last 14 days". Card "People", hint "Waiting times to 08:40 · Asia/Riyadh", "Open worklist". Columns "Person", "Open issues", "Notes", "Approvals", "Longest wait", "Approval turnaround". Rows as section 6, last row "Not assigned" | default |
| Queue open | a person's name is pressed | Head "Open issues · Omer Farooq · 6". Rows "NR_0412_2 · PSCell change success" Critical "2 d"; and the person's others. Foot "Open all in worklist" and, when more than 10, "Showing 10 of {total}" | default |
| Loading | first load | Title and crumb show at once; the three cards and the table are skeleton blocks (12, 32 and 12-high; five 48-high rows); `aria-busy="true"` | slow |
| Error | the read fails | ErrorState in place of the cards and table: "Couldn't load team workload", the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost.", "Reference {traceId}", "Retry" | error |
| Error, queue | the queue read fails | In the panel: "Couldn't load this queue" with the cause line, "Nothing was lost." and "Retry" | error, for the queue |
| Rate limited | 429 | As error, with "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| Empty | no one holds work | The cards show "0"; the table card holds EmptyState: "No open work" · "Issues and approvals appear here as they are assigned." | `workloadFixtures.empty` |
| Not enough data | no approval was decided in the window | Turnaround shows "—" with the reason "No approvals decided in the last 14 days"; an outline Pill "Not enough data" in the card | `workloadFixtures.noDecisions` |
| Partial data | the `partial` mark | Warning Banner "**Partial data.** 3 of 4 files loaded for 17 Nov; issue counts may change." with tertiary "Open data health" | partial |
| Stale | the `stale` mark | StaleBanner "**Stale data.** The last file arrived 17 Nov 2026 · 06:12." with tertiary "Check data sources" | stale |
| Waiting for approval | a person holds approvals | The Approvals cell counts them and the longest wait names "approval" | default |
| View only | no `issues.triage` | Info `ViewOnlyBanner` above the table: "View only. Reassigning needs permission to triage issues." (`required_roles` names who, from the API) | `meFixtures.twoWorkspaces` |
| No permission | `manager_views.read` missing, or 403 | A8 in place [06 §3.3] | no permission |
| Success | a reassign finishes | The toast of section 7; counts update | default |
| Not applicable | Validation (no form), Offline | Offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- H2 opens no overlay of its own; the Reassign Menu is a kit Menu, not an O-numbered overlay. The frame's O1 to O4 and O14 apply [C1].
- No email is sent from H2, and none links here [06b · Emails].
- O4's help (**proposed**): "Team workload shows who holds open issues and approvals, and how long they have waited."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Three summary cards on a row; the People table fits at its 680 minimum inside 1124; the queue panel at full table width |
| Laptop, 1024 to 1279 | Icon rail, padding 24; the table scrolls sideways in its frame below 680 |
| Tablet, 768 to 1023 | Menu sheet; summary cards two to a row; the table scrolls sideways in its frame [05 §6.2] |
| Phone, under 768 | Bottom bar (Manager in More), padding 16. One column; the table becomes a list of cards as the Tables board draws them: the name (600), then "6 open issues · 1 note · 0 approvals", then "Longest wait 2 d · issue" and "Turnaround —"; the name opens the queue as a panel under the card; "Reassign" stays on each queue row, full width |

Controls grow their hit area to 44 on coarse pointers [02 · DS5]. Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

05 §8 presets only (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise | Fade |
| Queue panel | opening, closing | Height and fade over `--dur-menu`; the chevron turns over `--dur-fast` | At once |
| Reassigned row | after the write | Leaves with a fade over `--dur-panel`; the counts change over `--dur-fast` | At once |
| Menu | opening | Fades over `--dur-menu` | At once |
| Skeletons, toasts, buttons | as H1 | as H1 | as H1 |

## 12. Accessibility

- `h1` is the title; the document title "Team workload · CellScribe". The summary cards are `article`s labelled by their metric; People is a `section` labelled by its `h2`. The line's Tooltip names the zone (P59).
- The table has a caption "People, open work and waiting time", `scope="col"` headers and `aria-sort` on the sorted one; the frame is focusable, `role="region"`, named "People table" when it scrolls. The queue panel is a `region` named "Open issues for {name}", opened by a button with `aria-expanded` and `aria-controls`.
- The Reassign Menu follows the kit Menu: Enter opens, arrows move, Escape closes and returns focus to the button, whose accessible name is "Reassign {cell}".
- A disabled Reassign stays focusable with `aria-disabled`; its reason is read as its description. Status is an icon and a word (severity Pills, "Not enough data").
- Keyboard order: summary (no stops), the sort headers, each name, its Reassign button, the panel's rows, the foot link. Sorting says "Sorted by {column}" in a polite live region. Toasts are `role="status"`, failures `role="alert"`.
- `--focus-ring` on every control; AA in both themes; the card solid under reduced transparency or solid surfaces.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The summary shows 31, 3 and 45 min; the table lists the four people and "Not assigned" with the figures of section 6 | "H2 shows each person's workload" |
| 2 | A missing turnaround is a dash with its reason, never 0 | "H2 shows a dash for missing turnaround" |
| 3 | Pressing a name opens that person's queue and closes the previous one | "H2 opens one queue at a time" |
| 4 | Without `issues.triage`, Reassign is disabled with its reason and does not send | "H2 disables reassign without permission" |
| 5 | With `issues.triage`, choosing an assignee sends one `PATCH` with one idempotency key, the row leaves and the totals follow | "H2 reassigns an issue" |
| 6 | A 409 shows the conflict toast and refreshes the queue | "H2 handles a changed issue" |
| 7 | Sorting sets `?sort=` and reorders; the default is longest wait first | "H2 sorts by one column" |
| 8 | A Viewer sees the page, with every Reassign disabled | "H2 is view only for a viewer" |
| 9 | Empty, partial, stale and not enough data show the copy of section 8 | "H2 shows its data states" |
| 10 | One part's error does not break the other | "H2 keeps the page working when the queue fails" |
| 11 | With `manager_pages` off the route answers A9 | "H2 is absent when manager pages are off" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10; at 390 the table is cards | Playwright: "H2 at the test widths" |
| 13 | No serious or critical axe violation in both themes | Playwright: "H2 passes accessibility checks in both themes" |

**Before the V1 build:**

None of these blocks the MVP.

- **H2-Q1 (user) · Who may reassign.** 07b grants `issues.triage` to Engineers only, yet the inventory gives H2's "Reassign" to a manager's page. Options: (a) grant `issues.triage` to Managers (07b changes, D2 also shows the Assign menu to them). (b) A new `issues.reassign` capability for Managers. (c) Managers cannot reassign; H2 only opens queues. Recommendation: (a), the smallest change; (c) if the user prefers to keep the roles as 07b has them. The spec shows the button disabled until decided.
- **H2-Q2 (user) · What "Open a person's queue" opens.** Options: (a) a panel in place, as written. (b) D2 with an assignee filter, which D2 does not have (`?assignee=` would be new). Recommendation: (a) now; add (b)'s filter to D2 when it is built.
- **H2-Q3 (user) · Turnaround, and the approvals link.** The statistic (median or mean) and its window are not in any source. Options: median over 14 days (as written); mean; the day. Recommendation: median over 14 days, the same window as H1. E7 has no per-approver filter, so a person's approvals link is left out.
- **H2-Q4 (user) · What "Notes" counts.** Notes on the person's open issues that wait for review, or notes waiting for the person to approve (a subset of Approvals). Recommendation: the first, so the two columns do not double count.
- **H2-Q5 (architect) · Approvals held by a list.** N3 lets an approver be a named person or a list; `workflow.approver_assignment` holds a user (02b §1). A list-held item has no person to count against. Options: count it against each member; show it under "Not assigned"; add a "Team" row. Recommendation: a "Team approvals" row, decided with E7's approver question. Also where the assignees service lives (06 Q20). ADR 0010 settles approver groups owned by `workflow` (E7-Q3), but does not say how H2 counts an item held by a group, so the options stay open.

**For a later step:**
- The inferred endpoints and fields are fixed with the contract at step 2.5. The fixture values are proposed; the export has no workload figures.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).

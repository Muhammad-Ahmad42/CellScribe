# G2 · Report preview

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | G2 · Report preview [INV · G2] |
| Route | `/w/[workspaceId]/reports/[reportId]`, route group `(app)`, inside the app frame (C1); rail area Reports [06b · G2]. Query: `?sheet=<sheetId>`, the sheet shown, absent for the first (**inferred**: tabs live in the URL [06 §10]); `?figure=<factId>` opens O5 [06b · G2, Overlays]; `?from=approvals`, which E7's Review adds, is accepted and changes nothing (inferred) [E7 §4.2] |
| Release | MVP (no flag) [INV · G2]. The branding is J20's MVP part, the operator's name and logo [INV · J20; 07b · delivery.branding]. The full white-label (colours, the report's cover and footer) is V2 under `white_label` and is not built here [06b · Flags; 02 · I11; DID · White-label] |
| Label | confirmed [INV · G2]. The report's path and its file are the source's [04 §4]; the sheet read, the cell types, the branding it was sent with and most fields are **inferred** (section 6). Deciding on a held report here is a **decision** (G2-Q1) |
| Can see it | `reports.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. The notes are part of the compiled report, so they need no other capability (inferred) [04b · delivery.report] |
| Can act on it | Download Excel, export a PDF (O9), open a figure's source (O5): `reports.read` [06b · G2, O5, O9]. Open an issue: `issues.read`. The banners' links: `loads.read` (E4), `analyses.read` (E6), `jobs.read` (F4), `approvals.read` (E7). Under G2-Q1, approve and reject a held report: `approve` and `reject` in its approval's `allowed_actions`, over `approvals.decide.report` (RV, MG) [07b · 4; 07 §11]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. G2 follows "Result summary · E6 Analysis results" [patterns · E6]: the header with breadcrumbs, the stat cards, and data in a table frame with a toolbar and a footer. Two parts come from other designed screens: the sheet switcher is E7's Tabs [patterns · E7], and a note follows D4's note card, with the `FigureLink` note variant (P14) [patterns · D4].

- Boards: `reference/extracted/boards/e6-analysis-results.html`; `e7-approvals.html` (Tabs); `d4-issue-analysis.html` (note text, number check, "Data used", "Not checked"); `cards.html` (empty and error forms); `tables.html` (cell rules); `dialogs-and-feedback.html` (banners, "Couldn't send the report").
- Screenshots: `reference/screenshots/e6-analysis-results--midnight.png` and `e6-analysis-results--daylight.png`; `e7-approvals--midnight.png`; `d4-issue-analysis--midnight.png`; `tables--midnight.png`; `dialogs-and-feedback--midnight.png`.
- G2 shows the content as sent, in the app's own theme. How the Excel and PDF files look is the delivery module's; the PDF's theme is O9's [02 · S9, I10].

## 3. Purpose, entry points and exits

Show one report as it was sent, or as it will be sent: one sheet per KPI plus the episodes, the data-health score and the operator's branding, so a person can check it and download it as Excel or PDF [INV · G2; PLAN · Functionality map: "Excel and PDF, one sheet per KPI plus episodes, branded per operator"].

- **Entry points.** G1, a title; D1's "Preview" [D1 §7]; E6's "Open the report" [E6 §7]; M4's link [06b · Emails]; E7's Review on a held report [E7 §4.2]; O3's reports sent, each opening its page [INV · O3].
- **Exits.** G1 from the crumb; D4 from a cell or a note; E4, E6, F4 and E7 from the banners (section 8); O5, O9, and O7 under G2-Q1; a downloaded file.

## 4. Layout

### 4.1 Desktop, worked out at 1440 from E6's rules

Inside C1, rail area Reports. Main is padded 20 × 28 × 40 under breadcrumbs, regions 20 apart, inner width 1124 [patterns · shell, Page header].

| Part | Rule | Kit and utilities |
| --- | --- | --- |
| Header | Crumbs "Reports / Daily KPI report · 17 Nov"; 8 below, the title row (wraps, ends aligned, space between, gap 16). Title block, gap 2: the `h1` with the state pill beside it [patterns · Page header], then the meta line "Daily · 17 Nov 2026 · all cells · built 06:44 · to the Optimisation team" (13/20 Mist, tabular). Actions, gap 8: secondary "Export PDF" (`file-text`), primary "Download Excel" (`download`) | `PageHeader`, `Breadcrumbs`, `text-page-title`, `gap-stack-text` |
| Banners | Under the header, full width, 20 apart: the state's banner and the partial strip (section 8) | `Banner`, `WaitingForApproval`, `PartialData` |
| Stat cards | E6's grid, minimum 240, gap 16; each card compact: label (`text-label` Mist), figure (`text-figure-lg`), one 13/20 line, gap 6. "Data health" · "92" with "of 100" (`text-figure-unit`, Mist) · "956 of 956 cells reported". "Issues in it" · "31" · "4 critical · 11 major · 16 minor" (the first two at 500 in `critical` and `warning`, the last in Mist, as E6). "Notes" · "15" · "9 approved · 6 pending review", on the tinted card. "Episodes" · "2" · "32 cells folded into 2 rows" | `grid-fit` with `--container-stat-grid`; `Card` compact; tint |
| Report frame | A table frame across main, holding the next four parts | `Table` frame: `Card` `p-0 overflow-hidden` |
| Brand head | Padding 14 16 12 20, as E6's toolbar; wraps, gap 12: `BrandMark` (section 5), the operator's logo, then the name "Sample Telecom" (600 14/20) over the hint "Times in Asia/Riyadh · UTC+03:00" (12/16 Mist) | `pt-card-head-start pe-4 pb-3 ps-card-inline` |
| Sheet tabs | The Tabs row on its bottom hairline, padded 20 at the start: one tab per sheet in the API's order, here "PSCell change success", "SgNB addition success", "DL throughput", "RRC setup success", "Availability", "Call drop rate", "Episodes", "Notes", "Data health"; it scrolls sideways when the tabs overflow | `Tabs`; `ps-card-inline` |
| Sheet table | The selected sheet: 48 rows, a sticky header, the first cell padded 20; KPI sheets at least E6's issues-table width, the others at least the card-table width; it scrolls sideways in its frame | `Table`; `min-w-issues-table` or `min-w-card-table`; `ps-card-inline` |
| Notes sheet | In place of a table, one `article` per note, padding 16 × 20, a hairline between (4.3) | `py-4 px-card-inline border-t border-border` |
| Footer | As E6's: padding 8 12 8 20, a hairline above; "Showing 50 of 117 rows" (13 Mist, tabular) and tertiary sm "Show more rows" (`chevron-down`) while rows remain | `Button` tertiary sm |

### 4.2 The sheets

| Sheet | Rows | Columns in the fixtures | Source |
| --- | --- | --- | --- |
| One per KPI in the report's scope | The issues on that KPI, ranked by impact (G2-Q2) | "#" (`RankBadge`); "Cell" (500, a link to D4 when the row has an issue, over its episode in 12/16 Mist, "Episode R-12" or "On its own"); "Now vs normal" ("51.5% vs 74.5%", the normal in Mist, end-aligned); "Impact" ("4,812 failed", end-aligned); "Likely cause" (`Confidence` with its meter, or the outline pill "Not enough data"); "Severity" (pill); "Note" (section 8) | One sheet per KPI [PLAN · Functionality map]; rows and columns **inferred** from E6's issues table [E6 §4.1] |
| Episodes | The network-wide episodes | "Episode" ("Transport drop · R-12"); "Severity"; "When" ("16 Nov · still open"); "Where" ("23 cells on 8 sites"); "KPIs"; "Likely shared cause" ("Transport · High · 82%") | "Plus episodes" [PLAN · Functionality map]; columns **inferred** from E6's episode card in its MVP form [E6 §4.2] |
| Notes | The notes in the report, approved or marked "pending review" | 4.3 | "AI notes" in the report [PLAN · Where CellScribe stands today]; the marking [02 · N1]; a sheet of its own **inferred** |
| Data health | The cells and values the gate flagged, and the missing cells | "Cell"; "KPI"; "Day"; "What was flagged" ("No rows in the file", "/0 in the source", "NIL in the source", "Outage day set aside") | "Missing cells listed in the report" [PLAN · Reply format]; the gate's flags [PLAN · Functionality map]; columns **inferred** |

The web draws the columns the API sends, each with a cell type from section 6, so the delivery module decides what a sheet holds and the preview shows the rows the files hold (G2-Q2, G2-Q5). There is no sorting: a sheet keeps the order it was sent in (inferred).

### 4.3 A note in the Notes sheet [board d4-issue-analysis]

- A head row that wraps, space between: "**NR_0412_2** · PSCell change success" (14/20, the cell at 600) and the pill: success `circle-check` "Approved", or neutral `clock` "Pending review" [02 · N1].
- The text in `text-prose`, each checked figure a `FigureLink` note; a figure held back never shows [P61; D4 §6]. After two failed checks, the fixed sentence and its compact facts table, as D4 draws them [07 §10].
- The number check, 13/20: `circle-check` in `success`, "5 of 5 figures match the source rows" [D4 §6].
- A `dl` (`auto 1fr`, gap 4 × 14, 13/20, terms in Mist): "Data used" and "Not checked", each list joined with " · " [INV · E; D4 §6].
- Tertiary sm "Open the issue" with `chevron-right`, to D4, when `issues.read` holds.
- The report shows each note as it was sent; D4 shows its state now (inferred).

## 5. Components

- Kit [05 §10, §10.1; 06 §8, §9, §14]: `PageHeader` with `Breadcrumbs`, `Banner` (info, warning, critical), `WaitingForApproval`, `PartialData`, `Card` (compact, tint, no padding), `Table` with its sticky header, `Tabs`, `RankBadge`, `Confidence`, `Pill` (critical, warning, neutral, success, outline), `FigureLink` note, `Button` (primary; secondary; primary sm; tertiary sm), `Tooltip`, `Toast`, `VisuallyHidden`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary`.
- **Approved (P65, G2-Q3): `BrandMark`**, in `components/ui`, since G2 (`reports`) and J20's report preview (`admin`) both show it [INV · J20; MP 6.4]. Purpose: the operator's logo and name as a report prints them. Variants: `logo`, the image then the name; `name`, the name alone when no logo is set. Form from existing tokens: the logo 40 high, IconTile's size (`h-icon-tile`), its width following its shape up to a cap of 160 px, a new value (approved, P65, `--container-brand-logo`), `object-contain`; 12 to the name (`gap-3`); the name in `text-card-heading`. It extends the Cards board, where IconTile sits in D1's and E6's report cards.
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `download`, `file-text`, `clock`, `circle-check`, `circle-x`, `triangle-alert`, `octagon-alert`, `info`, `chevron-right`, `chevron-down`, the filled dot and the dashed circle.
- Code home: feature `reports` [06 §2.2]. `components/report-preview-header.tsx`, `report-state-banner.tsx`, `report-stat-cards.tsx`, `report-brand-head.tsx`, `report-sheet-tabs.tsx`, `report-sheet-table.tsx`, `report-sheet-cell.tsx` (one typed cell from kit parts), `report-notes-sheet.tsx`, `report-note.tsx`, `report-decision-actions.tsx` (G2-Q1), with E6's `report-download-button.tsx` and G1's `report-state-pill.tsx`. `services/reports-service.ts` (`get`, `file`) and `report-sheets-service.ts` (`page`), each with `.mock.ts` and `.http.ts`. `store/report-store.ts` and `report-sheet-store.ts` in the workspace's registry [06 §6.3]; `hooks/use-report.ts`, `use-report-sheet.ts`; G1's `lib/report-labels.ts`. O9 is `reports`'; O5 is `worklist`'s and O7 `approvals`', so how G2 reaches them joins 06 Q20 [06 §2.2]. Copy in `reports` [06 §12].

## 6. Data

Days are `YYYY-MM-DD` in the workspace zone and instants UTC, shown in the zone [06 §12]. Figures use tabular numerals with units; a missing value is "—" with its reason, never 0 [components · Table].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Report | `{ id, title, kind, period, scope, recipient_list, status, built_at, sent_at, failure, approver_label, approval, data_changed_after_sending, run_id, load_id, health_score, cells, partial, counts, branding, sheets }` | — | the header, banners and stat cards | `GET /v1/workspaces/{ws}/reports/{reportId}` [04 §4]; the fields D1 and E6 read, the rest **inferred** [02 · N16] | `features/reports/mocks/reports.fixtures.ts` · `reportsFixtures.latestDaily` (D1's and E6's) |
| Title, kind, period, scope, recipients | as G1 §6 | — | the crumb and `h1` "Daily KPI report · 17 Nov"; the meta line of 4.1, the period with its year | the same | `latestDaily` |
| Status, times | as G1 §6, with `built_at` (RFC 3339) | — | the pill beside the title, the banner (section 8); "built 06:44", "built 16 Nov · 06:44" before today | the same (`built_at` **inferred**) | `latestDaily` (built 03:44, sent 04:00 UTC); `.built`, `.heldForApproval`, `.sendFailed`, `.dataChanged`, `.generating`, `.buildFailed`, `.rejected`, `.noRecipients` |
| Approval | `{ id, status, decision, requested_at, waiting_for_you, decided_by_name, decided_at, reason_label, allowed_actions }` or null | — | the waiting banner; the decided line | → `approval` (**inferred**, as D4's note [D4 §6]; subject `report` [07 §11]) | `.heldForApproval` (waiting since 06:52, as D1) |
| Data health | `health_score` 0 to 100 or null; `cells { reported, expected }` | points of 100; cells | "92" "of 100"; "956 of 956 cells reported" | → `health_score` [PLAN · Functionality map]; `cells` (**inferred** [PLAN · Reply format]) | `latestDaily` (92; 956 of 956) |
| Counts | `{ issues, critical, major, minor, approved_notes, pending_notes, episodes, episode_cells }` | issues; notes; episodes; cells | the stat cards; a zero part of a line is left out (as E6) | → `counts`: `issues`, `approved_notes`, `pending_notes` as E6; the rest **inferred** | `latestDaily` (31; 4, 11, 16; 9, 6; 2, 32) |
| Partial mark | as G1 §6, with `load_id` | files; days | the strip (section 8) | → `partial` [06 §6.4] | `reportsFixtures.partial` (3 of 4 files; 717 of 956 cells) |
| Branding | `{ display_name, logo_url }`, as the report was built | — | `BrandMark`; with no logo, the name alone | → `branding` (**inferred**: `delivery.branding` holds the name and logo [07b · 1], and a report keeps what it was sent with); `logo_url` is a same-origin path through the forwarder, since the browser calls no other origin [06 §16; ADR 0005] (**inferred**) | `latestDaily` ("Sample Telecom", B3's operator, with a small placeholder logo made in the fixture; no media is downloaded); `reportsFixtures.noLogo` |
| Sheets | array `{ id, kind, title, row_count }`; `kind` is `kpi`, `episodes`, `notes` or `data_health` | rows | the tabs, in the API's order | → `sheets` (**inferred**) | `latestDaily` (the nine sheets of 4.1) |
| Sheet page | `{ columns: [{ key, label, type, align }], rows: [{ id, issue_id, cells }], total, next_cursor }`; for `notes`, `{ notes, total, next_cursor }` | rows | 4.2; the footer "Showing {n} of {total} rows" | `GET …/reports/{reportId}/sheets/{sheetId}?limit=50&cursor=` (**inferred**; G2-Q5) | `features/reports/mocks/report-sheets.fixtures.ts` · `reportSheetsFixtures.psCellChange17Nov`, `.episodes17Nov`, `.notes17Nov`, `.dataHealth17Nov` (117 rows), `.empty` |
| Cell types | `rank`; `cell { name, sub }`; `text`; `figure { value, unit, missing_reason }`; `versus { value, normal, unit, missing_reason }`; `count { value, noun }`; `cause { family, confidence_word, confidence_pct }` or `not_enough_data`; `severity`; `note { state }`, one of `approved`, `pending_review`, `none_minor`, `none_not_enough_data`; `days { from, to }`, `to` null while open | the column's unit | the forms of 4.2 through `lib/format` [06 §12]; the confidence word from the API [02 · I9]; impact as a count with its noun, never the score [02 · N14] | each column's `type` (**inferred**) | as above |
| Note | `{ issue_id, cell_name, kpi_name, state, body, fallback, number_check { matched, total }, data_used, not_checked }`; `body` in D4's segments, `{ text }` or `{ figure: { text, fact_id } }` | figures | 4.3 | the notes sheet's page (**inferred**; drafts "with their number-check results" come with the report [DID · Endpoints]) | `reportSheetsFixtures.notes17Nov` (15 notes; NR_0412_2's text as D4's) |
| File | a file, `xlsx` or `pdf`; a PDF is light unless asked | — | a download | `GET …/reports/{reportId}/file?format=` [04 §4] (the parameter **inferred**, as D1 and E6) | `reportsFixtures.files` |
| Me | zone, capabilities, flags | — | gates; the zone | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager, Asia/Riyadh), `.engineerNoApprovals`, `.viewer`, `.mvpRelease` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.approvalAlreadyDecided` |

- `reportSheetsFixtures.psCellChange17Nov` holds E6's issues on PSCell change success, NR_0412_2 first: "51.5% vs 74.5%", "4,812 failed", "Transport · High · 82%", Critical, Approved. The run's 31 issues split across the six KPI sheets, the other five from faker on the fixed seed; the KPI names and the split are proposed. The reports feature keeps its own copy of E6's values, since features never import each other [P39]. Times hold together on the fixture clock `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh).
- Scenarios: default; empty, `reportsFixtures.noIssues` with `reportSheetsFixtures.empty`; partial, `reportsFixtures.partial`; slow; error (503 on the report, or on one sheet through a per-feature override); no permission (403). Stale does not apply (section 8). Set in the test: every status, the decisions, `?sheet=` and `?figure=`.
- Live updates [06 §6.5; 07 §8]: the report store follows `report.ready` and `report.sent` for its ID, `approval.decided` for its approval's ID, `job.progress` with resource `report` for its build or send job (**inferred**; batch 5.6), and `reset`; the page keeps its data on screen while it refetches [06 §6.4]. A sent sheet does not change, so sheet pages reload only after `report.ready` (inferred).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Download Excel | Primary "Download Excel" | Fetches the file through the reports service and saves it, as E6 does; the button shows its loading form | `reports.read` | none | Toast "Excel downloaded · Daily KPI report · 17 Nov" | Alert toast "Couldn't download the Excel file." with the cause line and "Retry". Disabled while the report is built, "The report is still being built.", and after a failed build, "This report couldn't be built." |
| Export a PDF | Secondary "Export PDF" | Opens O9 with PDF chosen and Light set [02 · I10], as E6 does (E6-Q1) | `reports.read` | O9 | O9's | O9's; disabled as above |
| Switch sheet | A tab; the arrow keys move between tabs | Shows the sheet and loads its first page once; sets `?sheet=`, replacing the history entry (inferred) | `reports.read` | none | The sheet shows | The sheet's error state |
| Show more rows | Tertiary sm in the footer | Loads the next 50 rows with the cursor; long sheets virtualise [06 §10] | `reports.read` | none | Rows join at the foot; focus stays; announced "Showing {n} of {total} rows" | Alert toast "Couldn't load more rows" with "Retry"; the rows shown stay |
| Open a figure's source | A `FigureLink` in a note | Sets `?figure=<factId>`; O5 opens | `reports.read` [06b · O5] | none | O5 opens | O5's spec |
| Open an issue | A cell name with an issue; "Open the issue" in a note | Opens D4 [06b · D4] | `issues.read` | none | D4 opens | Plain text when not allowed |
| Approve (G2-Q1 b) | Primary sm "Approve" in the waiting banner | Posts E7's decision, `approved`, with an `Idempotency-Key` made once per click [07 §11; E7 §6]; the report reloads and goes out | `approve` in `allowed_actions` | none: an internal list [02 · S4] | Toast "Report approved · Daily KPI report · 17 Nov" with "Open approvals" | As E7: alert toast "Couldn't approve the report. The request timed out." with "Retry" and the same key; 409: status toast "Already decided: the report for 17 Nov. The page is up to date." and a reload |
| Reject (G2-Q1 b) | Tertiary sm "Reject" in the waiting banner | Opens O7 (section 9) | `reject` in `allowed_actions` | O7 is the form | O7's | O7's |
| Open approvals (G2-Q1 a) | Tertiary sm in the waiting banner | Opens E7 | `approvals.read` | none | E7 opens | Hidden when not allowed |
| Open data health; Open the analysis; Open the processing queue | The partial strip; the changed and build-failed banners; the delivery-failed banner | E4 for `load_id`; E6 for `run_id`; F4 (inferred: a send that fails three times waits there with its retry [ARCH · When things go wrong; INV · F4]) | `loads.read`; `analyses.read`; `jobs.read` | none | The page opens | Hidden when not allowed, or with no load or run (as D1) |
| Retry | A part's error | Reloads that part only | as the part | none | The part fills | The error stays, with its reference |

While a decision is pending, its button shows its loading form and the other is disabled. A disabled action stays focusable and shows its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | sent; every read answers | Crumbs "Reports / Daily KPI report · 17 Nov". Title "Daily KPI report · 17 Nov" with the success pill `circle-check` "Sent 07:00". Meta as 4.1. Buttons "Export PDF", "Download Excel". Cards: "Data health", "92", "of 100", "956 of 956 cells reported"; "Issues in it", "31", "4 critical · 11 major · 16 minor"; "Notes", "15", "9 approved · 6 pending review"; "Episodes", "2", "32 cells folded into 2 rows". Brand head "Sample Telecom", "Times in Asia/Riyadh · UTC+03:00". Tabs as 4.1; the first sheet's headers "#", "Cell", "Now vs normal", "Impact", "Likely cause", "Severity", "Note"; footer "Showing 9 of 9 rows" | default |
| Built, not sent | `built`, with recipients | Neutral pill `clock` "Not sent yet" (as E6); the meta as default | `reportsFixtures.built` |
| Ready | `built`, with no recipients | Success pill `circle-check` "Ready" [INV · G1]; meta "On demand · 17 Nov 2026 · 12 cells · built 08:05 · no recipients" | `.noRecipients` |
| Waiting for approval | `waiting_for_approval` [02 · N1] | Neutral pill `clock` "Waiting for review". `WaitingForApproval` banner: "**Waiting for the assigned reviewer since 06:52.** Nothing goes to the Optimisation team until it is approved." When it waits for the person: "**Waiting for you since 06:52.** Nothing goes to the Optimisation team until you approve it." G2-Q1 (b) adds primary sm "Approve" and tertiary sm "Reject", and "Download Excel" turns secondary; (a) adds tertiary sm "Open approvals" | `.heldForApproval` |
| Decided | the approval was rejected or expired | Rejected: neutral pill `circle-x` "Rejected", and under the meta "Rejected by {name} at {time} · {reason}. Nothing was sent." (as D4's decided line). Expired: neutral pill `clock` "Expired", and "No one approved it before it expired. Nothing was sent." (proposed, as E7) | `.rejected` |
| Delivery failed | `failed`, stage `delivery` | Critical pill `circle-x` "Not sent". Critical banner: "**Couldn't send the report.** The email service didn't accept it." (1C, emails: the reason is the API's; outbound mail goes through the sender interface [07 §12], so it is never "Mailbox disconnected") · "Delivery failed at 07:05." · tertiary sm "Open the processing queue" | `.sendFailed` |
| Data changed after sending | `data_changed_after_sending` | Warning banner: "**Data changed after sending.** A corrected file replaced rows this report used. The figures here are as sent." with tertiary sm "Open the analysis" [03 §5; ARCH · When things go wrong] | `.dataChanged` |
| Generating | `generating` | Neutral pill `clock` "Generating". Info banner: "**This report is being built.** It shows here when it's ready." No cards, frame or sheets; the downloads are disabled with their reason; the page reloads on `report.ready` | `.generating` |
| Build failed | `failed`, stage `build` | Critical pill `circle-x` "Build failed". Critical banner: "**This report couldn't be built.** No analysis for 9 Nov: a file couldn't be read." with tertiary sm "Open the analysis"; no cards or sheets; the downloads are disabled. A report that couldn't be built at its time sends nothing to its list, and this banner says why; O3 shows the same reason, and no second email goes when a late file arrives (1C, emails, P111) | `.buildFailed` |
| Partial data | `partial` | `PartialData` strip under the header: "**Partial data.** 3 of 4 files loaded for 17 Nov; the ranking may change." with tertiary sm "Open data health" (as D1 and E6). For a longer period: "**Partial data.** 2 of 7 days had missing files; the ranking may change." (proposed), with no link | partial |
| Not enough data | a row with no likely cause | The outline pill with the dashed circle "Not enough data" in Likely cause, and "No note written" in Note [board E6] | default (NR_0107_2) |
| Note states | each row's `note.state` | "Approved": success pill `circle-check`. "Pending review": neutral pill `clock` [02 · N1]. "No note written": outline pill. "Minor issues get no note": a 13/20 Mist line (P62) [board E6] | default |
| Loading | first load | No copy. The header (12, 24, 12 and two 40 blocks); four stat cards (12, 24, 12); the brand head (a 40 block beside two lines); the tab row; eight rows of 48; `aria-busy="true"` on each part | slow |
| Loading a sheet | a tab whose first page is not loaded | Eight skeleton rows in the panel, `aria-busy="true"`; the rest stays | slow |
| Empty sheet | a sheet with no rows | The Cards board's form, with no button since nothing fills it: "No issues on PSCell change success" · "All 956 cells stayed within their normal range on 17 Nov."; "No network-wide episodes" · "No drop on 17 Nov was shared across cells."; "No notes in this report" · "Notes are written for critical and major issues only." (P62); "Nothing flagged" · "Every expected cell reported, with no missing values." | empty |
| No issues | the report has none | Stat lines "None found", "None written", "None found"; the sheets as Empty sheet | empty |
| Error, page | the report fails: time-out, network, 5xx | In main, ErrorState: "Couldn't load this report" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" | error |
| Error, sheet | a sheet's page fails | In the panel: "Couldn't load this sheet" · the cause line · "Nothing was lost." · "Retry"; the header, cards and tabs keep working | error, for the sheet |
| Not found; no permission | 404; no `reports.read`, or 403 | A9 in place; A8 in place [06 §3.3] | set in the test; no permission |
| Rate limited | 429 | A read: the error form with "Too many requests. Try again in {seconds} seconds."; a download or a decision: an alert toast with the same line | `problemFixtures.rateLimited` |
| Success | a download; a decision | The toasts of section 7; after a decision the report reloads into its new state | default |
| Not applicable | Stale; Validation; Offline | A report records what was sent, so its age is its period: the stale scenario returns the default, and G1 shows the stale banner. O7 and O9 hold the forms; offline is the field app's [06 §9] | stale behaves as default |

## 9. Overlays and emails

| Overlay | Trigger | Opens | Passed | On close |
| --- | --- | --- | --- | --- |
| O9 Export | "Export PDF" | A dialog over G2, as O9's spec sets | the report ID; format PDF; theme Light [02 · I10, S9] | Focus returns to "Export PDF"; the page does not change |
| O5 Figure source | A `FigureLink`; `?figure=` in the address | Over G2, as O5's spec sets | the fact ID | The parameter goes; focus returns to the figure. An address holding `?figure=` opens O5 over the loaded page |
| O7 Reject with reason (G2-Q1 b) | "Reject" in the waiting banner | A dialog over G2, as O7's spec sets | the approval ID, the subject type `report` and the label | Rejected: the report reloads into Decided and focus moves to the `h1`. Cancelled: focus returns to "Reject" |

- The frame's O1 to O4 and O14 (C1). O4's help (proposed): "The report as it was sent: one sheet per KPI, the episodes, the notes and data health, with the operator's name and logo. Download it as Excel, or export a PDF."
- Emails: G2 sends none. M4's link opens G2; signed out, sign-in comes first and returns [06b · Emails; 06 §3.4]. A held report that is approved goes out through its decision job, as M4 for a scheduled report (inferred, as E7 §9).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | 4.1. Four stat cards a row from 1304, else three, as E6. KPI sheets scroll sideways in their frame below 1298, by 16 at 1280 [05 §6.2]. Padding 28 [02 · DS4] |
| Laptop, 1024 to 1279 | Icon rail, padding 24. Four stat cards from 1120, else three; KPI sheets scroll in their frame below 1114 |
| Tablet, 768 to 1023 | No rail, padding 24. Three stat cards from 800, else two. The tab row scrolls sideways and keeps the selected tab in view, as E7's; sheets scroll in their frame; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16. The header's buttons wrap under the meta line at full width, stacked, primary last; banner links wrap under their text. Two stat cards a row from 528, else one. The brand head stacks. The tab row as on tablets. A sheet keeps its table form and scrolls sideways in its frame, so it reads as it was sent, unlike lists, whose rows become cards. Notes reflow as blocks; "Show more rows" is full width |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger. G2 draws no chart.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page | Arrival | The template's fade with the 8 px rise, `--dur-panel` [C1] | Fade |
| Tabs, buttons | Select, hover, press | Colour at `--dur-fast`; the tab's underline moves at once, as E7's | The same |
| A sheet, more rows | A change | Rows appear in place; the frame's height changes at once | The same |
| Download | Waiting for the file | The button's icon spins (`animate-spinner`) | Still icon |
| O9, O5, O7 | Open, close | Scale 0.98 to 1 with a fade over the plain scrim, `--dur-panel` | Fade |
| Toasts; tooltips | Show, hide | Slide at `--dur-panel`; fade at `--dur-menu` | Fade; instant |
| Skeleton | Loading | The pulse, 1.6 s | Still |

Pills, counts and banners change without motion.

## 12. Accessibility

- **Structure.** `main` holds the `h1`, the report's title; the document title is "{title} · CellScribe", set once the report loads. The stat cards are a list named "Summary". The report frame is a `section` named "Report sheets". The logo is decorative (`alt=""`), since the name sits beside it.
- **Tabs** (Radix): a `tablist` named "Sheets"; each tab has `aria-controls`; the arrow keys, Home and End move and select; the panel is a `tabpanel` labelled by its tab.
- **Tables.** A visually hidden caption repeats the sheet's title; headers are `th scope="col"`; "#" reads "Rank"; a missing value reads "No value: {reason}"; a cause reads "Transport, confidence high, 82%". While a frame overflows, it is focusable (`tabindex="0"`), `role="region"`, named "{sheet} sheet" (as D1-Q3).
- **Notes.** Each is an `article` labelled by its head. A `FigureLink` is named "{figure}, open its source", with `aria-haspopup="dialog"` (as D4).
- **Times.** The meta line and the banners' times carry the zone in their accessible names, "06:52, Asia/Riyadh"; the brand head's hint names it in words.
- **Never colour alone.** Severity, note states, failures and the partial strip each carry an icon and a word [05 §3.3].
- **Keyboard order.** Crumbs; "Export PDF", "Download Excel"; the banners' actions; the tabs; the sheet frame and each row's links, or each note's figures and "Open the issue"; "Show more rows". Stat cards are not focusable.
- **Live region.** One polite `role="status"` for rows loaded and downloads; a live change of state is announced once: "Report sent at 07:00.", "Report ready.", "Report couldn't be built." Toasts are `role="status"`, failures `role="alert"`.
- **Focus, contrast, surfaces.** `focus-visible:focus-ring` on every control; AA in Midnight and Daylight; cards and the frame turn solid under reduced transparency or solid surfaces (P43).
- **Reflow.** At 320 wide only a sheet's frame scrolls sideways, which WCAG 1.4.10 allows for data tables.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The crumbs, title, pill, meta line and four stat cards show the report; Reports is current | "G2 shows the report's header, state and summary" |
| 2 | One tab per sheet in the API's order; `?sheet=` selects one; an unknown value falls back to the first, replacing the history entry | "G2 switches sheets through the address" |
| 3 | Cells follow their type: tabular figures with units, the normal in Mist, a dash with its reason, impact as a count, severity and note states as icon and word (N1); a row with an issue links to D4 | "G2 draws each cell type as the report was sent" |
| 4 | At 1280 and 390 a wide sheet scrolls inside its focusable, named frame, and the page never scrolls sideways | Playwright: "G2 scrolls a wide sheet inside its frame" |
| 5 | "Show more rows" sends the cursor, appends and announces | "G2 loads more rows with the cursor" |
| 6 | A note's figure sets `?figure=` and opens O5; closing removes it and restores focus; an address with `?figure=` opens O5 on load | Playwright: "G2 opens the figure source from a note" |
| 7 | The brand head shows the logo and name, or the name alone; no V2 branding part renders | "G2 shows the operator's name and logo" |
| 8 | "Download Excel" downloads with its toast, and a failure gives the alert with Retry; "Export PDF" opens O9 with PDF and Light; both are disabled with their reason while generating or after a failed build | "G2 downloads Excel and exports a PDF" |
| 9 | Each state of section 8 from built to build failed shows its pill, banner and link; the waiting banner names who and since when | "G2 shows each send state" |
| 10 | Under G2-Q1 (b), Approve and Reject show only with `allowed_actions`; Approve sends one decision with an `Idempotency-Key`; 409 gives its toast and a reload; Reject opens O7. Under (a), "Open approvals" opens E7 | "G2 decides on a held report" |
| 11 | Partial data shows the strip with "Open data health" to E4 | "G2 marks partial data" |
| 12 | `report.sent` updates the pill and banner without a reload; `report.ready` replaces the generating state; each is announced once | "G2 follows live report events" |
| 13 | One failing sheet shows its error while the rest works; a failing report shows the page error; 404 shows A9, 403 A8, 429 its line | "G2 keeps working when one sheet fails" |
| 14 | Each empty sheet and a report with no issues show their copy | "G2 shows its empty sheets" |
| 15 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "G2 at the test widths" |
| 16 | No serious or critical axe violation in both themes, in default, waiting, empty, error and with O9 open | Playwright: "G2 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §2):**

- **G2-Q3 · P65 (F5, G2):** approved: F5's timeline 'stopped' step, and G2's `BrandMark` with a 160 px logo width cap.

**For the architect (02b §2):**

**Settled by ADR 0010 (20 Nov 2026):**

- **G2-Q5 · ADR 0010:** (a); the structured report is stored once at build, immutable and schema-versioned; Excel, PDF and the preview render from it; the preview is paged at 500 rows. The send job re-renders and checks the approved hash.
- **G1-Q1 · ADR 0010:** one `status` (`generating`, `built`, `waiting_for_approval`, `sent`, `failed`) with `failure { stage, at, reason }`; see G1.

**For a later step:**

- **G2-Q2 · What a KPI sheet holds** (backlog B14). No source lists its rows or columns; the sample workbook would. The fixtures use the issues on that KPI, ranked by impact, with E6's columns. The web draws the API's columns, so the delivery module can follow the pilot's workbook without a web change.
- **G2-Q6 · Contract (step 2.5):** `?sheet=` and `?from=approvals` join 06b's G2 row; the sheet read and its cell types; `branding.logo_url` through the forwarder; `approval`, `built_at`, `cells` and `counts` on the report; the events for a failed build or send.
- **G2-Q7 · J20 (H to J group):** its "preview a report" reuses `BrandMark` and may open G2 of the latest report.

**Settled in the group review (main thread, 20 Nov 2026):**

- **G2-Q1 · Deciding on a held report from G2:** a held report can be approved or rejected on G2 by the person it waits for, since E7's Review opens it there.
- **G2-Q4 · Building a failed report again:** no rebuild action in the MVP.

**Built in batch 3.5** (27 Nov 2026):

- Sheets come from `GET reports/{reportId}/sheets/{sheetId}`, with their items in `data` (P229); the tab is in `?sheet=`.
- G2-Q1: Approve and Reject wait for a shared decision service; G2 shows "Open approvals" (P232).
- The brand header's logo path is not in the contract yet (P230).

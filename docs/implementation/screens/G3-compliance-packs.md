# G3 · Compliance packs

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | G3 · Compliance packs [INV · G3] |
| Route | `/w/[workspaceId]/compliance-packs`, route group `(app)`, inside the app frame (C1); rail area Reports (inferred: no rail item of its own [06b · Rail areas]). Query: `?pack=` selects one [06b · G3]; `?kpi=` selects the KPI of the cells table (proposed, G3-Q9) |
| Release | V1, flag `compliance_packs`. With the flag off the route gives A9 and E7 lists no packs [06b · Flags; 02 · P25] |
| Label | confirmed [INV · G3]. The pack's endpoints, states and fields are **inferred** (section 6); the layout is proposed |
| Can see it | `compliance_packs.read`: Readers, that is workspace admin, manager, reviewer, engineer and viewer [07b · 4] |
| Can act on it | Edit the cover note and send the pack for approval: `compliance_packs.edit` (engineer, manager) [07b · 4]; sending for approval has no capability of its own (G3-Q3). Approve or reject: `approvals.decide.compliance_pack` (manager) [07b · 4; 07 §11], when the pack's `allowed_actions` hold it [F3]. An author may approve their own pack [02 · P33]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It composes three designed patterns:

- **Detail and evidence · D4 Issue analysis** [patterns · D4]: a main column of cards and the Note card with "Number check", "Data used" and "Not checked", edited in place [D4 · 4.3].
- **List and queue · E7 Approvals** [patterns · E7]: the side card form for the list of packs, and the waiting and decided banners.
- **Tables** [board tables]: the KPI and cell tables, with "Cell rules" for a missing value.

Boards: `reference/extracted/boards/d4-issue-analysis.html`, `e7-approvals.html`, `f5-reply-review.html` (Draft reply card, accent border), `tables.html`, `cards.html` (Not enough data). Screenshots: `reference/screenshots/d4-issue-analysis--midnight.png`, `e7-approvals--midnight.png`, `f5-reply-review--midnight.png`, `tables--midnight.png`. The header with breadcrumbs follows E6 [patterns · E6].

## 3. Purpose, entry points and exits

Show a regulator pack, which is the regulator's KPIs against their thresholds and the cells pulling each average down, with its cover note, so an engineer can edit the note and send the pack for the manager's approval, and the manager can decide [INV · G3; ARCH · Other flows].

- **Entry points.** G1 (a pack's row); H1's "Open a compliance pack"; E7's Review on a compliance pack, with `?pack=`; M8 when a pack waits [06b · G3, Emails]; the address typed.
- **Exits.** The crumb "Reports" opens G1; a cell opens D5 when `web_workspace` is on; "Reject" opens O7; "Approve and send" opens O6 (G3-Q4). E7 holds the approval too [06b · E7].

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart. Page header with breadcrumbs, as E6: "Reports" › "Compliance packs" (current); title "Compliance packs"; the Mist line "Regulator figures against their thresholds, with a cover note for a manager to approve". No header action.

Body, a row that wraps, gap 20, aligned to the top [patterns · E7]:

1. **Packs card** (`aside`), `flex: 1 1 300px`, padding 18 × 20, gap 10: the title "Packs"; one row per pack, a link (500) with the period in Mist 12/16 and a small state pill at the end; the selected row has `aria-current`; footer small tertiary "Show more packs". When the body wraps it sits above the main column.
2. **Main column**, `flex: 2 1 600px`, a stack, gap 16:
   - **Banner slot**: waiting, rejected, sent, failed, stale.
   - **Pack card**: the pack's label (600) with its state pill; Mist meta "Week 46 · 10 to 16 Nov 2026 · 12 tables · built 06:45"; a `dl` with "To" and "Approver".
   - **Regulator KPIs card**: the title, a table (columns below), then a Mist 12/16 line "Outage hours count against availability and stay out of other rates." [DID · Aggregation rules].
   - **Cells card**: the title "Cells pulling the average down", a SegmentedControl of the pack's KPIs, a table, and a footer "Showing 10 of 37" with a small tertiary "Show more cells".
   - **Cover note card**, accent border as the Draft reply card [board f5-reply-review]: the title "Cover note"; the text; "Number check 5 of 5"; the "Data used" and "Not checked" lines; the actions row.

| KPI table column | Content | Alignment |
| --- | --- | --- |
| KPI | The KPI's name (500) | start; padding 20 |
| Threshold | "≥ 99.0%" or "≤ 1.0%", the direction from the catalogue | end, tabular |
| Result | "98.4%"; a dash with its reason when missing | end, tabular |
| Gap | "−0.6 points", or "+0.3 points" | end, tabular |
| Status | A pill (section 8) | start |

| Cells table column | Content | Alignment |
| --- | --- | --- |
| Rank | "1" | end, tabular |
| Cell | The name, a link to D5 when `web_workspace` is on, else plain text | start |
| Result | The cell's value for the KPI, with its unit | end, tabular |
| Pulls the average down by | "0.12 points" | end, tabular |

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader (crumbs), Breadcrumbs, Card (accent border), SegmentedControl, Table (frame, sticky header, `num` cells), Pill (success, critical, neutral, outline, "Not enough data" form), Button (primary; secondary; tertiary sm), Textarea, Field, Banner (info, success, warning, critical), StaleBanner, ViewOnlyBanner, Link, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton` and `Gate` [06 §8]. O6, O7 are overlays with their own specs. No new component. The cover note editor is D4's note editor, which joins the gallery review at step 2.3 (D4-Q10).
- Code home, feature `reports` [06 §2.2]: `components/compliance-packs-page.tsx`, `pack-list-card.tsx`, `pack-summary-card.tsx`, `pack-kpi-table.tsx`, `pack-cells-card.tsx`, `cover-note-card.tsx`, `pack-state-pill.tsx`; `services/compliance-packs-service.ts` with `.mock.ts` and `.http.ts`; `store/compliance-packs-store.ts` in the workspace registry [06 §6.3], read for E7's pack rows through the approvals store; `hooks/`; `lib/pack-query.ts`. The approval itself uses E7's `approvals` services. Copy in `reports`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Packs | page of packs | — | newest first, 20 a page (proposed) | `GET /v1/workspaces/{ws}/reports?kind=compliance_pack&limit=20&cursor=` [DID · Endpoints: `GET /reports`]; the `kind` filter is **inferred** (`delivery.report` carries its own `kind` [04b]) | `features/reports/mocks/compliance-packs.fixtures.ts` · `compliancePacksFixtures.list` (4 packs: week 46 waiting, week 45 and 44 sent, one draft) |
| Pack | `id`, `label`, `period { from, to }`, `built_at`, `table_count`, `state`, `recipients[]`, `approval { id, approver_label, requested_at, decided_by, decided_at, reason_label }`, `content_hash` | — | the Pack card | `GET /v1/workspaces/{ws}/reports/{id}` [DID · Endpoints]; the fields are **inferred** | `compliancePacksFixtures.waiting` ("Week 46 · availability and call drops for the regulator", 12 tables, built 06:45, waiting since 08:25, "A manager") |
| `state` | enum `generating`, `draft`, `waiting`, `sent`, `rejected`, `expired`, `failed` | — | the state pill | `state` (**inferred**: G1's ready, generating, failed [INV · G1] plus the approval's `pending`, `decided`, `expired` [04b]; G3-Q3) | one fixture per state: `.draft`, `.waiting`, `.sent`, `.rejected`, `.expired`, `.generating`, `.failed` |
| `period` | two dates `YYYY-MM-DD`, cut in the workspace zone | — | "10 to 16 Nov 2026" | `period` [04b · `delivery.report`] | `.waiting` |
| KPIs | `{ slot, name, unit, direction, threshold, result, gap, status }[]`; `status` is `meets`, `below`, `not_enough_data`; `result` and `gap` may be null with a `reason` | the KPI's unit; gap in points | "≥ 99.0%", "98.4%", "−0.6 points"; one decimal (proposed); a dash with its reason, never 0 | `kpis[]` of the pack (**inferred**); thresholds from `kpi.definition` [DID · Table catalogue; GET /kpis: "Catalogue and thresholds"], G3-Q1 | Cell availability ≥ 99.0%, 98.4%, below; Call drop rate ≤ 1.0%, 0.7%, meets; Handover success rate ≥ 98.0%, dash "Too few days of data in the period", not enough data (values proposed) |
| Cells | page of `{ rank, cell_id, name, value, drag }` | KPI unit; points | "NR_0388_1", "97.1%", "0.12 points" | `GET /v1/workspaces/{ws}/reports/{id}/cells?kpi=&limit=10&cursor=` (**inferred**; the measure `drag`, G3-Q5) | `compliancePacksFixtures.cells` (37 cells for availability; the top three "NR_0388_1", "NR_0415_1", "NR_0233_1") |
| Cover note | `note_id`, `text`, `written_by` (`model` or person), `number_check { passed, total, held_back }`, `data_used`, `not_checked`, `version` | figures | the text as given; "Number check 5 of 5"; "1 figure held back" | in the pack (**inferred**: the cover note passes the number checker [ARCH · Other flows]); edit `PATCH /v1/workspaces/{ws}/notes/{noteId}` with `If-Match` [DID · Endpoints; D4] | `compliancePacksFixtures.waiting`; `.figureHeld` |
| Recipients | `{ kind: list or person, label, count }[]` | people | "To: Regulator desk" | `recipients[]` (**inferred**; where they come from, G3-Q4) | "Regulator desk" |
| Approval | `approver_label`, `requested_at`, `decided_by { id, name }`, `reason_label` | — | "Waiting for A manager · since 08:25"; "Approved by {name}" | the pack's `approval` [07b · workflow.approval] | `.waiting`, `.sent`, `.rejected` |
| `allowed_actions` | string[]: `edit`, `submit`, `approve`, `reject` | — | each button, or its disabled form with the reason | the pack [F3; 07 §11] | per fixture; `.approveNotAllowed` |
| Submit | — | — | — | `POST /v1/workspaces/{ws}/reports/{id}/approval` with `Idempotency-Key`, 202 (**inferred**; G3-Q3) | `compliancePacksFixtures.submitAccepted` |
| Decision | — | — | — | `POST /v1/workspaces/{ws}/approvals/{approvalId}/decision` with `{ "decision", "content_hash" }`, and from O7 the reason; `Idempotency-Key` [07 §11; E7] | `.decideAccepted` |
| Stale mark | `{ last_arrival_at, usual_at }` or null | — | the stale banner | the response's `stale` [06 §6.4; 02 · N17] | `.listStale` |
| Time zone | IANA zone | — | "Times in Asia/Riyadh · UTC+03:00" in the Pack card's tooltip (P59) | `GET /v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` |
| Session | capabilities, flags | — | actions; the whole page | `GET /v1/me` | `meFixtures.twoWorkspaces` (Manager), `.engineerNoApprovals`, `.viewer` (proposed), `.v1Release` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.approvalAlreadyDecided` (409), `.contentChanged` (412) |

- **Query.** `?pack=` holds a pack ID; absent, the newest pack that waits for approval, else the newest (inferred). An unknown ID shows the not-found state in the main column. `?kpi=` holds a KPI slot; absent, the first KPI below its threshold, else the first KPI (proposed). Defaults are left out of the address [06 §10].
- **Live updates.** The store follows `approval.requested`, `approval.decided`, `report.ready`, `report.sent` and `reset` for the open pack and the list [07 §8; 06 §6.5].
- **Mocks.** A mock submit moves the pack to Waiting and raises `approval.requested`; a mock decision moves it to Sent or Rejected, raises `approval.decided`, and E7 and the rail count agree [06 §7].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Select a pack | A row of the Packs card | Sets `?pack=`, replacing the history entry (inferred) | `compliance_packs.read` | none | The main column shows the pack | Its own error state |
| Select a KPI | The SegmentedControl of the Cells card | Sets `?kpi=` and loads the first 10 cells | `compliance_packs.read` | none | The table shows | The card shows the error state |
| Show more cells | Small tertiary in the footer | Loads the next 10 | `compliance_packs.read` | none | Rows join the end; focus stays | Alert toast "Couldn't load more cells" with "Retry" |
| Open a cell | The cell's name | Opens D5, with `?from=pack` (inferred) | `cells.read`; flag `web_workspace` | none | D5 opens | Plain text when the flag is off |
| Edit the cover note | Secondary "Edit the cover note" | The note becomes a Textarea in place; focus moves into it (D4's editor) | `compliance_packs.edit`, and `edit` in `allowed_actions` (states Draft and Rejected, inferred) | none | — | Disabled with its reason, such as "The pack is waiting for approval. Editing needs a new approval." |
| Save the cover note | Primary "Save the cover note" | `PATCH …/notes/{noteId}` with `If-Match`; the text, "Edited by you" and the number check update; the pack's `content_hash` changes | as above | none | Toast "Cover note saved"; the new check is announced | Critical banner in the editor "Couldn't save the cover note" with the cause line; the text is kept. 412: "**This note changed since you opened it.** Your text is kept; check the latest version, then save again." 422: under the field |
| Cancel the edit | Secondary "Cancel" | Back to the note; leaving with changes raises the unsaved-changes guard [06 §10] | — | none | Focus returns to "Edit the cover note" | — |
| Send for approval | Primary "Send for approval" in Draft | `POST …/reports/{id}/approval`; the pack becomes Waiting and the approver gets M8 [07 §11] | `compliance_packs.edit`, and `submit` allowed | none: nothing leaves the company yet | Toast "Sent for approval · {label}" with "View in approvals" (E7) | Alert toast "Couldn't send the pack for approval. The request timed out." with "Retry", the same `Idempotency-Key`. 409: status toast "This pack already waits for approval. The page is up to date." |
| Approve and send | Primary "Approve and send" in Waiting, for the approver | Opens O6 (G3-Q4); on confirm, posts the decision with the `content_hash`; the decision job sends the pack | `approvals.decide.compliance_pack`, and `approve` allowed | O6 | Toast "Compliance pack approved · {label}" with "View in approvals" | E7's decision failures: alert toast "Couldn't approve {object}. The request timed out." with "Retry"; 403 "You don't have access to decide {object}."; 429 "Too many requests. Try again in {seconds} seconds."; 409 status toast "Already decided: {object}. The page is up to date." |
| Reject | Tertiary "Reject" in Waiting | Opens O7 for the pack | `approvals.decide.compliance_pack`, and `reject` allowed | O7 is the form | O7's spec; the pack shows Rejected | O7's spec |
| Refresh | Small secondary "Refresh" in the stale banner | Reads the list and the pack again | `compliance_packs.read` | none | The data updates | The error state |
| Retry | "Retry" in an error state | Reloads that part | as the part | none | The part fills | The error stays, with its reference |

- A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus, from `required_roles` for a missing capability [06 §8]. When `allowed_actions` lacks an action it is hidden.
- While a request is pending its button shows its loading form and the other actions are disabled, so one click sends one request.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | packs loaded, a pack selected | Crumbs "Reports" › "Compliance packs". Title "Compliance packs". Packs card "Packs", rows such as "Week 46 · availability and call drops for the regulator" with "10 to 16 Nov 2026". Pack card "Week 46 · availability and call drops for the regulator", "Week 46 · 10 to 16 Nov 2026 · 12 tables · built 06:45", "To" "Regulator desk", "Approver" "A manager". KPI card "Regulator KPIs", headers "KPI" · "Threshold" · "Result" · "Gap" · "Status". Cells card "Cells pulling the average down", headers "Rank" · "Cell" · "Result" · "Pulls the average down by", footer "{count, plural, one {Showing # of # cell} other {Showing # of # cells}}" · "Show more cells". Cover note card "Cover note", "Written by CellScribe", "Number check 5 of 5", "Data used", "Not checked" | default |
| KPI status | per row | "Meets the threshold": success pill, circle with a check. "Below the threshold": critical pill, circle with a cross. "Not enough data": the outline pill [board cards]; its Result and Gap are "—" with the reason in a tooltip and the cell's accessible name, such as "Too few days of data in the period" | default |
| Pack states | the pill in the list and the Pack card | "Generating" neutral, clock. "Draft" outline. "Waiting for approval" warning, clock. "Sent" success, check. "Rejected" critical, cross. "Expired" outline. "Failed" critical, cross | `.generating`, `.draft`, `.waiting`, `.sent`, `.rejected`, `.expired`, `.failed` |
| Waiting for approval | state `waiting` | Info banner: "**Waiting for {approver_label}** since {time}. Nothing leaves CellScribe until they approve." The Cover note's "Edit the cover note" is disabled. For the approver: "Approve and send", "Reject" | `.waiting` |
| Draft | state `draft` | Info banner: "**This pack is a draft.** Check the figures and the cover note, then send it for approval." "Send for approval" | `.draft` |
| Rejected | state `rejected` | Warning banner: "**{name} rejected this pack** · {reason_label}. Edit the cover note, then send it for approval again." | `.rejected` |
| Sent | state `sent` | Success banner: "**Sent on {date} at {time}** to {recipients}, approved by {name}." No editing or decision buttons | `.sent` |
| Expired | state `expired` | Warning banner: "**Nobody decided before this pack expired.** Send it for approval again." | `.expired` |
| Generating | state `generating` | Info banner: "CellScribe is building this pack." The cards show skeletons; no actions | `.generating` |
| Failed | state `failed` | Critical banner (`role="alert"`): "**This pack couldn't be built.** Reference {traceId}." | `.failed` |
| Number check | figures held back from the cover note | Warning banner above the note: "**Number check:** {matched} of {total} figures match the source rows. Held back: {figure}; the source rows say {source_value}." "Send for approval" and "Approve and send" are disabled with the reason "A figure doesn't match its source rows." (as D4, P61) | `.figureHeld` |
| Not enough data | a KPI's status | The row of "KPI status" above; the pack goes on, and the cover note says what is missing (the model writes it; the checker holds it to the facts) | `.waiting` |
| Partial data | fewer files than expected for the period | Warning banner: "**This pack uses {received} of {expected} files.** The figures may change when the last file arrives." [DID · States] | partial |
| Stale | the API marks the data stale | StaleBanner: "**Stale data.** Last file {date} · {time}, usual time {time}; the report will be late." [board dialogs-and-feedback; 02 · N17] | stale |
| Loading | first load | Crumbs and title render; the Packs card with four 38-high rows; the main column's four cards in skeleton (title and 40-high rows, a 120-high note block); `aria-busy="true"` | slow |
| Empty | no pack exists | "No compliance packs yet" · "A pack appears when a manager or the regulator asks for compliance figures by email." · small secondary "Open reports" (G1) | empty |
| Error | the list, the pack or the cells fail | In the part: critical icon, "Couldn't load the compliance packs" (or "…this pack", "…the cells") · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The Cells card fails alone while the rest works | error |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Not found | `?pack=` unknown, or 404 | In the main column: "That pack no longer exists" · "Choose another pack from the list." | `problemFixtures.notFound` |
| View only | no edit and no decide capability | ViewOnlyBanner: "**View only.** Ask your admin for a role that can edit or approve compliance packs." [05 §11] | the Viewer preset |
| Changed | 412 on a decision | Warning banner: "**This pack changed since you opened it.** The page shows the latest; review it before you decide." | `problemFixtures.contentChanged` |
| No permission | no `compliance_packs.read`, or 403 | A8 in place [06 §3.3] | no permission |
| Flag off | `compliance_packs` off | A9 [06 §8] | release MVP |
| Validation | the editor | Empty text: "Write the cover note before you save it." Others from the API under the field | after Edit |
| Success | a save, a submit or a decision | The toasts of section 7 | default, then the action |
| Not applicable | Offline | Offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- **O6 Confirm external send** [INV · O6]: opened by "Approve and send" (G3-Q4). It shows the recipients, the cover note exactly as it will arrive, the attachments, and a clear note that it leaves the company. Nothing is sent until it confirms. On cancel, focus returns to "Approve and send".
- **O7 Reject with reason** [INV · O7]: opened by "Reject", passed the approval ID, the type `compliance_pack` and the label. On success the pack shows Rejected and focus moves to the banner (`tabindex="-1"`); on cancel focus returns to "Reject".
- The frame's O1 to O4 and O14 [C1].
- **Emails.** "Send for approval" leads the API to send M8 to the approver [07 §11; INV · M8]. After approval the decision job sends the pack: as an M6 reply in the requester's thread when the request came by email [INV · M6; ARCH · Other flows]; for a pack with no email behind it, no source names the email (G3-Q6). A rejection sends nothing to the regulator.
- O4's help for this page (proposed): "A compliance pack lists the regulator's KPIs against their thresholds and the cells pulling each average down. Edit the cover note, then send the pack for approval. Nothing leaves CellScribe until a manager approves."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the Packs card at the start and the main column beside it (they need 956 inside) |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. At 1024 (912 inside) the Packs card wraps above the main column at full width; its rows show five, then "Show more packs". Tables scroll sideways in their frames |
| Tablet, 768 to 1023 | Menu sheet; one column; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. The Packs card first, then the main column. Tables become cards as the Tables board draws them (padding 12 × 14, gap 6): a KPI card shows the name (600) with its status pill at the end, then "Threshold ≥ 99.0% · result 98.4% · gap −0.6 points"; a cell card shows "1 · NR_0388_1" with "97.1%" at the end, then "Pulls the average down by 0.12 points". The SegmentedControl scrolls sideways in its track. The note's buttons stack at full width, the primary first |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The frame's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Choosing a pack | The main column swaps without motion | The same |
| Segments, buttons | Colour at `--dur-fast` | The same |
| Note editor | Opens and closes in place without motion | The same |
| Banners and pills | Appear and swap without motion | The same |
| Busy button | The icon spins (`animate-spinner`) | Still icon |
| O6, O7 | The dialog preset: scale 0.98 to 1 with a fade over the scrim | Fade |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Skeleton | The export's pulse | Still |

## 12. Accessibility

- `h1` "Compliance packs"; document title "Compliance packs · CellScribe". The Packs card is a `nav` named "Packs", a list of links with `aria-current="page"` on the selected one. The main column is a `region` named by the pack's label.
- Tables have visually hidden captions: "Regulator KPIs against their thresholds" and "Cells pulling the average down"; headers are `th scope="col"`. Status is icon and word; a gap's sign is a word in its accessible name ("0.6 points below the threshold") [MP 6.11]. A dash carries its reason in its cell's accessible name.
- The SegmentedControl is `role="group"` named "KPI", each button `aria-pressed`.
- The note keeps D4's pattern: "Number check 5 of 5" is text; "Data used" and "Not checked" are a description list; the editor takes focus on open and Escape does nothing in it, so no text is lost.
- Live region: one polite `role="status"`. After a save: the new check, "Number check 5 of 5". After a submit or a decision: "{object} sent for approval." or "{object} approved." Someone else's decision is announced: "{name} approved this pack." A failure uses `role="alert"`.
- Focus: after a save or cancel, to "Edit the cover note"; after a submit or a decision, to the state banner (`tabindex="-1"`); after a reject, as O7's spec. Names keep the visible label first: "Approve and send the compliance pack for week 46". Keyboard order: crumbs, the packs, the KPI control, the table links, the note's buttons. `--focus-ring` on each.
- The zone is named in a tooltip on the Pack card's time line and in its accessible name (P59).
- AA in Midnight and Daylight; cards turn solid under reduced transparency or solid surfaces (P43). At 320 wide the cards reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The Packs card lists packs newest first with their period and state; `?pack=` selects one and restores it on reload; an unknown ID shows "That pack no longer exists" | "G3 selects a pack through the URL" |
| 2 | The KPI table shows each KPI's threshold, result, gap and status; a missing result is a dash with its reason, never 0 | "G3 shows each KPI against its threshold" |
| 3 | A pack below its threshold is marked with the critical pill, icon and word | "G3 marks a KPI below its threshold" |
| 4 | The Cells card lists the cells pulling the selected KPI down, 10 at a time, and "Show more cells" appends | "G3 pages through the cells" |
| 5 | The cover note shows its number check, Data used and Not checked; a held-back figure disables Send for approval and Approve and send with the reason | "G3 blocks a note with a held-back figure" |
| 6 | Edit opens the editor in place; Save sends `PATCH` with `If-Match`; a 412 keeps the text and shows its banner | "G3 edits the cover note and keeps the text on a conflict" |
| 7 | In Draft, Send for approval sends one `POST` with an `Idempotency-Key`; the pack becomes Waiting, edit is disabled with its reason, and E7 lists the pack | Playwright: "G3 sends a pack for approval" |
| 8 | For the approver, Approve and send opens O6 and sends nothing until it confirms; Reject opens O7 | Playwright: "G3 approves a pack through O6" and "G3 rejects a pack with a reason" |
| 9 | 409, 412, 403 and 429 on a decision give the copy of section 7 and 8 | "G3 handles a failed decision" |
| 10 | Each pack state shows its pill and banner | "G3 shows each pack state" |
| 11 | `approval.decided` and `report.sent` update the open pack and the list without a reload, and announce the change once | "G3 follows live approval events" |
| 12 | Without `compliance_packs` the route gives A9; without `compliance_packs.read`, A8; a viewer sees edit and decide disabled with their reasons | "G3 is hidden with its flag off" and Playwright: "G3 shows Access denied without compliance_packs.read" |
| 13 | Empty, error (the Cells card alone), rate limited, stale and partial show their copy | "G3 shows its empty and error states" |
| 14 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the tables are cards | Playwright: "G3 at the test widths" |
| 15 | No serious or critical axe violation in both themes at 1440 and 390, default, waiting, editing and with O6 open | Playwright: "G3 passes accessibility checks in both themes" |

**Before the V1 build:** G3 is V1, so none of these blocks the MVP. Q3, Q4 and Q5 are the architect's.

- **G3-Q1 · Where the regulator thresholds live** (user). The sources give the threshold example (99% availability) and a catalogue with thresholds, but no screen sets a regulator's. (a) The pack uses `kpi.definition` thresholds, set in J6 and `PATCH /kpis/{slot}`. (b) A pack has its own thresholds per regulator and period. Recommendation: (a), so one source holds every threshold; (b) when a workspace answers to more than one regulator.
- **G3-Q2 · Making a pack by hand** (user). G3 has no create action; packs come from the email agent's regulator request [ARCH · Other flows]. (a) Only the agent builds a pack. (b) O10 builds one for a period. Recommendation: (a) for the first V1 release, since the inventory gives G3 no create action.
- **G3-Q3 · Pack states, submit and its capability** (architect). The states of section 6, the submit endpoint and the capability for it are inferred. (a) The states as written; `compliance_packs.edit` also lets a person send for approval; `POST …/reports/{id}/approval`. (b) A separate `compliance_packs.submit`. Recommendation: (a), recorded in 07b with delivery.
- **G3-Q4 · O6 and the recipients** (architect). O6 lists F5 and E7 as its openers, and 06b's O6 row lists only external replies [06b · O6]. (a) G3 and E7 open O6 for a pack, and the pack's recipients come from the request's sender or a recipient list (J11). (b) A pack approved in E7 or G3 sends without O6. Recommendation: (a), since a pack leaves the company [skill rule]; 06b's O6 row then gains `compliance_pack` and G3.
- **G3-Q5 · "Pulling the average down"** (architect). No source defines the measure. (a) Each cell's contribution to the group's average, in points, worked out in code from the aggregation rules, with outage hours counted for availability. (b) The cell's distance from the threshold. Recommendation: (a): it shows what moves the average the regulator reads.
- **G3-Q6 · How a pack with no email is sent** (user). M6 replies in a thread; M4 sends scheduled reports to recipient lists [INV · M4, M6]. (a) A pack with no email behind it goes by M4 to the pack's recipient list. (b) Only email-requested packs exist (G3-Q2 (a)). Recommendation: (b) with G3-Q2 (a).
- **G3-Q7 · Viewing the whole pack** (user). The card shows two tables of the pack's 12. (a) G2 shows any pack, linked from the Pack card as "Open the full pack". (b) A download from `GET /reports/{id}/file`. Recommendation: (a); G2's spec then lists packs.
- **G3-Q8 · Deciding on G3 or only in E7** (user). 06b lists the decide capability on G3. (a) The approver decides on either page. (b) G3 only sends for approval; E7 decides. Recommendation: (a): M8 links the manager here.
- **G3-Q9 · Contract and routes** (later step). `?kpi=` on G3 and `?from=pack` on D5 join 06b; the pack's fields, the cells endpoint, and whether H1's "Open a compliance pack" and G1's row pass `?pack=`.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).

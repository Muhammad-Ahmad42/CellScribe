# E7 · Approvals

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | E7 · Approvals [INV · E7] |
| Route | `/w/[workspaceId]/approvals`, route group `(app)`, inside the app frame (C1); rail area Approvals with its count, bottom-bar item 2 [06b · E7, Rail areas]. Query: `?tab=waiting-for-others` or `?tab=decided-today` (absent: Waiting for you); `?type=` one chip of Waiting for you [06b · E7; patterns · E7] |
| Release | MVP (no flag): notes, replies and complaint replies [INV · E7]; held reports and recipient-list changes, which 07 §11 and 06b add (inferred) [02 · N12]. V1: external replies and O6, flag `external_sends`; compliance packs, `compliance_packs`; P1 tickets, `p1_tickets`. V2: change drafts, `change_proposals` [06b · E7, Flags; 02 · N2] |
| Label | confirmed [INV · E7; board e7-approvals]. Parts carry their own labels below |
| Can see it | `approvals.read`: by default Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4]. A care agent sees the approvals of their assigned complaints only, by the module's query (ADR 0010; E7-Q4) |
| Can act on it | Each item's `allowed_actions` decides [F3; 07 §11], over `notes.approve` (RV, MG [P3]); `approvals.decide.reply` (RV, MG); `approvals.decide.complaint_reply` (the approver named in J10, who may hold CA, RV or MG; MG when nobody is named [P40]); `approvals.decide.report` (RV, MG); `approvals.decide.recipient_list_change` (WA, never its author [P33]); V1 `approvals.decide.external_reply` and `approvals.decide.compliance_pack` (MG), `approvals.decide.ticket` (RV); V2 `approvals.decide.change_draft` (RV) [07b · 4]. An author may approve their own item except a recipient-list change, and the API says so per item [02 · P33]. Review needs the view capability of the item's page (4.2). The web never compares roles [0009 · C13] |

## 2. Reference

- One of the six designed screens: it matches its captures at 1440 in both themes within 0.1 %, in four states [MP 3; 05 §14; 02 · P13].
- Boards: `reference/extracted/boards/e7-approvals.html`, `e7-approvals--waiting-for-others.html`, `e7-approvals--decided-today.html`, `e7-approvals--reject-dialog.html`.
- Screenshots at 1440 × 1040: `reference/screenshots/e7-approvals--midnight.png`, `e7-approvals--daylight.png`, `e7-approvals--midnight--waiting-for-others.png`, `e7-approvals--daylight--waiting-for-others.png`, `e7-approvals--midnight--decided-today.png`, `e7-approvals--daylight--decided-today.png`, `e7-approvals--midnight--reject-dialog.png`, `e7-approvals--daylight--reject-dialog.png`.
- Measurements: `reference/extracted/measurements.json`, key `e7-approvals`. Pattern "List and queue · E7 Approvals" [patterns], the model for every list and queue.
- Built with the release set to V1 [02 · P25]; captured at V1 with `field` and `manager_pages` off (C1-5), the Demo data badge masked (06 Q17), against the set without design notes (backlog B3), whose corrections are P58 and P69 (the Advise banner). Design notes, never built [02 · S3]: the "V1" and "V2" tags; the banner's last sentence, "Acting on its own with approval arrives in V1." The V2 rows need `change_proposals` on in the capture (E7-Q6).
- **What the MVP hides** [02 · P25]: the External reply and Compliance pack cards and their chips; the P1 ticket and Change draft rows of Waiting for others; the side card's rows for external replies, compliance packs, P1 tickets and network changes; O6. The API returns none of these with their flags off [F4]. With the fixtures, the tabs read "Waiting for you · 1", "Waiting for others · 3", "Decided today · 4", and the chips "All types", "Notes · 1", "Replies · 0", "Complaint replies · 0".
- Departures from the board: notes name the assigned reviewer, not engineer (P3); the reference set of B3 uses the same words (approved, P58). The board's Advise banner, "it drafts and you decide", is corrected (approved, P69): routine internal replies go out on their own, so B3's set carries the new words (section 8). The zone is named in a tooltip and the accessible name (approved, P59). The board's "Waiting" column is cut off at 1440, settled (D1-Q3).

## 3. Purpose, entry points and exits

Show everything waiting for the signed-in person's approval, with who must approve and why, so they can review, approve or reject it with a reason; and show what waits for others and what was decided today [INV · E7].

- **Entry:** the rail's Approvals and its count [C1]; D1's "Open approvals" and its rows; O3's approvals [INV · O3]; M8 when the item has no page of its own [06b · Emails]; the crumb "Approvals" on F5 and D14 [board F5; D14 spec].
- **Exits:** each item's page through Review or its title (4.2), where editing happens: E7 holds no editor, so "edit" of the inventory's actions is reached through Review [INV · E7; board e7-approvals]; O7; O6 in V1.

## 4. Layout

### 4.1 Measured at 1440 (Midnight, default)

Inside C1: main at (250, 65), 1180 × 702, padding 24 × 28 × 40, regions 20 apart; page 1440 × 1040 [patterns · shell; measurements].

| Region | Rule [patterns · E7; 05b §7.3] | Measured | Kit and utilities |
| --- | --- | --- | --- |
| Page header, plain | Title and line (gap 2) at the start; the outline Pill "Email agent level: Advise" with `mail` at the end; aligned to the bottom | 1124 × 50 at (278, 89); text 414 × 50; pill 176 × 24 at (1226, 115) | `PageHeader`; line `text-secondary text-text-muted`; Pill `outline` |
| Body | Flex row that wraps, gap 20, aligned to the top | 1124 × 568 at y 159 | `flex flex-wrap items-start gap-page-region` |
| List column | `flex: 2 1 600px`, a stack, gap 16: the Tabs, then the panel | 736 × 568 at x 278 | `grow-2 basis-detail-main min-w-0 flex flex-col gap-4` |
| Tabs | Three tabs, 40 high, on a bottom hairline | 736 × 40 at y 159 | `Tabs` |
| Panel, Waiting for you | A stack, gap 12: the chip row (wraps, gap 8, chips 32), then one card per item | chips at y 215; cards 736 × 148 at y 259, 419 and 579 (worked out from the column's 568) | `gap-3`; `flex flex-wrap gap-2` |
| Item card | Card that wraps, centred, gap 14 × 20, padding 16 × 18 (4.2) | at 1440 the actions wrap to a second row, at the end | `flex flex-wrap items-center gap-y-approval-item-row gap-x-approval-item-column py-4 px-card-compact-inline` |
| Panels with tables | A Table in its frame, at least 680 wide, scrolling sideways; first and last cells padded 18; no chip row | frame at y 215; head row 36; rows 48 | `Table`; `min-w-approval-table`; `ps-card-compact-inline`, `pe-card-compact-inline` |
| Side card | `aside` Card, `flex: 1 1 300px`, padding 18 × 20, gap 10: head (title, then a 12/16 Mist line, gap 2), the rule rows, a compact info Banner | 368 × 468 at (1034, 159) | `grow basis-split-side py-card-block px-card-inline gap-card-tight`; `RuleRow`; Banner `info` compact `py-banner-compact px-3` |
| Reject dialog | O7 over the page: glass Dialog, at most 460 wide, centred over the plain scrim | 460 wide from x 490 [board e7-approvals--reject-dialog] | O7's spec; `max-w-dialog-form` |

### 4.2 The item card and the item types [board e7-approvals]

- IconTile 40 (`size-icon-tile`, `bg-icon-tile`, `text-primary-text`), the type's icon at 20.
- Text block (`grow basis-approval-text min-w-0 gap-1`): the label row (the type word in `text-label` Mist; for a note, its severity as a small Pill, gap 8); the title, a link at 600 14/20 with no underline as drawn (an underline on hover, proposed); the meta line in `text-secondary` Mist, tabular.
- "Why it waits" (`grow-0 shrink basis-approval-why gap-stack-text text-secondary`): the label in `text-label` Mist, then the reason.
- Actions (`ms-auto flex flex-wrap gap-2`): secondary small "Review"; primary small "Approve", or "Approve and send" for a reply of any kind; tertiary small "Reject".

| Type | Word · chip | Icon (proposed, mapped at step 2.2) | Object in names and messages | Review opens, with `?from=approvals` (inferred, as D14 reads it) | Its view |
| --- | --- | --- | --- | --- | --- |
| `note` | Note · Notes | `activity` (drawn) | the note on {label} | D4, the note's issue | `issues.read` |
| `reply` | Reply · Replies | `mail` | the reply to {label} | F5 | `replies.read` |
| `complaint_reply` | Complaint reply · Complaint replies | `message-square` | the complaint reply for {label} | F5 | `replies.read` |
| `external_reply` (V1) | External reply · External replies | `send` (drawn) | the external reply to {label} | F5 | `replies.read` |
| `report` | Report · Reports | `file-text` | the report for {label} | G2 | `reports.read` |
| `compliance_pack` (V1) | Compliance pack · Compliance packs | `shield-check` (drawn) | the compliance pack for {label} | G3 with `?pack=` | `compliance_packs.read` |
| `ticket` (V1) | P1 ticket · P1 tickets | `ticket` | the P1 ticket for {label} | F3 | `agent_runs.read` |
| `change_draft` (V2) | Change draft · Change drafts | `arrow-left-right` | the change draft for {label} | D14 | `change_proposals.read` |
| `recipient_list_change` | List change · List changes | `users` | the change to {label} | J11 with `?change=` | `recipient_lists.read` |

The targets are M8's, so a person reaches the same page from the email and from E7 [06b · Emails, M8].

### 4.3 The tables and the side card

- **Waiting for others:** Item ("{Type} · {label}" at 500, a `text-meta` sub-line under it: Mist, or `warning` for held-back figures), Waiting for, Why (Mist), Waiting (`num`). Rows do not link, as drawn.
- **Decided today:** Item (500), Decision (Pill: success with `circle-check`, or neutral with `circle-x` or `clock`), By, At (`num`).
- **Side card:** "Who approves what" · "Set by your workspace admin"; one RuleRow per row the API returns [02 · N3]: the item type at the start, the approver at the end in Mist, right-aligned, wrapping; then the info Banner on the agent level.
- MVP: the same regions with one card, three table rows and three rule rows (section 2).

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Tabs, Chip, Card, IconTile and RuleRow (P14), Pill (outline; small critical, warning, neutral; success, neutral), Button (secondary, primary and tertiary, small), Table, Banner (info compact, warning), ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton` and `Gate` [06 §8]. O7 and O6 are overlays with their own specs. No new component.
- Code home, feature `approvals` [06 §2.2]: `components/approval-tabs.tsx`, `approval-type-chips.tsx`, `approval-item-card.tsx`, `waiting-for-others-table.tsx`, `decided-today-table.tsx`, `approval-rules-card.tsx`, and D1's `waiting-for-you-card.tsx`; `services/approvals-service.ts` and `approval-rules-service.ts` (each with `.mock.ts` and `.http.ts`); `store/approvals-store.ts`, one per workspace in the registry, shared by E7, D1's card and C1's count [06 §6.3]; `hooks/`; `lib/approval-types.ts`, the table of 4.2. The waiting-time formatter goes to `lib/format` [06 §12]. Copy namespace `approvals`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Waiting for you | page of approvals | — | cards in the API's order, oldest first (inferred from the board) | `GET /v1/workspaces/{ws}/approvals?limit=50&type=` [07 §11; DID · Endpoints]; `next_cursor` [DID · Conventions] | `features/approvals/mocks/approvals.fixtures.ts` · `approvalsFixtures.waitingForYou` (the board's three); `.waitingForYouLong` (80 items, faker on the shared fixed seed) |
| Waiting for others | page of approvals | — | table rows in the API's order (E7-Q9) | the same with `view=waiting_for_others` (**inferred**) | `.waitingForOthers` (the board's five) |
| Decided today | page of approvals | — | rows newest first; "today" from 00:00 in the workspace zone (inferred) | the same with `view=decided_today` (**inferred**) | `.decidedToday` (the board's four) |
| `id`, `subject_type` | uuid; enum of 4.2 | — | type word, icon, chip, object | each item [07b · workflow.approval; 02 · N12] | as drawn |
| `title`, `label` | display text | — | the card's title; "{Type} · {label}" in tables and on D1 | each item (**inferred**: display text from the module that owns the subject, in the request's locale, as `required_roles` is [0009 · C13]; E7-Q2) | "NR_0412_2 · PSCell change success fell to 51.5%" · "NR_0412_2"; "Regulator desk · weekly availability, North region" · "regulator desk"; "Week 46 · availability and call drops for the regulator" · "week 46" |
| `severity` | enum `critical`, `major`, `minor`; notes only | — | small Pill, icon and word [02 · S11] | each item (inferred) | Critical |
| `number_check` | `passed`, `total`, `held_back`: integers | figures | "Number check 5 of 5"; "1 figure held back" (ICU plural) in `warning` | each item (inferred) [03 §9] | 5 of 5; 6 of 6; NR_0388_1 holds 1 back |
| `detail`, `built_at` | display text; RFC 3339 | — | "12 tables · built 06:45"; the tables' sub-line | each item (inferred) | "12 tables", 03:45 UTC; "Customer details masked", "Episode R-12", "23 cells affected", "From the capacity note" |
| `requested_at` | RFC 3339 | — | "waiting 2 h" on cards, "2 h" in tables and on D1: under 60 minutes "{m} min" (at least 1), under 24 hours "{h} h" in whole hours, rounded down, else "{d} d" (proposed); tabular | each item [04b · workflow.approval] | 06:40, 08:00 and 08:25 local against the fixture clock (D1-Q5) |
| `why` | display text | — | "Why it waits", and the Why column | each item (**inferred**, the rule that holds the item [02 · N3, S4]; E7-Q2) | "Notes on critical issues: the assigned reviewer approves" (P58); "External replies: a manager approves"; "Compliance packs: a manager approves before release" |
| `approver_label` | display text | — | the "Waiting for" column | each item (**inferred**; the people or group J10 names [02 · N3]; E7-Q3) | "Care lead", "RAN optimisation", "Transport team", "NOC duty manager", "Change board" |
| `allowed_actions` | string[]: `approve`, `reject` | — | shows each action, or its disabled form with the reason | each item [F3; 07 §11] | both on every fixture item; `.approveNotAllowed` |
| `target` | a navigation ID and its params | — | Review and the title (4.2) | each item (inferred, as B5's `steps[].target`) | note → D4 with its `issueId`; external reply → F5 with its `replyId`; compliance pack → G3 `?pack=` |
| `content_hash` | string | — | sent back with the decision (E7-Q5) | each item [07b · workflow.approval] | every item |
| Decision | `decision` `approved`, `edited`, `rejected`; `status` `pending`, `decided`, `expired`; `decided_by` (`id`, `name`); `decided_at`; `reason_label`; `sent_at` | — | the Pill (section 8); By: the name, or "You" when the ID is the signed-in user's (inferred); At "08:02" | Decided today rows [07b · workflow.approval]; `reason_label` and `sent_at` inferred | as drawn: "Transport team" 08:02 and 07:58; "You" 07:41, sent; "RAN optimisation" 07:20, "cause is wrong" (E7-Q8) |
| Summary | `waiting_for_you`, `waiting_for_others`, `decided_today`; `by_type[]` of `subject_type` and `count` | items | "Waiting for you · 3"; chips "Notes · 1", a zero kept, one chip per type listed, in the API's order | `GET /v1/workspaces/{ws}/approvals/summary` (**inferred**; one number with C1's count, E7-Q7) | `approvalsFixtures.summary` (3, 5, 4; notes 1, replies 0, complaint replies 0, external replies 1, compliance packs 1) |
| Agent level | enum `observe`, `advise`, `act_with_approval` (V1) | — | the header Pill and the Banner (section 8) | `GET /v1/workspaces/{ws}/approvals/rules` (**inferred**; composed by the API from agent and workflow settings, as B5's read is) | `features/approvals/mocks/approval-rules.fixtures.ts` · `approvalRulesFixtures.northRegion` (advise) |
| Rule rows | `label`, display text; `approver_label`, display text or null | — | RuleRow: the label, then the approver, or "Sent on their own" when null | the same (inferred, E7-Q2) | the board's seven rows, the notes row reading "Assigned reviewer" (P3); `.reviewerFirst`, `.nobodyNamed` ("A manager" for complaint replies [P40]), `.observe` |
| Session | the user's `id`; time zone; capabilities; flags | — | "You"; times; the view-only banner; hidden types | `/v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager), `.engineerNoApprovals`, `.viewer` (proposed), `.mvpRelease` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, and new `.approvalAlreadyDecided` (409), `.contentChanged` (412) |

- **Write.** `POST /v1/workspaces/{ws}/approvals/{id}/decision` with `{ "decision": "approved", "content_hash" }`, or from O7 `"rejected"` with the reason and a note, and an `Idempotency-Key` made once per click [07 §11; 06 §6.4]. The content hash is inferred, as D14 sends it (E7-Q5). 409 `/problems/approval-already-decided` means another person decided first [07 §11].
- **Mocks.** A mock write changes the in-memory copy: the item leaves Waiting for you, joins Decided today with "You" and the clock's time, the summary follows, and `approval.decided` is raised, so the rail, D1 and the tabs agree [06 §7]. The mock drops every item, chip and rule row whose type's flag is off, as the API does [F4]; C1's `waitingCount` (3) is the V1 figure and reads 1 at MVP.
- **Live updates.** The store follows `approval.requested`, `approval.decided` and `reset`, refetching the open tab and the summary in place [07 §8; 06 §6.5].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Switch tab | A tab; arrow keys move between tabs | Shows the panel; sets `?tab=` and drops `?type=`, replacing the history entry (inferred) | `approvals.read` | none | the panel shows | its own error state |
| Filter by type | A chip on Waiting for you | One chip at a time; "All types" clears `?type=` [06b · E7] | `approvals.read` | none | the list narrows; the chip is pressed | — |
| Review | Secondary "Review", or the title | Opens the item's page (4.2) | that page's view capability | none | the page opens | Disabled with its reason; the title is then plain text |
| Approve | Primary "Approve" | Posts the decision; the card leaves; the item joins Decided today | `approve` in `allowed_actions` | none | Toast "{Type} approved · {label}" with "View {note, report, pack, ticket, draft, list}", such as "Note approved · NR_0412_2" and "View note" | Section 8 |
| Approve and send | Primary "Approve and send" on a reply, complaint reply or (V1) external reply | As Approve; the decision job then sends the reply (M6) [07 §11; S4] | `approve` | none for an internal reply; O6 for an external reply (V1, `external_sends`) [INV · O6] | Toast "Reply approved · {label}", or "Complaint reply approved · …", with "View reply" | Section 8; with O6, its spec |
| Reject | Tertiary "Reject" | Opens O7 for the item (section 9) | `reject` in `allowed_actions` | O7 is the form | O7's spec | O7's spec |
| Show more | Tertiary small "Show more" under the last card or row, while `next_cursor` holds | Loads the next 50 (proposed) | `approvals.read` | none | items join the end; focus stays | ErrorState "Couldn't load more approvals" with "Retry" |
| Retry | An error state's "Retry" | Reloads that part | as the part | none | the part fills | the error stays, with its reference |

- While a decision is pending its button shows its loading form and the card's other buttons are disabled, so one click sends one request.
- A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus: from `required_roles` for a missing capability, otherwise the API's reason, whose place is fixed at step 2.5, as B5 has it [06 §8; 07 §5].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the reads answer | Title "Approvals". Line "Nothing here leaves CellScribe until the named person approves it". Pill "Email agent level: Advise". Tabs "Waiting for you · 3", "Waiting for others · 5", "Decided today · 4". Chips "All types", "Notes · 1", "Replies · 0", "Complaint replies · 0", "External replies · 1", "Compliance packs · 1". Cards: "Note" with "Critical", "NR_0412_2 · PSCell change success fell to 51.5%", "Number check 5 of 5 · waiting 2 h", "Why it waits", "Notes on critical issues: the assigned reviewer approves"; "External reply", "Regulator desk · weekly availability, North region", "Number check 6 of 6 · waiting 40 min", "External replies: a manager approves", "Approve and send"; "Compliance pack", "Week 46 · availability and call drops for the regulator", "12 tables · built 06:45 · waiting 15 min", "Compliance packs: a manager approves before release"; buttons "Review", "Approve", "Reject". Side card "Who approves what", "Set by your workspace admin"; "Routine internal replies" · "Sent on their own"; "Notes on critical and major issues" · "Assigned reviewer"; "Complaint replies" · "Care lead"; "External replies" · "A manager"; "Compliance packs" · "A manager"; "P1 tickets" · "NOC duty manager"; "Network changes" · "Change board"; Banner "The email agent is on **Advise**: routine internal replies go out on their own; the rest wait for the named approver." [board e7-approvals, with the banner corrected, approved P69; P3] | default |
| Waiting for others | its tab | Columns "Item", "Waiting for", "Why", "Waiting"; rows "Complaint reply · Sector 7, Riverside" ("Customer details masked"), "Care lead", "Complaint replies: the care lead approves", "1 h"; "Note · NR_0388_1 RRC setup" ("1 figure held back"), "RAN optimisation", "Notes on major issues: the assigned reviewer", "2 h"; "Note · NR_0415_1 DL throughput" ("Episode R-12"), "Transport team", "Notes on critical issues: the assigned reviewer", "2 h"; "P1 ticket · ring R-12 transport" ("23 cells affected"), "NOC duty manager", "P1 tickets: a named approver", "30 min"; "Change draft · NR_0291_3 load balancing" ("From the capacity note"), "Change board", "Network changes: the change board", "20 min" [board e7-approvals--waiting-for-others] | default, `?tab=waiting-for-others` |
| Decided today | its tab | Columns "Item", "Decision", "By", "At". Pills "Approved", "Approved and sent", "Edited and approved", "Edited and sent", "Rejected · {reason}", "Expired"; an expired row's By is "—" with the Tooltip "No one decided before it expired" (proposed). Rows as drawn: "Note · NR_0412_1 PSCell change", "Approved", "Transport team", "08:02"; "Note · NR_0413_3 SgNB addition", "Approved", "Transport team", "07:58"; "Reply · South region analysis request", "Approved and sent", "You", "07:41"; "Note · NR_0233_1 call setup", "Rejected · cause is wrong", "RAN optimisation", "07:20" [board e7-approvals--decided-today] | default, `?tab=decided-today` |
| Agent level | the rules' `autonomy` | Pill "Email agent level: Observe", "…: Advise", "…: Act with approval" (V1). Banner: "The email agent is on **Observe**: it sorts and logs each email and sends no replies." · "… on **Advise**: routine internal replies go out on their own; the rest wait for the named approver." (approved, P69; the board's "it drafts and you decide" is corrected) · "… on **Act with approval**: it opens tickets and sends external replies once the named approver agrees." [PLAN · Autonomy] (proposed) | `approvalRulesFixtures.observe`, `.northRegion`, `.actWithApproval` |
| Waiting for approval | every pending item | Who: the "Waiting for" column, or the tab itself for the person; why: "Why it waits"; since when: "waiting 2 h" [INV · States] | default |
| Loading | first load | Tab labels with a 16-wide Skeleton for each count; five chip-shaped Skeletons; three cards in skeleton (a 40 tile, 12, 20 and 12-high lines, a 240 block, three 32-high button blocks); the side card's title, seven 38-high rows and a 60-high block; `aria-busy="true"` | slow |
| Error | the list or the summary fails | In the panel: ErrorState "Couldn't load approvals", the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost.", "Reference {traceId}", "Retry". The side card alone: "Couldn't load who approves what", the same lines and "Retry" | error; the side card alone through a test fixture |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Empty | a panel has nothing | Waiting for you: "Nothing waits for you" · "When a note, reply or pack needs your approval, it appears here." · "Show waiting for others". Filtered: "No {chip, lower case} wait for you" · "Choose All types to see everything waiting." · "Show all types". Waiting for others: "Nothing waits for anyone else" · "Items waiting for other approvers appear here." Decided today: "Nothing decided today" · "Approvals and rejections from today appear here." [05 §11] | empty; a zero chip |
| Number check | figures held back on a note or reply | Card meta "Number check 4 of 5 · 1 figure held back · waiting 2 h"; table sub-line "1 figure held back", both in `warning` with the text, never colour alone. Not enough data itself shows on the item's page (D4, F5) [INV · E] | default (NR_0388_1) |
| View only | the person holds no decide capability | ViewOnlyBanner above the tabs: "**View only.** Ask your admin for a role that can approve." [05 §11] | the Viewer or Engineer preset |
| No permission | no `approvals.read`, or 403 on the list | A8 in place [06 §3.3] | no permission |
| Action not allowed | `approve` or `reject` missing | The button disabled, with its reason on hover and focus, such as "Managers approve compliance packs" from `required_roles` | `approvalsFixtures.approveNotAllowed` |
| Decision failed | the write fails | Alert toast "Couldn't approve {object}. The request timed out." with "Retry", the same `Idempotency-Key`. 403: "You don't have access to decide {object}."; `/v1/me` refreshes and the button turns disabled. A withheld action answers 403 with its own problem type, `/problems/figure-held`, `/problems/author-cannot-approve`, `/problems/assigned-elsewhere` or `/problems/approval-superseded` (batch 5.5), and the item reloads with the reason from `withheld_actions`; 409 comes before them, since a decided item has no actions left. 429: "Too many requests. Try again in {seconds} seconds." | error, then Approve |
| Already decided | 409 | Status toast "Already decided: {object}. The list is up to date."; the tab and the summary reload | `problemFixtures.approvalAlreadyDecided` |
| Gone | 404 | Status toast "{Object} no longer exists. The list is up to date." | `problemFixtures.notFound` |
| Changed | 412, if E7-Q5 (a) | Warning Banner above the list: "**This item changed since you opened it.** The list shows the latest; review it before you decide." | `problemFixtures.contentChanged` |
| Success | a decision recorded | The toast of section 7; the item shows in Decided today; the rail count falls [C1] | default, then Approve |
| Not applicable | Partial data, Stale, Validation, Offline | E7 shows no KPI period, so the partial scenario returns the default list; its times are waiting times, not data age; O7 holds the one form; offline is the field app's [06 §9] | partial behaves as default |

## 9. Overlays and emails

- **O7 Reject with reason** [INV · O7; 06b · O7]: "Reject" on a card opens it as a dialog over E7, passed the approval ID, the subject type and the label, from which it titles itself "Reject the note on NR_0412_2" [board e7-approvals--reject-dialog]. Its reasons, copy, validation and feedback are its spec's; where its service and store live is open (06 Q20). On success, the card leaves, the item shows "Rejected · {reason}" in Decided today, the summary updates and focus moves to the next card's title, else the previous, else the tab. On cancel, focus returns to "Reject". Table rows have no actions.
- **O6 Confirm external send** (V1, `external_sends`): "Approve and send" on an external reply opens it, passed the approval ID and the reply ID [06b · O6]. Nothing is sent until O6 confirms; then the page acts as after Approve. On cancel, focus returns to the button.
- The frame's O1 to O4 and O14 [C1].
- **Emails.** M8 links here when the item has no page of its own [06b · Emails]. E7 sends nothing itself; a decision's job sends M6 for an approved reply of any kind, and M4 for a held report (inferred) [07 §11; INV · M4, M6]. A rejection sends nothing: "CellScribe keeps the reason with the item, and nothing is sent." [board e7-approvals--reject-dialog].
- O4's help for E7 (proposed): "Approve or reject what waits for you. Review opens the item, where you can edit it first. Nothing leaves CellScribe until the named person approves it."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The side card keeps 368, its 1440 width; at 1920 the list is 1076. The cards' actions share one width (307), ending together, so "Why it waits" starts at one place (P173) |
| Desktop, 1280 and up | As measured. At 1280 (984 inside) the list is 643 and the side card 321, side by side; the card's blocks wrap as at 1440 (worked out from the rules) |
| Laptop, 1024 to 1279 | Icon rail, padding 24. At 1024 (912) the side card wraps under the list at full width; a card's actions take their own row whenever they do not fit |
| Tablet, 768 to 1023 | Menu sheet, padding 24 [02 · DS4]; the side card under the list; tables scroll sideways in their frame [05 §6.2] |
| Phone, under 768 | Bottom bar, padding 16. The tab list scrolls sideways and keeps the selected tab in view; chips wrap. A card: the tile and the text share the first row (the text's basis drops to 0), then "Why it waits", then the actions on a full-width row, each button growing (proposed). Tables become cards, as the Tables board draws them: Waiting for others shows the item (600) with the waiting time at the end, the sub-line, "Waiting for {approver}" and the reason in Mist; Decided today shows the item with the time at the end, the Pill and "By {name}". The side card follows the list |

Every control keeps its drawn size and grows its hit area to 44 on coarse pointers [02 · DS5]. Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving on E7 | The frame's fade with the 8 px rise [C1] | Fade |
| Tabs, chips, buttons | select, press, hover | Colour at `--dur-fast`; the tab's underline moves at once (no preset slides it) | The same |
| A decided item | leaves the list | Removed at once; the cards below close up without motion | The same |
| Busy button | waiting for the decision | The icon spins (`animate-spinner`) | Still icon |
| Toasts | after a decision | Slide in and out over `--dur-panel` | Fade |
| O7, O6 | open and close | The dialog preset: scale 0.98 to 1 with a fade over the scrim (their specs) | Fade |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

Cards are not clickable as a whole, so they do not lift [02 · P42].

## 12. Accessibility

- `h1` "Approvals"; document title "Approvals · CellScribe". The agent level Pill is text.
- Tabs (Radix): a `tablist` named "Approvals", tabs with `aria-selected` and `aria-controls`; arrow keys move and select. The "·" in a tab is `aria-hidden`, so a tab reads "Waiting for you, 3".
- Chips: a `group` named "Filter by type", each with `aria-pressed`, reading "Notes, 1".
- Each card is an `article` labelled by its title. Names keep the visible label first [WCAG 2.5.3]: "Review the note on NR_0412_2", "Approve the note on NR_0412_2", "Reject the note on NR_0412_2", "Approve and send the external reply to regulator desk". Severity is icon and word.
- Waiting times are `time` elements with an ISO duration, named in words, "waiting 2 hours". Times name the zone in the "At" header's Tooltip and accessible name, and in the "built" time's name (P59).
- Tables: `scope="col"` headers; while a table overflows, its frame is focusable, `role="region"`, named by its tab (settled, D1-Q3).
- The side card is an `aside` named "Who approves what"; its rows are a description list.
- After a decision, focus moves to the next card's title, else the previous, else the tab. Toasts use `role="status"`, failures `role="alert"`; C1 announces the count, so E7 announces nothing more.
- `--focus-ring` on every control; AA in Midnight and Daylight; surfaces solid under reduced transparency or solid surfaces [02 · P43].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | At 1440, release V1 with `change_proposals` on (E7-Q6), the default, waiting-for-others, decided-today and reject-dialog states match their references within 0.1 % in both themes, against the set without design notes, badge masked | Playwright: "E7 matches the reference at 1440 in both themes (V1)", one per state |
| 2 | The header is 1124 × 50 at (278, 89); the list column 736 wide; the cards 148, 144 and 144 high at y 259, 419 and 575 (the corrected reference, backlog B3: the corrected wording makes two cards 4 shorter); the side card 368 × 468 at (1034, 159) | Playwright: "E7 places its regions as measured" |
| 3 | At MVP no external reply, compliance pack, P1 ticket or change draft shows in cards, rows, chips or rule rows; the tabs read 1, 3 and 4; O6 is not mounted | "E7 hides the V1 and V2 types at release MVP" |
| 4 | `?tab=` and `?type=` restore the view on reload and from a shared link; an unknown value falls back to the default | "E7 keeps its tab and type in the URL" |
| 5 | Approve sends one decision with an `Idempotency-Key`; the item moves to Decided today as "You" with the time; the tabs, D1's card and the rail count change together | Playwright: "E7 approves an item and moves it to decided today" |
| 6 | "Approve and send" on an internal reply decides at once; on an external reply (V1) it opens O6 and sends nothing until O6 confirms | "E7 confirms external sends with O6" |
| 7 | Reject opens O7 for that item; after a reject the row shows "Rejected · {reason}"; cancel returns focus to Reject | Playwright: "E7 rejects an item with a reason" |
| 8 | 409, 404, 403 and 429 on a decision give the copy of section 8, and the list reloads after 409 and 404 | "E7 handles a failed decision" |
| 9 | Without `approve` in `allowed_actions`, Approve is disabled, focusable, with its reason | "E7 disables an action the item does not allow" |
| 10 | With no decide capability, the view-only banner shows and Waiting for you is empty | "E7 shows view only without a decide capability" |
| 11 | Review and the title open the page of 4.2 for each of the nine types, with `?from=approvals` | "E7 opens each item type's page" |
| 12 | Each panel shows its empty copy; a zero chip shows the filtered empty state | "E7 shows its empty states" |
| 13 | A failed list shows the error and Retry; the side card fails alone while the list works | "E7 shows its error states" |
| 14 | `approval.requested` adds an item and `approval.decided` removes one without a reload, and focus stays put | "E7 follows live approval events" |
| 15 | "Show more" appends the next page from `.waitingForYouLong` | "E7 loads more approvals" |
| 16 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the tables are cards | Playwright: "E7 at the test widths" |
| 17 | Keyboard: arrows between tabs, chips toggle, focus lands on the next card after a decision | Playwright: "E7 works by keyboard" |
| 18 | No serious or critical axe violation in both themes, in default, empty, view only and with O7 open | Playwright: "E7 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §1):**

- **P58 (was E7-Q1):** the reference set of backlog B3 applies the corrections: P3's 'assigned reviewer' wording on E7, and a link on every issue row of D1 and E6; the pixel match stays exact.
- **P69:** F1 and E7 say: routine internal replies go out on their own; the rest wait for the named approver; E7's banner is corrected in backlog B3's reference set.
- **P59:** the zone is named in a tooltip on the page's date or time line and in its accessible name, with no new visible text, on every designed screen. The cut-off "Waiting" column is settled (D1-Q3).

**Approved by the user on 24 Nov 2026 (02c §10):**

- **P165:** approving an external reply stays held on a live data source until O6 exists (backlog B62); mock builds send as drawn.

**Settled by ADR 0010 (20 Nov 2026):**

- **E7-Q2 · ADR 0010:** (a); display text from the API in the request's locale, always beside a code; the web branches on codes only.
- **E7-Q3 · ADR 0010:** (a); a named approver group owned by `workflow`, managed in J10; "Waiting for" shows the group, "By" the person who decided.
- **E7-Q4 · ADR 0010:** (a); care agents gain `approvals.read` and the other reads, limited to their assigned complaints by the module's query.
- **E7-Q5 · ADR 0010:** (a); the decision carries the hash or version it saw and a mismatch answers 412, shown as "changed".

**For a later step:**

- **E7-Q6 · Captures** (test plan, step 1D). The B3 set drops the tags and the banner's last sentence. For the V2 rows: (a) capture with `change_proposals` on, as C1-5 sets flags to match the rail; (b) drop the change-draft row and the network-changes rule from the set, so the tab reads "Waiting for others · 4". Recommendation: (a).
- **E7-Q7 · Contract** (step 2.5): `GET …/approvals/summary`, `GET …/approvals/rules`, the `view` parameter, `?from=approvals` on the item pages, and whether the summary's `waiting_for_you` and C1's `/approvals/count` are one endpoint.
- **E7-Q8 · Reject reasons** (overlays group). The decided pill says "cause is wrong" while the dialog offers "Wrong cause or wording" [02 §6]; O7's spec settles the list and each reason's short label; the fixtures keep the board's text.

**Settled in the group review (main thread, 20 Nov 2026):**

- **E7-Q9 · The order of Waiting for others.** The API orders Waiting for others oldest first; the fixture keeps the board's order for the match.

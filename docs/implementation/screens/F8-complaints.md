# F8 · Complaints

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F8 · Complaints [INV · F8] |
| Route | `/w/[workspaceId]/email-agent/complaints`, route group `(app)`, inside the app frame (C1); rail area Email agent [06b · F8]. For someone who may open only complaints, the Email agent rail item opens F8 [06b · Rail areas; C1 AC5]. Query: `?complaint=<complaintId>` selects one and shows the complaint view (4.2) [06b · F8] |
| Release | MVP (no flag) [06b · F8; 02 · N2, DM1]. Alarm evidence waits for `alarms` (V1) [06b · Flags]; the ticket update is V1 [03 §5] |
| Label | confirmed [INV · F8]. No source table or endpoint holds complaints [04 §9.3]: the endpoints, the states and most fields are **inferred**; the verdicts are the DID's [DID · Complaint handling]; section 6 marks each |
| Can see it | `complaints.read`: Readers (WA, MG, RV, EN, VW) see every complaint; a care agent sees only those assigned to them [07b · 4; INV · Roles]. A field engineer gets A8 |
| Can act on it | Edit the reply and send it for approval: `complaints.reply` (CA) [07b · 4; INV · F8], when the complaint's `allowed_actions` hold `reply` and `send_for_approval`, which the API gives the assignee only (inferred). Deciding happens on F5 and E7, not here [02 · P40; 07 §11]. Open the email run: `agent_runs.read` (Readers). The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. One route, two views:
- **The list** (no `?complaint=`) follows "List and queue · E7 Approvals" [patterns · E7]: the plain header, the item cards, and the side card of RuleRows with its compact info banner.
- **The complaint view** follows "Review and compose · F5 Reply review" [patterns · F5]: crumbs, the release banner, the incoming email card, the draft reply card with its number check, and the aside with the Release timeline. Two cards are added from the kit: "What CellScribe found" and the place and cells cards, built like F5's Recipients card.
- One route with two views, not a side panel: the draft needs F5's main column, and a 395 panel would not hold it (proposed).
- F8 draws no FigureLink: O5 opens from notes and replies on D4, E6, F5 and G2 [INV · O5]; figures here are plain text.
- Boards: `reference/extracted/boards/e7-approvals.html`, `f5-reply-review.html`, `f5-reply-review--approved-and-sent.html`, `cards.html`. Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `e7-approvals--daylight.png`, `f5-reply-review--midnight.png`, `f5-reply-review--daylight.png`, `cards--midnight.png`.

## 3. Purpose, entry points and exits

Give each care agent their complaints with the customer's details masked, the cells serving the place and time, the KPI and outage checks, the verdict in plain words and a draft reply to edit and send to the named approver [INV · F8; DID · Complaint handling].

| Step | In the MVP | Source |
| --- | --- | --- |
| Care or NOC forwards the complaint; it passes the gate (F7 holds it otherwise) | as any email | [PLAN · What it handles; ARCH · Other flows] |
| The complaint is assigned | J10 names the care agents who take complaints, and the API assigns each new one in turn; with nobody named, the draft goes straight to approval, where the approver edits it on F5 (approved, P67) | [07b · 2; N3] |
| Phone numbers, IMSIs and names are masked before any model sees it | yes: names, numbers and IMSIs, with no way back; the place shows as written (approved, P67) | [PLAN · Guardrails; ARCH · Data protection] |
| The place and time are matched to serving cells | a cell or site named in the complaint matches by name; a place or address goes through the geocoder, when the deployment has one, and `cells_near` lists candidates from the site upload's coordinates | [P27; 03 §2; 07 §10] |
| KPI and outage checks over the window | `explain_cell` and `kpi_trend` on daily facts; `outage_status` from the KPI files only, since alarms are V1 | [07 §10; DM1; DM2] |
| A plain-language draft with the likely cause and next step, number-checked | yes | [PLAN · What it handles; 07 §10] |
| The care agent edits it and sends it for approval; the approver decides; the answer goes back on the original thread (M6). A rejected reply returns to the care agent with its reason, to edit and send again (approved, P67; deviation D3) | yes; the ticket update is V1 | [INV · F8, M6; 02 · P40; 03 §5] |

- **Entry points.** F1 [06b · F8]; the Email agent rail item, for someone who may open only complaints [06b · Rail areas]; F5's middle crumb with `?from=complaints` (F8-Q8); the address typed.
- **Exits.** "Review the reply" to F5 for someone who may decide; "Open the email run" to F3 [06b · F3]; the crumbs.

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, or 20 at the top under crumbs; regions 20 apart [patterns · shell].

### 4.1 The list

1. **Header**, plain, as E7: title and Mist line; no action. **Banner slot**: view only.
2. **Body**, a row that wraps, gap 20: the list column `grow-2 basis-detail-main min-w-0` and the side card `grow basis-split-side`, 736 and 368 at 1440 as E7 measures [E7 §4.1].
3. **List column**, gap 12: the `h2` "Complaints · {total}" (600 16/24) with the Mist hint "Times in Asia/Riyadh · UTC+03:00" at its end; the cards; a small tertiary "Show more complaints" while `next_cursor` holds. Order (proposed): drafts ready, returned and unfinished first, oldest first; then checking; then waiting for approval; then sent, newest first.
4. **Card**, E7's item card [E7 §4.2]: IconTile with `message-square`, E7's complaint icon; text block: "Complaint" in `text-label` Mist and the state Pill (`sm`), the place as a link at 600 14/20, the meta line "Received 07:58 · from Care desk · assigned to you" in Mist, tabular; the "Verdict" block in E7's "Why it waits" place: the label, then the verdict's words or, while checking, the current step; secondary small "Open" at the end.
5. **Side card** `aside`, padding 18 × 20, gap 10: "How complaints are handled" · Mist "Set by your workspace admin"; four RuleRows; then a compact info Banner.

### 4.2 The complaint view

1. **Header** with crumbs, as F5: "Email agent" › "Complaints" › {place}; "Email agent" is left out when F8 is the area's first entry for the person (inferred). The `h1` is the place, with the state Pill beside it; the meta line in Mist, tabular: "Customer complaint · type confidence 91% · received Today 07:58". At the end, tertiary "Open the email run" with `chevron-right`.
2. **Release banner**, info, full width, as F5 (section 8 gives its forms). Under it the partial or stale banner when set.
3. **Body**, a row that wraps, gap 20: main `grow-2 basis-detail-main min-w-0` (723 at 1440) and `aside` `grow basis-review-side min-w-0` (381), as F5 measures [F5 §4.1].
4. **Main**, gap 16:
   - **Complaint**, F5's incoming email card: the neutral Avatar with the forwarder's initials, name over address, the time; the subject (600 15/22); the masked text at 14/22, line breaks kept; under a hairline the Pills "Customer details masked" (neutral, `eye-off`) and the gate checks [F5 §6].
   - **What CellScribe found**, Card 18 × 20, gap 12: the title and the verdict Pill; the summary (14/20); the not-enough-data line when marked; a Mist line "Checked {days} · {n} cells".
   - **Draft reply**, F5's accent card: "Draft reply" over "Written by CellScribe at 08:05", the number-check Pill; rows "Subject" and "To" in Mist; the text at 14/22; actions primary "Send for approval" (`send`) and secondary "Edit" (`pencil`); the hint. Editing is F5's editor [F5 §4.3]. While checking, a card "Checking this complaint" holds the run's real steps as a Timeline instead [07 §10; MP 8.1].
5. **Aside**, gap 16, side Cards:
   - **Place and time**, a `dl` as F5's Recipients card: "Place", "Matched", "When", "Checked".
   - **Serving cells**: one row per cell: the name (500) over "site 0412 · sector 2" (Mist); the result Pill (`sm`) and its line; for a caller who receives figures, rows "PSCell change success · 17 Nov" with "51.5% against 74.5% normal" at the end, tabular. Last, the outages line.
   - **Release**: F5's Timeline: drafted, number check, sent for approval, approved, sent.

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader` with `Breadcrumbs`, `Card` (accent, side padding), `IconTile`, `RuleRow`, `Avatar` (neutral), `Pill` (primary, neutral, success, warning, critical, outline; `sm`), `Banner` (info, success, warning, critical; compact), `Button` (primary, secondary, tertiary; small), `Field`, `Textarea`, `Timeline` (done, current, to do, failed), `Tooltip`, `Toast`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `ViewOnlyBanner`, `PartialData`, `StaleBanner`, `NotEnoughData`, `WaitingForApproval`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §9, §14]. No new kit component.
- Shared in the feature with F5 [F5 §5]: `incoming-email-card.tsx`, `gate-check-pills.tsx`, `draft-reply-card.tsx`, `reply-text.tsx` (figures as plain text, a prop), `reply-editor.tsx`, `release-timeline-card.tsx`, `schemas/reply-edit-schema.ts`, and `replies-service` for the edit; from the kit, `SafeEmailBody` (text; P132).
- Code home, feature `email-agent` [06 §2.2]: `components/complaints-list.tsx`, `complaint-card.tsx`, `complaint-rules-card.tsx`, `complaint-view.tsx`, `complaint-header.tsx`, `complaint-findings-card.tsx`, `place-and-time-card.tsx`, `serving-cells-card.tsx`, `complaint-checking-card.tsx`; `services/complaints-service.ts` with `.mock.ts` and `.http.ts` (`list`, `get`, `sendForApproval`); `store/complaints-store.ts` and `complaint-store.ts`, one per complaint, in the workspace's registry [06 §6.3]; `hooks/use-complaints.ts`, `use-complaint.ts`; `lib/complaint-codes.ts` (state, verdict and result to copy key, Pill and icon); `lib/complaints-query.ts` (nuqs). Copy namespace `email-agent`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Complaints | page of complaints | — | 4.1's order, 50 a page | `GET /v1/workspaces/{ws}/complaints?limit=50&cursor=` (**inferred**, F8-Q6) | `features/email-agent/mocks/complaints.fixtures.ts` · `complaintsFixtures.assignedToMe` (four, below); `.all` (six, for Readers); `.long` (60, fixed seed); `.empty` |
| `scope`, `total` | enum `assigned`, `all`; integer | complaints | the copy of section 8; "Complaints · 4" | the same (**inferred**) | `assigned`, 4 |
| `approver_label`, `rule_label` | display text | — | the RuleRow, the banners | the same (**inferred**, as E7-Q2) | "Care lead", "Complaint replies: the care lead approves" [board e7 waiting for others]; `.nobodyNamed`: "A manager" [P40] |
| `id` | uuid | — | `?complaint=` | `data[].id` (**inferred**: the run's ID, F8-Q6) | — |
| `label` | display text | — | the card title, the `h1`, the crumb; truncated with a tooltip | `data[].label` (**inferred**: the place as extracted, masked) | "Harbour Road, Old Town", "Sector 7, Riverside", "Station Square", "Hill Park" |
| `state`, `step` | `state` `checking`, `needs_reply`, `waiting_for_approval`, `returned`, `sent`, `failed`; `step` `matching_place`, `checking_cells`, `writing_draft`, `checking_figures` | — | 8.1 | `data[].state`, `.step` (**inferred** from the run's states [07 §10; 0009 · C10]; F8-Q6) | one of each across the fixtures |
| `received_at` | RFC 3339, UTC | — | "Today 07:58", else "17 Nov · 15:20", F5's formatter | `data[].received_at` | 04:58 UTC for Harbour Road |
| `forwarded_by` | `{ name, address }` | — | "from Care desk"; name and address on the card | `data[].forwarded_by` (**inferred**; the sender [DID · Mail and the agent]) | "Care desk", "care.desk@example.com" |
| `assignee` | `{ id, name }` or null | — | "assigned to you" for the signed-in user's ID, else "assigned to {name}", or "not assigned" (nobody named in J10, so the draft went straight to approval; approved, P67) | `data[].assignee` (**inferred**; `assignee_id` [07b · 2]; names only [0009 · C5]), set in turn from the care agents J10 names (approved, P67) | the care agent; "Sam Example" and one null in `.all` |
| `verdict` | enum `degraded`, `outage_restored`, `normal`, `not_enough_data`, `not_matched`; null while checking | — | 8.1 | `data[].verdict` (**inferred**; the DID's three [DID · Complaint handling 3]) | as below |
| `allowed_actions` | `reply`, `send_for_approval`, each with a reason when absent | — | `ActionButton` | `data[].allowed_actions` [F3; 07b · 4] | both on Harbour Road for the care agent; none for Readers |
| Complaint | the whole complaint | — | 4.2 | `GET /v1/workspaces/{ws}/complaints/{complaintId}` (**inferred**, F8-Q6) | `complaintsFixtures.detail` by ID |
| `message` | `{ subject, text, gate_checks, attachment_count }`, masked | — | the complaint card; text only | → `message` (**inferred**; masked at intake [ARCH · Data protection]) | "Fwd: Complaint, slow mobile data"; "Customer [name] on [phone number] says mobile data has been slow every evening near Harbour Road, Old Town since Sunday. Can you check the network there?" |
| `type_confidence_pct` | integer | % | the meta line; F5-Q1 sets the word form | → (**inferred**, as F5's) | 91 |
| `place` | `{ text, method }`; `method` `cell_name`, `site_name`, `near_place`, `none` | — | "Place"; "Matched": "By cell name", "By site name", "Cells serving the place", "Couldn't match the place" | → `place` (**inferred**; [P27; 03 §2; 07 §10]) | "Harbour Road, Old Town", `near_place` |
| `window` | `{ from_day, to_day, time_of_day }`; days `YYYY-MM-DD` in the workspace zone | — | "15 to 18 Nov 2026 · evenings" | → `window` (**inferred**; dates extracted [ARCH · Agent design]) | 15 to 18 Nov, "evenings" |
| `coverage` | `{ days_checked[], days_missing[] }` | days | "Checked 15 to 17 Nov"; a missing day raises the partial strip | → `coverage` (**inferred**) | 18 Nov missing |
| `cells` | `{ id, name, site_label, result, result_label, figures? }[]`; `result` `below_normal`, `outage`, `normal`, `no_data`; `figures` `{ kpi_name, day, value, normal, unit }[]`, sent only to a caller who may read KPIs | the KPI's unit | 4.2; `no_data` shows "—" with "No KPI data for these days", never 0 | → `cells` (**inferred**; `cells_near`, `explain_cell`, `kpi_trend` [07 §10]; F8-Q7) | NR_0412_2, "site 0412 · sector 2", below normal 15 to 17 Nov, "PSCell change success · 17 Nov · 51.5% against 74.5% normal", the export's figures [MP 4]; NR_0412_3, normal |
| `outage_check` | `{ source, result_label }`; `source` `kpi_files` | — | the outages line | → (**inferred**; [DM1]) | "No outage seen in the KPI files for 15 to 17 Nov" |
| `findings` | `{ summary, not_enough_data }`, display text | — | the findings card | → (**inferred**, display text as E7-Q2) | "One of the 2 cells serving the place has been below its normal since 15 Nov."; "CellScribe has daily figures only, so it can't confirm a pattern at a time of day." [PLAN · Worked examples] |
| `draft` | `reply_id`, `version`, `subject`, `to_label`, `body`, `written_by`, `written_at`, `number_check { matched, total, mismatches }`, `content_hash` | figures | F5's draft card; `version` as the ETag | → `draft` (**inferred**; `agent.draft` [07b · 1]; shapes as F5 §6) | Harbour Road below; Riverside reads `repliesFixtures.complaintRiverside`, so F5 and F8 agree |
| `approval` | `id`, `status`, `requested_at`, `requested_by`, `decided_by`, `decided_at`, `decision`, `reason_label`, `allowed_actions` | — | the banners; "Review the reply" | → `approval` [07b · workflow.approval; F3] | Riverside pending since 04:40 UTC (07:40, as E7 and F5); Hill Park approved by "Care lead" |
| `steps`, `sent_at` | F5's shapes | — | the Timelines; the sent banner | → (**inferred**, as F5's) | Hill Park sent 13:06 UTC on 17 Nov |
| Marks | `partial`, `stale { last_arrival_at }` | — | section 8 | the response's marks [06 §6.4; 02 · N17] | `.stale`: last KPI file 16 Nov 06:12 |
| Session | user, zone, capabilities, flags | — | "you"; gates | `GET /v1/me` | `meFixtures.careAgent` (default), `.twoWorkspaces` (Manager: reads all), `.viewer`, `.engineerNoApprovals` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.contentChanged`, and new `.alreadySentForApproval` (409) |

**Fixtures** against `clockFixtures.referenceMorning` (18 Nov 2026 08:40 Asia/Riyadh), all fake: Harbour Road, Old Town, draft ready at 08:05, received 07:58, degraded; Station Square, checking at "Check KPIs and outages", received 08:37; Sector 7, Riverside, received 07:05, network normal, waiting for the care lead since 07:40; Hill Park, received 17 Nov 15:20, outage restored on NR_0174_1 on 12 Nov [board F5's text], approved and sent at 16:06. `.all` adds Canal Street, assigned to "Sam Example", and Old Fort Gate, not assigned. Variants: `.placeNotMatched` ("near the new mall"), `.figureHeld` ("3 cells" where the facts say 2), `.returned` ("Needs a person to answer" [board f5 reject]), `.failed` (stopped at `checking_cells`), `.nobodyNamed`.

Harbour Road's draft, subject "Re: Fwd: Complaint, slow mobile data", to "Care desk", 1 of 1 figure: "Hello, We checked the network serving Harbour Road, Old Town for 15 to 17 Nov. Of the 2 cells serving the area, NR_0412_2 has been working below its normal level since Sunday, which can make mobile data slow. It is on today's report for our engineers. We can't confirm the evening pattern yet, because we only have daily figures for these cells. Kind regards, North region network operations".

**6.1 Writes** (**inferred**, F8-Q6)
- **Save:** F5's `PATCH …/replies/{replyId}` with `{ "body" }` and `If-Match` → the new draft version with its content hash and number check [F5 §6; 07 §11.5]; 412 when it changed.
- **Send for approval:** `POST …/complaints/{complaintId}/send-for-approval` with `{ "content_hash" }` and an `Idempotency-Key` made once per click → 201 with the approval. The agent module requests the `complaint_reply` approval in one transaction, and M8 goes to the approver [07 §11, steps 1 and 2]. 409 `/problems/already-sent-for-approval`.
- **Mocks** change the in-memory copy: the state moves, `approval.requested` is raised, so E7 and F5 agree [06 §7]. **Live updates:** the stores follow `approval.requested`, `approval.decided` and `reset` [07 §8]; a complaint's own changes need an event no source names (F8-Q8). **Scenarios:** default `.assignedToMe`; empty; error (503); slow; partial and stale (Harbour Road's marks, `.stale`); no permission (403).

**6.2 What F8 shows, masks and logs** [MP 6.9; ARCH · Data protection; PLAN · Guardrails]
- **Masked at intake**, before any model: names, phone numbers, IMSIs. F8 shows the masked subject and text only; no control reveals what was masked; fixtures use the placeholders "[name]" and "[phone number]" (proposed; the form is intake's). The place shows as written (approved, P67).
- **Text only:** never the email's HTML, attachments or images; links show as text; attachments appear only as F5's "{n} attachments checked" Pill.
- **KPI scope:** a care agent gets the verdict, the cells and their results in words; figures go only to a caller who may read KPIs (F8-Q4, F8-Q7); never the KPI store [INV · Roles].
- **People:** display names only [0009 · C5]; never a member's email. The forwarder's address shows, since the answer goes back to it [INV · M6].
- **Not assigned looks like unknown:** a complaint not assigned to a care agent answers 404, as one that does not exist (inferred, as 07 §5 treats non-members).
- **Logged:** each saved edit is a draft version with its author [07b · agent.draft; P33]; a send for approval and every decision are audited [ARCH · Audit trail]; no complaint text reaches logs, the console or error reports [07 §15; 0009 · C16]. The document title and the URL carry no place or text. An unsent edit may sit in tab-scoped session storage under C14 and is cleared on sign-out, switch and save (P35).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a complaint | The card's place or "Open" | Sets `?complaint=`, pushing a history entry (inferred); the complaint view | `complaints.read` | none | The view shows; focus on the `h1` | The not-found state |
| Back to the list | The "Complaints" crumb, or Back | Clears `?complaint=` | `complaints.read` | none | The list; focus on the card | — |
| Edit | Secondary "Edit" | F5's editor: label "Reply text", the Textarea, help "Figures are checked against the source rows again when you save.", primary "Save the reply", secondary "Cancel" [F5 §4.3] | `reply` (`complaints.reply`) | none | Focus in the field | Disabled with its reason |
| Save the reply | "Save the reply" | 6.1; the number check runs again | `reply` | none | Toast "Reply saved"; "Edited by you at {time}" | Section 8 |
| Cancel | "Cancel" | Leaves the editor; with changed text the unsaved-changes guard asks first [06 §10] | — | the guard | The saved text shows | — |
| Send for approval | Primary "Send for approval" | 6.1; the complaint waits for the approver; nothing is sent until they approve | `send_for_approval` (`complaints.reply`) | none: the answer goes back inside the company; O6 is for external sends [INV · O6] | Toast "Sent for approval · {place}"; the waiting banner and Pill; the Timeline moves | Section 8 |
| Review the reply | Tertiary in the waiting banner, when the approval's `allowed_actions` hold `approve` | Opens F5 with `?from=complaints` (F8-Q8) | `replies.read`; a care agent as F5-Q4 decides | none | F5 opens | — |
| Open the email run | Tertiary in the header | Opens F3 | `agent_runs.read` | none | F3 opens | Disabled with its reason |
| Show more complaints | Small tertiary under the cards | The next 50 join the end | `complaints.read` | none | Focus stays | Alert toast "Couldn't load more complaints" with "Retry" |
| Retry | An error state's "Retry" | Loads that part again | as the part | none | The part fills | The error stays, with its reference |

- A returned reply (approved, P67) keeps "Edit" and "Send for approval" for the assignee, with the approver's reason in the banner. With nobody named in J10 no complaint is assigned and the care agent has no step: the draft is already with the approver.
- "Send for approval" is disabled, focusable, with its reason: "Save the reply first." while the editor holds changes; "A figure doesn't match its source. Edit it before you send." while one is held back (P61's rule for notes, carried to replies, inferred); "Already sent for approval." once sent.
- A busy button shows its loading form and the other buttons wait, so one click sends one request [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, list | the list loads | Title "Complaints". Line, `assigned`: "Complaints assigned to you, with what CellScribe found and a draft reply"; `all`: "Complaints the email agent is handling, with what CellScribe found and a draft reply". "Complaints · 4", hint "Times in Asia/Riyadh · UTC+03:00". Card: "Complaint", "Draft ready", "Harbour Road, Old Town", "Received 07:58 · from Care desk · assigned to you", "Verdict", "Degraded at that time", "Open". Side card "How complaints are handled" · "Set by your workspace admin"; rows "Customer details" · "Names and numbers masked"; "Place" · "Matched to the cells serving it"; "Checks" · "KPIs and outages, from the KPI files"; "Replies" · "Care lead approves", or "A manager approves"; Banner "Nothing goes back to the sender until the reply is approved." | default |
| Default, complaint | `needs_reply` | Crumbs "Email agent" · "Complaints" · "Harbour Road, Old Town"; Pill "Draft ready"; meta "Customer complaint · type confidence 91% · received Today 07:58"; "Open the email run". Banner "**Complaint replies: the care lead approves.** Nothing is sent until they approve." Pills "Customer details masked", "Sender on the allowlist", "Sender authenticated", "No attachments". "What CellScribe found", "Degraded at that time", the summary, "Checked 15 to 17 Nov · 2 cells". "Draft reply", "Written by CellScribe at 08:05", "1 of 1 figure matches", "Subject", "To", "Send for approval", "Edit", hint "If you change a figure, CellScribe checks it again before the reply can go." Aside "Place and time": "Place", "Matched" "Cells serving the place", "When" "15 to 18 Nov 2026 · evenings", "Checked" "15 to 17 Nov"; "Serving cells", "Below normal", "Normal", "Outages: checked from the KPI files; alarm data isn't connected."; "Release": "Drafted", "Number check", "Sent for approval", "Approved", "Sent" | default, `?complaint=` Harbour Road |
| Checking | `checking` | Pill "Checking". Card "Checking this complaint", steps "Find the serving cells", "Check KPIs and outages", "Write the draft", "Check the figures", with the real states; the known parts show; no fake spinner [MP 8.1] | Station Square |
| Waiting for approval | `waiting_for_approval` | Pill "Waiting for approval". Banner "**Complaint replies: the care lead approves.** Waiting for Care lead since 07:40. Nothing is sent until they approve." (F5's form); the draft read only; "Review the reply" for someone who may decide | Riverside |
| Success, sent | `sent` | Pill "Approved and sent". Success banner "Approved by Care lead and sent at 16:06." The Timeline ends "Approved" and "Sent", both done | Hill Park |
| Returned | `returned`: the approver rejected the reply, and it went back to the care agent with the reason (approved, P67; deviation D3) | Pill "Returned". Warning banner "**Returned by {name}: {reason}.** Edit the reply and send it again." The Timeline ends at "Returned", then "Sent for approval" again once sent | `.returned` |
| Nobody named | J10 names no care agent (approved, P67) | List and view for Readers: the meta line "not assigned"; the Timeline's "Sent for approval" is done at once. The side card row "Replies" reads "A manager approves", or "Care lead approves" when named. A care agent's list is empty (the Empty state, `assigned`) | `.nobodyNamed` |
| Couldn't finish | `failed` | Pill "Couldn't finish". Critical banner "**CellScribe couldn't finish the checks.** Nothing was sent. Ask your admin to run the email again." | `.failed` |
| Not enough data | `findings.not_enough_data` | `NotEnoughData` in the findings card: outline Pill "Not enough data" and the API's line, such as "CellScribe has daily figures only, so it can't confirm a pattern at a time of day."; the verdict Pill stays | default |
| Place not matched | `place.method` `none` | Pill "Place not matched"; "CellScribe couldn't match "{place}" to a cell or site, so it checked no cells. The draft says so; edit it before you send." Cells card: "No cells matched" | `.placeNotMatched` |
| Partial data | a day of the window has no data | `PartialData` under the banner: "**Partial data.** No KPI data for 18 Nov yet; the checks cover 15 to 17 Nov." | partial; default |
| Stale | `stale` | `StaleBanner`: "**Stale data.** The last KPI file arrived 16 Nov · 06:12; the checks may miss what happened since." | stale |
| Figure held back | `number_check.mismatches` | Pill (warning) "1 figure doesn't match"; compact warning Banner above the actions: "**A figure doesn't match its source.** Change it or remove it, then save." | `.figureHeld` |
| Validation | empty text, or `errors[]` | Under the field: "Write the reply before you save it."; otherwise the API's message; the text is kept | — |
| Changed | 412 | Warning banner "**This reply changed since you opened it.** The page shows the latest; your text stays in the editor." | `problemFixtures.contentChanged` |
| Already sent | 409 | Status toast "Already sent for approval. The page is up to date."; the complaint reloads | `.alreadySentForApproval` |
| Action failed | a write fails | Alert toast "Couldn't save the reply. The request timed out." or "Couldn't send the reply for approval. The request timed out." with "Retry", the same key. 403: "You don't have access to answer this complaint." and `/v1/me` refreshes. 429: "Too many requests. Try again in {seconds} seconds." | error, then an action |
| Loading | first load | List: three cards in skeleton, as E7's, and the side card's four 38-high rows. View: F5's skeletons [F5 §8], with the findings card as three 14 lines and a 24 pill; `aria-busy="true"` | slow |
| Empty | none | `assigned`: "No complaints assigned to you" · "When a complaint is assigned to you, it shows here with what CellScribe found and a draft reply." `all`: "No complaints yet" · "Complaints forwarded to the workspace mailbox show here." | empty |
| Error | the list or the complaint fails | ErrorState "Couldn't load complaints", or "Couldn't load this complaint" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry". One card alone: "Couldn't load the serving cells" and the same lines | error |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| Not found | 404 on the complaint | "Complaint not found" · "The link may be wrong, or you may no longer have access to it." · "Show complaints" | `problemFixtures.notFound` |
| View only | no `complaints.reply` | `ViewOnlyBanner`: "**View only.** Ask your admin for a role that can answer complaints." | `meFixtures.twoWorkspaces`, `.viewer` |
| No permission | no `complaints.read`, or 403 on the list | A8 in place [06 §3.3] | no permission |
| Not applicable | Offline | The field app's [06 §9] | — |

**8.1 Words** (proposed; icons mapped at step 2.2)
- State Pills: "Checking" (neutral, `search`); "Draft ready" (primary, `pencil`); "Waiting for approval" (neutral, `clock`); "Returned" (warning, `triangle-alert`); "Approved and sent" (success, `circle-check`); "Couldn't finish" (critical, `circle-x`).
- Verdicts, the DID's three in sentence case for daily data [DID · Complaint handling 3]: "Degraded at that time" (warning; "passed to engineering" waits for F8-Q3); "Outage at that time, now restored" (neutral, the filled dot); "Network normal at that time" (success); "Not enough data" and "Place not matched" (outline, the dashed circle).
- Cell results: "Below normal" (warning), "Outage" (neutral), "Normal" (success), "No data" (outline); each line from `result_label`, such as "Below its normal from 15 to 17 Nov".

## 9. Overlays and emails

- No overlay of its own: O7 and the decision belong to F5 and E7 [INV · O7]; nothing here is destructive or external, so neither O13 nor O6 applies. The unsaved-changes guard is a form rule, not an overlay [06 §10]. The frame's O1 to O4, and O14 at the root [C1].
- O4's help (proposed): "Each complaint shows what CellScribe found for the cells serving the place, and a draft reply. Edit it if needed, then send it for approval. Customer names and numbers are masked."
- **Emails.** Sending for approval leads the API to send M8 to the approver [INV · M8; 07 §11]; after approval M6 goes back on the original thread [INV · M6]. F8 sends neither itself. A clarifying question (M7) may reach the forwarder before a complaint gets here [INV · M7].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | 4.1 and 4.2. At 1280 (984 inside): the list 643 and the side card 321; the view's main 629 and aside 335 (worked out) |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. At 1024 (912) the side card wraps under the list, and the aside under the main column, each at full width |
| Tablet, 768 to 1023 | Menu sheet, padding 24; one column in both views; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. A card: the tile and the text on the first row, then the verdict, then "Open" at full width. The view in DOM order: header, banners, complaint, findings, draft, place and time, cells, release. The draft's actions each take a full-width row, as F5's do; the Textarea full width. Cell figures wrap under their KPI |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving; switching between the list and a complaint | The page-change fade with the 8 px rise, on the view (proposed for the switch) | Fade |
| Editor | open, close | Swaps at once; focus moves | The same |
| Steps while checking | a live step change | The dot's colour at `--dur-fast` | The same |
| Busy button, toasts | a write | The icon spins; toasts slide in and out at `--dur-panel` | Still icon; fade |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- `h1` "Complaints", or the place in the complaint view; the document title stays "Complaints · CellScribe" in both, so no place reaches the tab or the history. The crumbs are `nav aria-label="Breadcrumb"`.
- Cards are `article`s labelled by the place; names keep the visible label first: "Open the complaint from Harbour Road, Old Town". Pills read as words [MP 6.11].
- The masked text reads as written, each placeholder plain text such as "[name]"; the Pill "Customer details masked" is text. Model text and code's checks stay apart: "Written by CellScribe" marks the draft; the number check and findings come from code [INV · E].
- Editor: the label "Reply text", the help by `aria-describedby`, errors with `aria-invalid` and the message under the field; the guard on leaving.
- Timelines are ordered lists with each step's state in words. Figures carry units and tabular numerals.
- Live region, polite: a step change while checking is announced once ("Checking KPIs and outages"), then "Draft ready". Toasts `role="status"`, failures `role="alert"`.
- Keyboard order: crumbs, "Open the email run", the banners' links, the complaint card, findings, the draft's actions, the aside. `--focus-ring` on each; AA in both themes; surfaces solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | A care agent sees only their assigned complaints, in 4.1's order, each with its state, place, meta and verdict | "F8 lists the complaints assigned to the care agent" |
| 2 | `?complaint=` opens the complaint view from a link; Back returns to the list | Playwright: "F8 opens a complaint from its link" |
| 3 | The complaint shows masked text with no way to unmask; no HTML, image or active link renders | "F8 shows the masked complaint as text" |
| 4 | Place, method, window, checked days, cells and the outages line show, the last naming the KPI files at release MVP | "F8 shows the place, the cells and the checks" |
| 5 | A care agent's response has no `figures` and none render; a Manager's shows them with units | "F8 shows figures only when the API sends them" |
| 6 | A missing day raises the partial strip; a time-of-day claim shows "Not enough data"; no value shows 0 for missing | "F8 marks partial data and not enough data" |
| 7 | Edit, then save, sends `If-Match`; the number check updates; a mismatch disables "Send for approval" with its reason | "F8 edits the reply and checks its figures" |
| 8 | "Send for approval" sends one request with an `Idempotency-Key` and the content hash; the waiting banner shows; E7's Waiting for others gains the item | Playwright: "F8 sends a reply for approval" |
| 9 | 412 keeps the typed text; 409 reloads; 403 and 429 give section 8's copy | "F8 handles a failed save or send" |
| 10 | A Reader sees the view-only banner and no enabled action; "Review the reply" shows only when the approval allows a decision | "F8 shows view only and the review link" |
| 11 | A complaint not assigned to the care agent shows "Complaint not found", the same as an unknown one | "F8 hides complaints not assigned to the care agent" |
| 12 | Checking shows the run's real steps, announced once each | "F8 shows the real checking steps" |
| 13 | Sent, returned, couldn't finish, place not matched and stale show their copy | "F8 shows its outcome states" |
| 14 | Empty (both scopes), error, part error and not found show their copy | "F8 shows its empty and error states" |
| 15 | No place, name or text appears in the document title, the URL, the console or an error report | "F8 keeps complaint details out of titles and reports" |
| 16 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "F8 at the test widths" |
| 17 | No serious or critical axe violation in both themes, in the list, the view and the editor | Playwright: "F8 passes accessibility checks in both themes" |
| 18 | A rejected reply returns to the care agent with the reason and can be edited and sent again; with nobody named in J10 the complaint is unassigned and goes straight to approval | "F8 returns a rejected reply and handles a complaint nobody takes" |

**Approved by the user on 20 Nov 2026 (02b §2):**
- **F8-Q1 · P67:** J10 names the care agents who take complaints, and new ones are assigned in turn; with nobody named, the draft goes straight to approval.
- **F8-Q2 · P67:** names, numbers and IMSIs are masked with no way back; the place shows as written.
- **F8-Q5 · P67:** a rejected reply returns to the care agent with its reason (deviation D3).

**For the architect (02b §2):**
- **F8-Q6 · Complaints in the data** (joins "Quarantine and complaints": how a complaint is stored, with `waiting_on`). A complaint is a run of the complaint type with an assignee [07b · 2], with no table [04 §9.3]. (a) `GET /complaints` and `GET /complaints/{id}`, composed by the agent module; the edit through F5's `PATCH /replies/{replyId}`; `POST …/send-for-approval` with the hash; and a `waiting_on` reason for the care agent's turn, since C10 has approval and jobs only. (b) The web composes runs, drafts and approvals. Recommendation: (a). The DID's reference number has no field: the run's short reference, or the ticket's in V1.
**Settled by ADR 0010 (20 Nov 2026):**

- **F8-Q6 · ADR 0010:** (a); `waiting_on` is a detail beside the state, which is not extended for display.
- **F8-Q7 · ADR 0010:** (a); the API leaves out `figures` for a caller without `kpis.read`; the contract marks them optional.
- **Care agents · ADR 0010 (E7-Q4, F5-Q4):** they gain the reads, limited to their assigned complaints; F8 decides nothing, and "Review the reply" opens F5 for them.

**For a later step:**
- **F8-Q8 · Contract** (step 2.5): `?from=complaints` for F5's middle crumb; an event for a complaint's changes (07 §8 names none); the state, step, verdict, method and result codes; `approver_label`; the 409 type.
- **F8-Q9 · Step 2.2:** the icons `message-square`, `eye-off`, `search`, `pencil`, `send`, `clock`, `circle-check`, `triangle-alert`, `circle-x` and the dashed circle.

**Settled in the group review (main thread, 20 Nov 2026):**
- **F8-Q3 · "Passed to engineering" in the MVP:** it is the verdict "Degraded at that time" and a view for engineers, since cases are out (P8) and tickets are V1.
- **F8-Q4 · Engineers' depth:** per-cell figures for those who may read KPIs, with F3 for the tools' output.

**Found in the plan (main thread):** this step's brief described MVP matching as by cell or site name only, which is P27's option (a); the record accepts (b) [02 §1], and 07 §10 keeps `cells_near` in the MVP. This spec follows the record, with name matching first.

**Built in batch 3.4** (26 Nov 2026):

- List and view on one route; the draft is saved through `complaintsService.saveDraft`, which calls F5's edit (P221). The draft leaves session storage once it is sent for approval.
- A complaint sent for approval shows on E7's Waiting for others (P222). Not found and no access use the shared pages (P223).

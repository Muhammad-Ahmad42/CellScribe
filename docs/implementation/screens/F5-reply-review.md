# F5 · Reply review

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F5 · Reply review [INV · F5] |
| Route | `/w/[workspaceId]/email-agent/replies/[replyId]`, route group `(app)`, inside the app frame (C1); rail area Email agent [06b · F5; C1 §4.1]. `?figure=<factId>` opens O5 [06b · F5, Overlays]. `?from=approvals` (E7 sends it, E7 §4.2), `?from=sent-replies` (F6, proposed) or `?from=complaints` (F8, proposed; F8-Q8) names the middle crumb; absent, it reads Approvals |
| Release | MVP (no flag): held internal replies and complaint replies [INV · F5; 02 · S4, N1, P40]. V1, flag `external_sends`: external replies and O6 [06b · F5, Flags; 02 · N2]. Built to the reference with the release at V1; 4.2 says what the MVP changes [02 · P25]. Alarm rows and change records among a figure's sources are V1 data; the page shows what the API returns (as D4-Q1) |
| Label | confirmed [INV · F5; board f5-reply-review]. The editor, the decided forms, the fallback and most response fields are **inferred**; section 6 marks each |
| Can see it | `replies.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. A care agent sees the replies of their assigned complaints only, by the module's query (ADR 0010; F5-Q4). A field engineer sees A8 |
| Can act on it | Each action follows the reply's `allowed_actions` [F3; 07 §11]. Approve and send, and reject: `approvals.decide.reply` (RV, MG); `approvals.decide.complaint_reply` (the approver named in J10, who may hold CA, RV or MG; MG when nobody is named [P40]); V1 `approvals.decide.external_reply` (MG) [07b · 4]. Edit: `replies.edit` (RV, MG). Open a figure or a source: anyone who can see the page. Open the email run: `agent_runs.read` (Readers). An author may approve their own reply (P33). The web never compares roles [0009 · C13] |

## 2. Reference

Designed: "Review and compose · F5 Reply review" [patterns · F5], the model for every review and compose page.
- Boards: `reference/extracted/boards/f5-reply-review.html`, `f5-reply-review--approved-and-sent.html` and `f5-reply-review--reject-dialog.html`.
- Screenshots at 1440 × 1220: `reference/screenshots/f5-reply-review--midnight.png`, `--daylight.png`, `--midnight--approved-and-sent.png`, `--daylight--approved-and-sent.png`, `--midnight--reject-dialog.png` and `--daylight--reject-dialog.png`.
- Measurements: `reference/extracted/measurements.json`, key `f5-reply-review` (page 1440 × 1220).
- Fidelity: the six captures match within 0.1 % (P13) at release V1 with `field` and `manager_pages` off (C1-5), against the reference set of backlog B3, with the Demo data badge masked (06 Q17), the viewport at the page height (C1) and the fixture clock `clockFixtures.referenceMorning`, 18 Nov 2026 · 08:40 Asia/Riyadh (D1-Q5). P58's corrections touch E7, D1 and E6, not F5.

Where the board and the plan part ways, F5 follows the board and says so:
- The "V1" tag beside "External reply" is a design note, never built [02 · S3]; the B3 set drops it.
- The meta line says "type confidence 96%" with no word, while I9 asks for a word with the percentage (F5-Q1).
- The gate checks are neutral pills with a check, not the passed green of 05 §3.3; their words carry the meaning, as D4's number check does.
- The release banner centres its icon (`items-center`), where the kit's banner aligns it to the first line.
- Once sent, the card keeps the title "Draft reply" and its "Written by CellScribe" line, as drawn.
- Times carry no visible zone; the zone is named in a tooltip and the accessible name (approved, P59).

## 3. Purpose, entry points and exits

Show a reply the email agent drafted, in its thread, with its recipients, the release rule that holds it and the source of every figure, so the named approver can approve and send it, edit it, or reject it with a reason [INV · F5].

- **Entry:** E7's "Review" and the item's title, with `?from=approvals` [E7 §4.2]; D1's Waiting for you rows [D1 §7]; M8 for a reply of any kind [06b · Emails]; O3's approvals [INV · O3]; F6's rows [06b · F5]; F3, as its spec sets.
- **Exits:** the crumbs to the Email agent area (its first entry the person may open [C1 §4.1]) and to E7, to F6 with `?from=sent-replies`, or to F8 with `?from=complaints`; "Open the email run" to F3 [board F5; 06b · F3]; O5, O7, and O6 in V1 (section 9); E4 from the partial strip; F4 from a failed send.
- **After a decision** F5 stays and shows the result, as the approved board draws it.
- **Its thread** is the message the draft answers, shown above the draft as drawn; earlier messages of the thread stay on F3 (inferred).

## 4. Layout

### 4.1 Desktop, measured at 1440 (Midnight, on the image)

Inside C1: main at (250, 65), 1180 × 1145, padded 20 × 28 × 40 under breadcrumbs, regions 20 apart [patterns · shell]. "About" marks a value read from the screenshot; the rest is measured or is the board's CSS.

| Part | Rule [board F5; 05b] | At 1440 | Kit and utilities |
| --- | --- | --- | --- |
| Header | Crumbs "Email agent / Approvals / Regulator desk"; 8 below, the title row (wraps, ends aligned, space between, gap 16). Title block, gap 6: `h1` "Reply to the regulator desk"; a row wrapping at 8: the outline Pill "External reply" (`send`), then "Management or regulator request · type confidence 96%" (13/20 Mist, tabular). At the end, tertiary "Open the email run" with a trailing `chevron-right` | 1124 × 86 at (278, 85); crumbs 20 high, gap 6; title row 58 at y 113 | `PageHeader`, `Breadcrumbs`, `text-page-title`, `gap-stack-tight`, `text-secondary text-text-muted tabular-nums` |
| Release banner | Info Banner, full width, centred: `lock` 16, then the bold lead-in and the rest | 1124 × 44 at (278, 191); padding 12 × 14, gap 10; icon at (292, 206); text 623 × 20 at (318, 203) | `Banner` info `items-center`; lead-in `text-secondary-bold` |
| Body | A row that wraps, gap 20, aligned to the top | 1124 × 915 at y 255 | `flex flex-wrap items-start gap-page-region` |
| Main column | `flex: 2 1 600px`, a stack, gap 16 | 723 × 767 at x 278 | `grow-2 basis-detail-main min-w-0 flex flex-col gap-4` |
| Aside | `aside`, `flex: 1 1 320px`, a stack, gap 16 | 381 × 915 at x 1021 | `grow basis-review-side min-w-0 flex flex-col gap-4` |
| Incoming email | `article` Card 18 × 20, gap 12. Head, wrapping at 8 × 16, start-aligned, space between: the neutral Avatar "SQ" and, 12 after it, the name (600 14/20) over the address (13/20 Mist); the time "Today 07:05" (13/20 Mist, tabular). The subject, `h2` at 600 15/22. The body at 14/22. The gate checks: neutral Pills with `check`, wrapping at 6, 12 below a hairline | about y 255 to 471 | `Card` `py-card-block px-card-inline gap-3`; `Avatar` neutral; `text-email-subject`; `text-prose`; `gap-mark-row pt-3 border-t border-border` |
| Draft reply | `article` Card 18 × 20, gap 14, accent border. Head: `h2` "Draft reply" over "Written by CellScribe at 07:22 · linked figures open their source rows" (12/16 Mist); the success Pill "6 of 6 figures match" (`circle-check`). The meta rows, gap 4, 13/20, 12 above a hairline: "Subject" and "Attached", labels in Mist. The text at 14/22, blocks 12 apart; a list group (its lead line, then a bulleted list indented 20, items 4 apart) 6 apart; figures are `FigureLink` reply. Actions, 14 below a hairline, centred, gap 8: primary "Approve and send" (`send`), secondary "Edit" (`pencil`), a spacer, danger-quiet "Reject". The hint, 12/16 Mist, pulled up 6 | about y 489 to 1021 | `Card` accent `border-card-accent py-card-block px-card-inline gap-card-loose`; `text-meta`; `gap-1 pb-3 border-b`; `gap-3`, `gap-stack-tight`, `ps-list-indent`; `pt-card-actions border-t`; `flex-1`; `-mt-action-hint-pull` |
| Recipients | `section` Card 16 × 20, gap 10: `h2`, then a `dl` grid (`auto`, then `1fr`), gap 8 × 14, 13/20, centred: "From", "To", "Cc" in Mist. "To" wraps the address anywhere, then the small warning Pill "Outside your company" (`globe` 12), gap 6 | about y 255 to 420 | `Card` side `py-4 px-card-inline gap-card-tight`; `gap-y-2 gap-x-meta-list`; Pill warning `sm`; `wrap-anywhere`, `gap-inline-mark` |
| Release | `section` Card 16 × 20, gap 12: `h2`, then the Timeline: steps 10 apart, each a 20 dot and, 10 after it, the title (500) with its time (Mist, tabular) over a Mist line | about y 438 to 672 | `Card` side `gap-3`; `Timeline` (done, current, to do) |
| Figures and their sources | `section` Card 16 × 20, gap 12: `h2`, then one `FigureSourceRow` per figure: the label and the figure (600 13/20, tabular) at the two ends, gap 8; 6 under them, `SourceLink` sm buttons or the outline Pill "No cause in the files" (dashed circle, 24 high), wrapping at 6 | about y 690 to 1170 | `FigureSourceRow`, `SourceLink` sm, `gap-mark-row`; Pill outline |
| Reject state | O7 as the board draws it: glass, 460 wide, 20 from the viewport's edges, centred, over the plain scrim; "Needs a person to answer" pressed | about 460 × 420 from x 490, centred on y 610 | O7's spec (section 9) |
| Approved state | The success Banner takes the release banner's box (`circle-check` in `success`); the actions and the hint go; the Timeline ends with "Approved by you" and "Sent", both done, one line each | the Draft card about 92 shorter, the Release card 20 shorter (worked out from the boards) | `Banner` success |

Daylight keeps the geometry on solid surfaces [05 §7].

### 4.2 What the MVP changes [02 · P25]

| Part | At V1, as drawn | In the MVP | Why |
| --- | --- | --- | --- |
| Kinds | External, internal and complaint replies | Internal replies that J10 holds (reviewer-first or an approve rule [N1; 07b · agent.release_rule]) and complaint replies. An external reply answers 404, so A9 shows | `external_sends` off; the MVP sends nothing outside the company [02 · N2; 07 §10] |
| Approve and send | O6 first, for an external reply | Decides at once | O6 is V1 [S4] |
| "Outside your company" | On an outside address | Never shown | as above |
| Release rule | "External reply: a manager approves" | "Complaint replies: the care lead approves" [board e7 waiting for others]; for an internal reply, J10's rule, such as "Analysis replies: a reviewer approves first" (**proposed**) | [02 · N1, N3, P40] |
| Type pill | "External reply" (`send`) | "Reply" (`mail`), "Complaint reply" (`message-square`) | E7 §4.2 |
| Sources | KPI rows, an alarm row, a change record | KPI rows only | alarms and changes are V1 data [INV · Release scope check] |
| Fixtures | `repliesFixtures.regulatorDesk` | `.complaintRiverside`, the complaint reply E7 shows waiting for the care lead ("Sector 7, Riverside", customer details masked, since 07:40); `.southRegionSent`, the reply E7 shows approved and sent by "You" at 07:41; `.analysisHeld`, set in tests. Their texts are **proposed**, from daily KPI facts only [DM1, DM2] | the same items as E7's fixtures, so the pages agree |

### 4.3 Forms the board does not draw (inferred)

- **Editing**, as D4's note editor (D4-Q10): "Written by CellScribe…" gives way to the label "Reply text"; the text becomes a `Textarea` (`text-prose`, as tall as the text) with the help "Figures are checked against the source rows again when you save." The subject, the attachment and the recipients stay as they are: recipients come from the workspace's lists [PLAN · Guardrails], and "Wrong recipients" is a reason to reject [board reject]. The actions become primary "Save the reply" and secondary "Cancel"; the hint hides.
- **Fallback.** After two failed checks the reply is the API's fixed sentence, then a compact facts table, "Fact" and "Value", each value a `FigureLink` reply [07 §10].
- **Held back.** A compact warning Banner sits above the actions; the head's Pill turns warning (section 8).
- **Decided.** The banner's forms of section 8 replace the release banner; the Timeline adds the decision and the send.

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader` with `Breadcrumbs`, `Card` (accent; side padding), `Avatar` (neutral, *screens* F5), `Pill` (outline, success, neutral, warning `sm`), `Banner` (info, success, warning, critical; compact), `Button` (primary, secondary, tertiary, danger-quiet), `FigureLink` reply, `SourceLink` sm, `FigureSourceRow`, `Timeline` (done, current, to do, and the failed step of P64), `Field`, `Textarea`, `Table` compact, `Toast`, `Tooltip`, `VisuallyHidden`, `Skeleton`, `LoadingState`, `ErrorState`, `PartialData`, `WaitingForApproval`, `ActionButton`, `Gate`, `SectionBoundary` [06 §8, §9, §14]. FigureLink reply, SourceLink, FigureSourceRow and Timeline are approved (P14).
- **Kit state, approved (P65): Timeline `stopped`** (F5-Q2). Purpose: a step that ended the release without sending, a rejection or an expiry. Form: the dot `bg-surface-3 text-text-muted` with `x` (rejected) or `clock` (expired), from existing tokens as P64's failed step is. Extends the Cards board's timeline.
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `send`, `chevron-right`, `lock`, `check`, `circle-check`, `pencil`, `globe`, `clock`, `circle-x`, `triangle-alert`, `mail`, `message-square`, `x`, and the local dashed circle.
- Code home: feature `email-agent` [06 §2.2]. `components/`: `reply-header.tsx`, `release-banner.tsx`, `incoming-email-card.tsx` and `gate-check-pills.tsx` (F3 and F7 share them inside the feature), `draft-reply-card.tsx`, `reply-text.tsx`, `reply-editor.tsx`, `reply-actions.tsx`, `recipients-card.tsx`, `release-timeline-card.tsx`, `figure-sources-card.tsx`. `services/replies-service.ts` with `.mock.ts` and `.http.ts`; `store/reply-store.ts`, one per reply in the workspace's registry [06 §6.3]; `hooks/use-reply.ts`; `schemas/reply-edit-schema.ts`. `SafeEmailBody` is a kit component, `components/ui/safe-email-body.tsx`, with its sanitiser (DOMPurify, P131) in `lib/email-html/`, so F3, F7, F8 and O6 use the same file (P132; F5-Q5). The decision call sits in `replies-service`, as D4's sits in `notes-service`, until 06 Q20 places O6 and O7, both `approvals`'. Copy namespace `email-agent` [06 §12].

## 6. Data

Instants arrive in UTC and show in the workspace zone, named as P59 sets (06 §12). Figures use tabular numerals with their units; a missing figure is "—" with its reason, never 0.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Reply | `id`; `kind` `reply`, `complaint_reply`, `external_reply` (V1); `version` | — | the type Pill (4.2); `version` as the `ETag` | `GET /v1/workspaces/{ws}/replies/{replyId}` (**inferred**: no source endpoint reads a draft [04 §4, §9.3]; `agent.draft` [07b · 1]); F5-Q3 | `features/email-agent/mocks/replies.fixtures.ts` · `repliesFixtures.regulatorDesk`, with the ID that E7's external-reply card targets |
| Title, crumb | display text | — | `h1` "Reply to the regulator desk"; crumb "Regulator desk" | → `title`, `thread_label` (**inferred**: display text from the API, as E7-Q2 (a)) | as drawn |
| Email type, confidence | enum of the seven types [INV · F1]; integer | % | "Management or regulator request · type confidence 96%" (F5-Q1); type words in the namespace (proposed) | → `email_type`, `type_confidence_pct` (**inferred**; the classifier's type and confidence [PLAN · Step by step]) | 96 |
| Email run | uuid | — | "Open the email run" to F3 | → `email_id` (inferred) | as drawn |
| Incoming message | `sender_name`, `sender_address`; `received_at`; `subject`; `body` (`html` or `text`) | — | Avatar initials from the first letters of the first two words ("SQ"), as C1's; "Today 07:05", "Yesterday 21:40", else "17 Nov · 07:05" (proposed, `lib/format`); the body sanitised before display [MP 6.9] (F5-Q5) | → `message` (**inferred**; `intake.mail_message` [DID · Mail and the agent]) | "Service Quality Desk", "quality.desk@regulator.example", 04:05 UTC, the board's subject and text; `.unsafeHtml` (a script, an inline handler, a remote image, a link) |
| Gate checks | array `{ label, passed_by }`, `passed_by` `gate` or `release`; `released_by_name` | — | neutral Pills with `check`: "Sender on the allowlist", "Sender authenticated", "No attachments" or "{n, plural, one {1 attachment checked} other {# attachments checked}}" (proposed); a check passed by a release from quarantine reads "Released from quarantine by {name}". `gate-check-pills.tsx` also takes the failed form (critical Pill with the circle and cross, as F7 draws it) and the not-checked form (outline Pill with the dashed circle, for example "Authentication not checked"), with each check's state `passed`, `failed` or `not_checked` | → `message.gate_checks` (**inferred**: the gate verdict and `released_by` on `intake.mail_message` [07b · 2]) | the board's three |
| Subject, attachments | text; array `{ name }` | — | "Subject" and "Attached" rows; with no attachment the row is left out (proposed) | → `draft.subject`, `draft.attachments` [07b · agent.draft] | "Re: North region: service availability for week 46"; "North_week46_availability.xlsx" |
| Text | blocks (paragraph, list) of segments `{ text }` or `{ figure: { text, fact_id, check } }`; `check` `match` or `held` | — | `text-prose`; a matched figure is a `FigureLink` reply; a held figure is never shown | → `draft.body` (**inferred**, as D4's note body; `body jsonb` [07b · agent.draft]) | the board's text and its six figures: 99.31%, 0.62%, 3, 97.8%, 98.4%, 98.9% |
| Author | `{ kind: model or person, name }`; `written_at` | — | "Written by CellScribe at 07:22 · linked figures open their source rows"; after an edit "Edited by {name} at {time} · …" [02 · P33] | → `draft.written_by`, `draft.written_at` [07b · agent.draft] | 04:22 UTC; `.edited` |
| Number check | `{ matched, total, mismatches: [{ figure, source_value }] }` | figures | Pill "6 of 6 figures match"; held back as section 8 | → `draft.number_check` (inferred for drafts; [04b · ai.number_check]) | 6 of 6; `.figureHeld` (0.62% written where the rows say 0.64%, proposed) |
| Fallback | `{ sentence, facts: [{ label, value, unit, fact_id }] }` or null | — | 4.3 | → `draft.fallback` (**inferred**, 07 §10) | `.fallback` |
| Recipients | `from_label`; `to[]` and `cc[]` of `{ label, external }` | — | the `dl`; "Outside your company" when `external`; a list shows its name | → `recipients` (**inferred**; recipient-list IDs only [ARCH · Agent design]; list `kind` [07b · 2]) | "North operations mailbox"; "quality.desk@regulator.example", external; "North region operations team" |
| Rule and approver | `rule_label`, `approver_label`: display text; `waiting_for_you` | — | the banner's lead-in and second sentence; the waiting step's line | → `approval` (**inferred**: the rule that holds the reply [02 · N3, S4]; E7-Q2, E7-Q3) | "External reply: a manager approves"; waiting for you |
| Approval | `id`, `status`, `decision`, `requested_at`, `decided_by { id, name }`, `decided_at`, `reason_label`, `content_hash` | — | the banners of section 8; "you" when the ID is the signed-in user's | → `approval` [07b · workflow.approval] | requested 05:00 UTC (08:00, so "40 min"); `.regulatorDeskSent` decided 05:14 UTC by the Manager |
| Delivery | `status` `not_sent`, `sending`, `sent`, `failed`; `sent_at`; `attempts` | tries | the send step and the banners | → `delivery` (**inferred**; `delivery.outbound` has no endpoint [04 §9.3]) | `.regulatorDeskSent` sent 05:14 UTC; `.sending`, `.sendFailed` |
| Steps | array `{ kind, state, at, by_name, by_you, line }`; `kind` drafted, checked, edited, waiting, approved, rejected, expired, sending, sent, send_failed; `state` done, current, to do, failed, stopped (approved, P65) | — | Timeline; clock times "07:22"; a waiting time "40 min" by E7's formatter | → `steps` (**inferred**: built by the API from the run, the approval and the delivery [07 §10, §11]) | the board's four; `.regulatorDeskSent`'s four |
| Figures and sources | array `{ fact_id, label, value, unit, sources: [{ fact_id, label }], no_cause }` | the KPI's unit; cells | `FigureSourceRow`: "Availability, North" · "99.31%"; SourceLink labels as given; `no_cause` gives "No cause in the files" | → `figures` (**inferred**; the facts packet [07 §10]) | the board's six rows, labels as drawn ("kpi row 174", "change CHG-2291") |
| Marks | `partial { files_loaded, files_expected, load_id }` | files | the strip (section 8) | → marks [06 §6.4] (inferred for replies [ARCH · When things go wrong]) | `.partial` (3 of 4) |
| Allowed actions | `approve`, `reject`, `edit`, each with a reason when absent | — | `ActionButton`'s disabled form | → `allowed_actions` [F3]; reasons from `required_roles` [0009 · C13] | all three for the Manager; none on `.complaintRiverside`, which waits for the care lead |
| Me | user, zone, capabilities, flags | — | gates; the zone (P59) | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Muhammad Aziz, Manager, Asia/Riyadh), `.reviewer` (**proposed**), `.engineerNoApprovals`, `.viewer`, `.careAgent`, `.mvpRelease` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.approvalAlreadyDecided` (409), `.contentChanged` (412) |

- **Approve:** `POST …/approvals/{approvalId}/decision` with `{ "decision": "approved", "content_hash" }` and an `Idempotency-Key` made once per click [07 §11; 06 §6.4]; the hash as E7 sends it (E7-Q5). An external reply posts only after O6 confirms (V1).
- **Edit:** `PATCH …/replies/{replyId}` with `{ "body" }` and `If-Match` (**inferred**), allowed with `replies.edit`, or with `complaints.reply` on a complaint reply assigned to the caller (F8 §1, P221; batch 5.7); the answer is the new draft version with its content hash and number check [07 §11.5].
- **Reject:** O7's write [INV · O7].
- **Mocks.** A mock decision changes the in-memory copy: the approval is decided by "You" at the clock's time, delivery is sent the same minute, the steps follow, and `approval.decided` and `reply.updated` are raised, so E7, D1 and C1's count agree [06 §7]. The approved capture uses `.regulatorDeskSent` (08:14), not a mock write at 08:40.
- **Live updates** [06 §6.5]: the store follows `approval.requested` and `approval.decided` for its approval, `reply.updated` for the reply (**inferred**: 07 §8 names no reply event), and `reset`.
- **Scenarios:** default `.regulatorDesk`; release MVP `.complaintRiverside`; partial `.partial`; slow; error (503); no permission (403). Empty and stale return the default: a reply has no empty form, and its figures are tied to its facts packet. Set in tests: the other fixtures.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a figure's source | A `FigureLink` in the text or the facts table | Sets `?figure=<factId>`; O5 opens | anyone who can see the page | none | O5 opens | O5's spec |
| Open source rows | A `SourceLink` | The same: each source line passes its own fact ID, `?figure=<that line's factId>`, as D4 does (1C, overlays); O5's spec shows an alarm row or a change record (V1) | as above | none | O5 opens | O5's spec |
| Approve and send | Primary "Approve and send" | Posts the decision; the decision job sends M6 in the same thread [07 §11; S4]. A reply with a figure held back cannot be approved until it is edited or rewritten: P61 applies to replies by its own reason, nothing goes out with a figure the check refused, and the board's hint says so (inferred) | `approve` in `allowed_actions`, which the API withholds while a figure is held | none for an internal or complaint reply; O6 for an external reply (V1, `external_sends`) [INV · O6] | The success banner replaces the release banner; the actions go; focus moves to the banner (section 8) | Section 8; with O6, its spec |
| Edit | Secondary "Edit" | The editor opens in place (4.3); focus moves into the text | `replies.edit` and `edit` allowed | none | — | — |
| Save the edit | Primary "Save the reply" | `PATCH`; the text, the author line, the number check and the steps update | as Edit | none | Toast "Reply saved"; announced "Reply saved. Number check: {matched} of {total} figures match." | Critical banner in the editor "**Couldn't save the reply.**" with the cause line; the text is kept. 412 and 422: section 8 |
| Cancel the edit | Secondary "Cancel" | Back to the reply without the edit; unsaved text is kept per P35, and leaving raises the unsaved-changes guard [06 §10] | — | none: the person's own choice | Focus returns to "Edit" | — |
| Reject | Danger-quiet "Reject" | Opens O7 for the reply's approval | `reject` in `allowed_actions` | O7 is the form | O7's; then the rejected banner | O7's |
| Open the email run | Tertiary, header | F3 for `email_id` [06b · F3] | `agent_runs.read` | none | F3 opens | Disabled with its reason [06 §8] |
| Open a crumb | "Email agent"; "Approvals" or "Sent replies" | The area's first entry; E7 or F6 | `approvals.read`; `replies.read` | none | The page opens | — |
| Open data health | Partial strip, tertiary sm | E4 for `load_id` | `loads.read` | none | E4 opens | Hidden when not allowed (as D1) |
| Open the processing queue | Send-failed banner, tertiary sm | F4, where the failed send job can be retried [INV · F4] (inferred) | `jobs.read` | none | F4 opens | Hidden when not allowed |
| Retry | The error state's "Retry" | Reloads the reply | `replies.read` | none | The page fills | The error stays, with its reference |

- While a decision or a save is pending, its button shows its loading form and the other actions are disabled, so one click sends one request.
- A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8]: "Needs the {roles} role.", built from `required_roles`, such as "Needs the Manager role." on an external reply; "This reply waits for {approver}."; "A figure doesn't match its source rows." (P61).

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default (waiting for you) | The read answers; `waiting_for_you` | Crumbs "Email agent", "Approvals", "Regulator desk". Title "Reply to the regulator desk"; Pill "External reply"; "Management or regulator request · type confidence 96%"; "Open the email run". Banner "**External reply: a manager approves.** You are the named approver. Nothing is sent until you approve." Incoming: "SQ", "Service Quality Desk", "quality.desk@regulator.example", "Today 07:05", "North region: service availability for week 46", "Please send the weekly service availability and dropped-call rate for the North region for week 46. List any cell below the 99.0% availability target and the reason for it."; "Sender on the allowlist", "Sender authenticated", "No attachments". Draft: "Draft reply", "Written by CellScribe at 07:22 · linked figures open their source rows", "6 of 6 figures match"; "Subject" "Re: North region: service availability for week 46"; "Attached" "North_week46_availability.xlsx"; "Dear Service Quality Desk,"; "For week 46 (9 to 15 Nov), service availability in the North region was 99.31%, above the 99.0% target. The dropped-call rate was 0.62%."; "3 cells were below the availability target during the week:"; "NR_0174_1 at 97.8%: a power outage on 12 Nov, restored the same day"; "NR_0233_2 at 98.4%: planned maintenance on 13 Nov"; "NR_0390_3 at 98.9%: the cause is still being investigated"; "The cell-by-cell table is attached."; "Kind regards," "North region network operations"; "Approve and send", "Edit", "Reject"; "If you change a figure, it is checked against the source rows again before the reply can go." Recipients: "From" "North operations mailbox"; "To" "quality.desk@regulator.example" "Outside your company"; "Cc" "North region operations team". Release: "Drafted" "07:22" "Read-only queries on week 46 files"; "Number check passed" "07:22" "6 of 6 figures match the source rows"; "Waiting for you" "40 min" "External reply: a manager approves"; "Send". Figures: "Availability, North" "99.31%" "kpi_weekly_wk46.csv · 956 rows"; "Dropped-call rate" "0.62%" the same; "Cells below target" "3" "kpi_weekly_wk46.csv · 3 rows"; "NR_0174_1" "97.8%" "kpi row 174", "alarms_wk46.csv · row 1,028"; "NR_0233_2" "98.4%" "kpi row 233", "change CHG-2291"; "NR_0390_3" "98.9%" "kpi row 390", "No cause in the files" [board f5-reply-review] | default |
| Approved and sent | `decided`, `approved`; delivery `sent` | Success Banner "**Approved by you and sent at 08:14.** The reply and its sources are kept in the audit log." Timeline "Approved by you" "08:14"; "Sent" "08:14". By someone else: "**Approved by {name} and sent at {time}.** …" [board f5-reply-review--approved-and-sent] | `.regulatorDeskSent` |
| Sending | Approved, delivery `sending` | Info Banner (`clock`) "**Approved by you at 08:14.** Sending the reply now." Step "Sending" current. On send, announced "Reply sent." (proposed) | `.sending` |
| Send failed | Delivery `failed` after three tries [ARCH · When things go wrong] | Critical Banner "**Not sent.** Approved by you at 08:14; delivery failed after three tries. The reply stays here." with tertiary sm "Open the processing queue"; step "Send failed" in the failed form (P64) (proposed) | `.sendFailed` |
| Waiting for others | Pending, not for this person | Banner "**{rule}.** Waiting for {approver} since {time}. Nothing is sent until they approve."; step "Waiting for {approver}" with its waiting time; actions disabled: "This reply waits for {approver}." With no decide capability the same banner names who decides, so no view-only banner is added | `.complaintRiverside` ("Complaint replies: the care lead approves", "Care lead", 07:40) |
| Rejected | `rejected` | Info Banner (`circle-x`) "**Rejected by {name} at {time} · {reason}.** Nothing was sent."; step "Rejected by {name}" (stopped, approved P65); last step "Not sent". For a complaint reply the banner adds "It went back to {careAgent} to edit." and the draft returns to F8 with its reason (approved, P67; deviation D3) | after O7; `.rejected` |
| Expired | `expired` [07 §11.7] | Info Banner (`clock`) "**Nobody decided this reply before its approval expired.** Nothing was sent."; step "Expired" (stopped) | `.expired` |
| Figure held back | A mismatch | Warning Pill (`triangle-alert`) "5 of 6 figures match"; compact warning Banner above the actions: "**Number check:** 5 of 6 figures match the source rows. Held back: {figure}; the source rows say {source_value}." One "Held back" sentence per mismatch [DID · Components]; the figure is not in the text; step "Number check held a figure back" (failed, P64). "Approve and send" disabled with "A figure doesn't match its source rows."; "Edit" enabled (P61) | `.figureHeld` |
| Fallback | Two failed checks | The API's fixed sentence and the facts table [07 §10] | `.fallback` |
| Not enough data | A figure's cause is not in the files | Outline Pill "No cause in the files" in its row, as drawn; the text says so in the agent's words [INV · States] | default (NR_0390_3) |
| Partial data | `partial` | `PartialData` strip under the release banner: "**Partial data.** 3 of 4 files loaded for 17 Nov; the reply is marked partial." with tertiary sm "Open data health" (proposed) | partial |
| Editing; validation | After "Edit"; empty text or 422 | 4.3; under the field "Write the reply before you save it." or the API's message; the text is kept | after Edit |
| Changed | 412 on a decision; on a save | Warning Banner in the Draft card: "**This reply changed since you opened it.** It now shows the latest version; review it before you decide." On a save: "**This reply changed since you opened it.** Your text is kept; check the latest version, then save again." | `problemFixtures.contentChanged` |
| Already decided | 409 [07 §11] | Status toast "Someone already decided this reply. It now shows the latest state."; the reply reloads | `problemFixtures.approvalAlreadyDecided` |
| Decision failed | Time-out, network, 5xx; 403; 429; 404 | Alert toast "Couldn't approve the reply. The request timed out." with "Retry" (same key). 403: "You don't have access to approve this reply."; `/v1/me` refreshes and the button turns disabled. 429: "Too many requests. Try again in {seconds} seconds." 404: status toast "This reply no longer exists." | error, then Approve |
| Loading | First load | No copy. Skeletons in each part's shape: the crumbs and a 28 title, a 24 pill and a 12 line; a 44 banner; the incoming card (a 32 circle, two 12 lines, a 16 subject, three 14 lines, three 24 pills); the Draft card (two head lines and a pill, two 12 lines, eight 14 lines, a 40 row); Recipients (three 20 rows); Release (four steps: a 20 circle, two 12 lines); Figures (six rows: a 20 line, a 24 block). `aria-busy="true"` on each | slow |
| Error | The read fails | In the main column, `ErrorState`: "Couldn't load this reply" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry". The aside does not show | error |
| Rate limited | 429 on the read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Not found | 404, or a V1 kind with its flag off | A9 in place [06 §3.3; F4] | set in tests |
| No permission | No `replies.read`, or 403 | A8 in place; a missing action capability shows the action disabled with its reason | no permission |
| Not applicable | Empty, Stale, Offline | No empty form (a missing reply is 404); the figures are tied to their facts packet; offline is the field app's [06 §9] | — |

Someone else's decision or edit arrives live and is announced: "{name} approved this reply.", "{name} rejected this reply.", "{name} edited this reply."; an open edit keeps its text and meets the 412 banner on save.

## 9. Overlays and emails

| Overlay | Trigger | Opens | Passed | On close |
| --- | --- | --- | --- | --- |
| O5 Figure source | A `FigureLink`, a facts-table value, a `SourceLink` | Over F5, in O5's form | `?figure=<factId>` [06b · Overlays] | The parameter goes; focus returns to the trigger. An address holding `?figure=` opens O5 over the loaded page |
| O6 Confirm external send (V1, `external_sends`) | "Approve and send" on an external reply | O6's form | the approval ID, the reply ID and the content hash shown [06b · O6] | Nothing is sent until O6 confirms; then the page shows Sending or Approved and sent. On cancel, focus returns to the button |
| O7 Reject with reason | "Reject" | A dialog centred over the plain scrim, 460 wide [board F5 reject; 02 · DS2] | the approval ID, the subject type, the label ("the regulator desk") | After a rejection the reply reloads and focus goes to the banner; on cancel, focus returns to "Reject" |

- The reject capture presses "Needs a person to answer". The board's copy for O7: "Reject the reply"; "Nothing is sent. The regulator desk email goes back to the queue with your reason."; "Reason"; chips "A figure is wrong", "Needs a person to answer", "Wrong recipients", "Other"; "Anything to add?" with "Say what should change"; "Cancel" and the danger "Reject reply". O7's spec owns its reasons per subject type [02 §6; E7-Q8]; where O5, O6 and O7 keep their data is 06 Q20.
- The frame's O1 to O4 and O14 (C1). O4's help (**proposed**): "Review a reply before it leaves CellScribe: the email it answers, who receives it, the rule that holds it and the source of every figure."
- **Emails.** M8 links here for a reply of any kind [06b · Emails]. Approve and send starts the decision job, which sends M6 to the sender in the same thread and to the approved list only [07 §11; INV · M6; PLAN · Step by step]. A rejection sends nothing [board F5 reject]. F5 sends nothing itself.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The side column keeps 381, its 1440 width; at 1920 the main column is 1063. The email and reply text fill their cards until batch 3.2 keeps them as wide as at 1440, 680 (approved, P171) |
| Desktop, 1280 and up | 4.1. At 1280 (984 inside) the columns are about 629 and 335 wide, side by side (worked out from the bases); padding 28 [02 · DS4] |
| Laptop, 1024 to 1279 | Icon rail, padding 24. Side by side from 1052 (940 inside); below it the aside wraps under the main column at full width, its cards in their order |
| Tablet, 768 to 1023 | Menu sheet, padding 24. Side by side from 988; stacked below. Hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16; one column in DOM order. The header link wraps under the title. The release banner aligns its icon to the first line, as the kit's banner does. The incoming head wraps, the time under the sender. The three actions each take a full-width row in DOM order (proposed); the hint under them. Recipients keep their two columns; addresses wrap anywhere. O7 as its spec sets |

Every control keeps its drawn size and grows its hit area to 44 on coarse pointers [02 · DS5]. Test widths 1920, 1440, 1280, 1024, 768 and 390; at 320 nothing scrolls sideways.

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page | Arrival | The frame's fade with the 8 px rise, `--dur-panel` [C1] | Fade |
| Banner, actions, Timeline | A decision, a send | Swap in place | The same |
| Editor | Open, close | Swap in place | The same |
| Buttons, figure links, source links | Hover, press | Colour at `--dur-fast` | The same |
| Busy button | Waiting for the decision or the save | The icon spins (`animate-spinner`) | Still icon |
| O5, O6, O7 | Open, close | Scale 0.98 to 1 with a fade over the plain scrim, `--dur-panel` (their specs) | Fade |
| Toasts; tooltips | Show, hide | Slide at `--dur-panel`; fade at `--dur-menu` | Fade; instant |
| Skeletons | Loading | The export's pulse, 1.6 s | Still |

No card lifts, since none is clickable as a whole. Pills and steps change without motion.

## 12. Accessibility

- **Structure.** `main` holds the `h1`; document title "{title} · CellScribe", set once the reply loads. The two main cards are `article`s labelled by their `h2`, the aside's cards `section`s, as the board marks them; the Recipients `dl` pairs each label with its value.
- **Release banner.** `role="status"`, as drawn, so the decided form that replaces it is announced politely; its icon is hidden. Focus moves to it after a decision (`tabindex="-1"`).
- **Timeline.** An ordered list; each step names its state in words through `VisuallyHidden` ("done", "current", "not yet", "failed", "stopped"), since the dot shows it by icon and colour.
- **Model text apart from facts** [INV · E]: "Written by CellScribe" marks the model's text; the number check, the gate checks and the figures card are code's. FigureLink "{figure}, open its source", `aria-haspopup="dialog"`; SourceLink "Open the source rows: {label}"; the outline Pill reads its words, the dashed circle hidden.
- **Incoming email.** Sanitised before display [MP 6.9]: no script, style, form, frame, remote image or active link reaches the page (F5-Q5). It is never announced live.
- **Times** are `time` elements. "Today 07:05" carries the Tooltip "18 Nov 2026 · 07:05, Asia/Riyadh (UTC+03:00)" and that accessible name; the other times end their accessible names with "Asia/Riyadh time" (P59).
- **Keyboard order.** Crumbs; "Open the email run"; the banner's link when it has one; the figures in the text, in reading order; "Approve and send", "Edit", "Reject"; then the aside's source links. The editor takes focus on open; Escape does nothing in it, so no text is lost by accident.
- **Live region.** One polite `role="status"`: "Reply saved. Number check: {matched} of {total} figures match.", "Reply sent.", "{name} approved this reply." Toasts `role="status"`, failures `role="alert"`. Disabled actions expose their reason through `aria-describedby`.
- **Focus, contrast and surfaces.** `focus-visible:focus-ring` on every control; AA in Midnight and Daylight, including the 11 px mono source links, the small warning pill and the figure-link fill on glass, and the to-do dot's ring at 3:1 [05 §13]. Cards turn solid with reduced transparency or "solid surfaces" (P43).

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | At 1440, release V1, the default, approved-and-sent and reject-dialog states match their references within 0.1 % in both themes, with section 2's settings | Playwright: "F5 matches the reference at 1440 in both themes (V1)", one per state |
| 2 | The header is 1124 × 86 at (278, 85); the banner 1124 × 44 at (278, 191); the main column 723 wide at (278, 255); the aside 381 × 915 at (1021, 255) | Playwright: "F5 places its regions as measured" |
| 3 | At MVP an external reply shows A9, O6 is not mounted, and a complaint reply and a held internal reply decide at once | "F5 reviews internal and complaint replies at release MVP" |
| 4 | Approve and send posts one decision with an `Idempotency-Key` and the content hash; the success banner shows, the actions go, focus lands on the banner; E7, D1 and the rail count change together | Playwright: "F5 approves and sends a reply" |
| 5 | On an external reply (V1) "Approve and send" opens O6 and nothing is posted until O6 confirms | "F5 confirms an external send with O6" |
| 6 | Each figure and source link opens O5 with `?figure=`; closing removes it and restores focus; a shared address opens it | "F5 opens each figure's source rows" |
| 7 | A held figure shows the warning pill and banner, is absent from the text, and disables "Approve and send" with its reason while "Edit" works (P61) | "F5 holds back a reply whose figure fails the number check" |
| 8 | Saving an edit sends `If-Match`, shows "Edited by you" and the new check; 412 keeps the text with its banner; 422 shows under the field | "F5 edits the reply and keeps the text on a conflict" |
| 9 | Reject opens O7 with the approval; afterwards the rejected banner and steps show; cancel returns focus | Playwright: "F5 rejects a reply through O7" |
| 10 | Without an action in `allowed_actions` its button is disabled, focusable and gives its reason; an engineer and a viewer can act on nothing | "F5 explains the actions a role cannot take" |
| 11 | Waiting for others names the approver and since when, and disables the decision | "F5 shows who must approve and since when" |
| 12 | 409, 404, 403 and 429 on a decision give section 8's copy, and 409 reloads | "F5 handles a failed decision" |
| 13 | `.unsafeHtml` renders no script, handler, remote image or active link | "F5 sanitises the incoming email before display" |
| 14 | The crumbs open the Email agent area and E7, F6 with `?from=sent-replies`, or F8 with `?from=complaints`; Email agent is current | "F5 shows its breadcrumbs and marks Email agent" |
| 15 | "Open the email run" opens F3 for the email | "F5 opens the email run" |
| 16 | Sending, sent and send failed show their banners and steps; a live `reply.updated` moves between them | "F5 shows the send state" |
| 17 | Someone else's decision reloads the reply and is announced | "F5 follows live decisions" |
| 18 | Partial data, the fallback and "No cause in the files" show as section 8 | "F5 marks partial data, the fallback and missing causes" |
| 19 | Loading shows skeletons with `aria-busy`; a failed read shows the error and Retry; 403 shows A8; 404 shows A9 | "F5 shows loading, error, access denied and not found" |
| 20 | Times name the zone in a tooltip and the accessible name, with no new visible text | "F5 names the time zone without new visible text" |
| 21 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "F5 at the test widths" |
| 22 | Keyboard order as section 12; focus after a decision on the banner | Playwright: "F5 works by keyboard" |
| 23 | No serious or critical axe violation in both themes, in default, approved, editing and with O7 open | Playwright: "F5 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §2):**

- **F5-Q2 · P65 (F5, G2):** approved: F5's timeline 'stopped' step, and G2's `BrandMark` with a 160 px logo width cap.

**Approved by the user on 24 Nov 2026 (02c §10):**

- **P160:** the Midnight approved-and-sent capture is a recorded exception at 0.109 %.
- **P165:** approving an external reply stays held on a live data source until O6 exists (backlog B62); mock builds send as drawn.

**For the architect (02b §2):**

- **F5-Q3 · The reply read** (joins "The email agent's reads": a composed reply read with a stable reply ID). No source endpoint reads a draft or a sent reply. (a) One composed `GET …/replies/{replyId}` from the agent module, with the message, gate checks, draft, recipients, approval, delivery, steps and figures; `replyId` stays the same across draft versions, so M8, E7 and F6 links never go stale; `PATCH` writes a new version. (b) The web composes threads, agent runs and approvals. Recommendation: (a): the steps and rules are the API's [06 §1].
**Settled by ADR 0010 (20 Nov 2026):**

- **F5-Q3 · ADR 0010:** (a); `PATCH` carries its version and answers 412 on a mismatch; one reply ID across versions.
- **F5-Q4 · ADR 0010 (E7-Q4):** (a); care agents gain the reads, limited to their assigned complaints by the module's query.
- **F5-Q5 · ADR 0010:** (a) for F3 and F5: sanitise at read, strip inline styles, show in a sandboxed frame; remote images never load and links show as text. 06 §16 is updated.
- **F5 · O6-Q1 · ADR 0010:** (a); the send job re-renders and refuses a changed hash.

**For a later step:**

- **F5-Q6 · Contract** (step 2.5): the reply read and write, the decision's content hash against D4's `If-Match`, `reply.updated`, `?from=`, and section 6's inferred fields.
- **F5-Q7 · The editor** joins D4-Q10's review at step 2.3; whether the subject can be edited is settled there. Opening the attachment from F5 is in no source; O6 (V1) and M6's spec show attachments.
- **F5-Q8 · O7's reasons** per subject type, with E7-Q8: the board's "Needs a person to answer" and "Wrong recipients" are reply reasons.

**Settled in the group review (main thread, 20 Nov 2026):**

- **F5-Q1 · The email type's confidence:** the type confidence stays a percentage, as drawn; I9 covers likely causes.

**Built in batch 3.2** (25 Nov 2026):

- The reply's text is a draft in the tab (P35, P180), with its version; reopening the editor still says when the reply changed.

# O7 · Reject with reason

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan, [ARCH · heading] for the System Architecture and [DID · heading] for the Database and Interface Design. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O7 · Reject with reason [INV · O7] |
| Opened from | MVP: E7 "Reject" on a card; D4 "Reject" in the Note card; F5 and F3 "Reject" on a draft; G2 "Reject" in the waiting banner (settled, 02b §2); J11 "Reject" in a waiting change, over its drawer. V1: G3 "Reject" (`compliance_packs`); an external reply on E7, F5 and F3 (`external_sends`); a P1 ticket on E7 and F3 (`p1_tickets`). V2: D14 "Reject" (`change_proposals`). Section 3 holds every opener [06b · O7; each opener's §9]. H1 opens none: Review leads to the item (H1-Q5) |
| URL state | None [06b · O7]. Back leaves the page as usual; what was typed is kept as a draft for that approval (P35) |
| Release | MVP, no flag [INV · O7]. Each subject type follows its own flag; with the flag off the API returns no such item, so no opener offers it [F4] |
| Label | confirmed [INV · O7; boards e7, d4, f5 reject]. The three drawn reason lists are confirmed; the others are approved, P100; the reason code and the draft are **inferred** |
| Can see it | Whoever sees an enabled "Reject": `reject` in the item's `allowed_actions` [F3; 07 §11.3] |
| Can act on it | The same, over the subject type's capability [07b · 4]: `notes.approve` (RV, MG [P3]); `approvals.decide.reply` (RV, MG); `approvals.decide.complaint_reply` (the approver named in J10, CA, RV or MG; MG when nobody is named [P40]); `approvals.decide.report` (RV, MG); `approvals.decide.recipient_list_change` (WA, never the author [P33]); V1 `approvals.decide.external_reply` and `.compliance_pack` (MG), `.ticket` (RV); V2 `.change_draft` (RV). The web never compares roles [0009 · C13] |

## 2. Reference

- Drawn three times, each a capture that must match at 1440 in both themes within 0.1 % (P13) as part of its opener's set:
  - `reference/extracted/boards/e7-approvals--reject-dialog.html`; `reference/screenshots/e7-approvals--midnight--reject-dialog.png`, `e7-approvals--daylight--reject-dialog.png`;
  - `d4-issue-analysis--reject-the-note.html`; `d4-issue-analysis--midnight--reject-the-note.png`, `--daylight--reject-the-note.png`;
  - `f5-reply-review--reject-dialog.html`; `f5-reply-review--midnight--reject-dialog.png`, `--daylight--reject-dialog.png`.
- The Dialogs and feedback board draws a fourth form, "Reject with a reason · A short list first; the note is optional.": the title "Reject this note?", the line "NR_0412_2 · PSCell change success · 17 Nov", radio rows "The cause is wrong", "A figure is wrong", "The note isn't needed", "Something else", the field "Note (optional)" with "What should it have said?", the help "Your reason is stored and retrains the models.", and "Cancel" and "Reject note" [board dialogs-and-feedback]. The three screen boards outrank it for look; its radio semantics and its "optional" rule are kept (sections 7 and 12).
- Pattern: Overlays, the Dialogs board; DS2 sets 460 for form dialogs [02 · DS2]; scrim and glass as P41 and P56 set.
- Departures (each settled by an approved decision, or asked in section 13): the reason lists (O7-Q1, E7-Q8, F5-Q8); captures use the scenario's pressed chip, while a fresh O7 opens with none pressed (section 8).

## 3. Purpose, entry points and exits

Record why a person refuses an item that waits for their approval, so nothing is sent, the item goes where its rule sends it, and the reason is stored for the learning loop [INV · O7; PLAN · Approval and feedback; 07 §11.6].

| Opener | Subject type | Passed [each opener's §9] | After a rejection | Release |
| --- | --- | --- | --- | --- |
| E7, card "Reject" | any type it lists (E7 §4.2) | approval ID, subject type, label, content hash; context `queue` | the card leaves; Decided today shows "Rejected · {short reason}"; focus to the next card's title, else the previous, else the tab [E7 §9] | MVP; V1 and V2 types by flag |
| D4, Note card | `note` | approval ID, `note`, note ID, issue ID, hash; context `page` | the note reloads; focus to the decision line "Rejected by you at {time} · {reason}." [D4 §9] | MVP |
| F5, draft actions | `reply`, `complaint_reply`; V1 `external_reply` | approval ID, type, label ("the regulator desk"), hash; context `page` | the reply reloads; focus to the rejected banner [F5 §9] | MVP; V1 |
| F3, draft card | as F5; V1 `ticket` | approval ID, type, label, hash; context `page` | the run reloads; focus to the banner [F3 §9] | MVP; V1 |
| G2, waiting banner | `report` | approval ID, `report`, label, hash; context `page` | the report reloads into Decided; focus to the `h1` [G2 §9] | MVP |
| J11, waiting change | `recipient_list_change` | approval ID, type, the list's name, hash; context `page` | the drawer shows the rejected line; focus to the drawer's heading [J11 §9] | MVP |
| G3, waiting pack | `compliance_pack` | approval ID, type, label, hash; context `page` | the pack shows Rejected; focus to its banner [G3 §9] | V1 |
| D14, decision card | `change_draft` | approval ID, type, summary, hash; context `page` | its own toast "Rejected · {summary}" and banner [D14 §7] | V2 |

- **Exit.** O7 always closes back to its opener. "Cancel", Escape and Back keep the draft; a rejection clears it.
- 06b's O7 row lists E7, F5, F3, D4 and J11; G2 (settled, 02b §2), G3 (V1) and D14 (V2) are missing from it (section 13).

## 4. Layout

**Kind and size.** A form dialog (`Dialog`), glass, centred in the viewport over the plain scrim, 20 from the viewport's edges, at most 460 wide [boards; 02 · DS2]; it grows with its content and never scrolls the page under it.

Measured from the captures at 1440 (Midnight; Daylight keeps the geometry on solid surfaces):

| Capture | Box | Why the height differs |
| --- | --- | --- |
| E7, 1440 × 1040 | 460 × 400 at (490, 320) | the line fits one row; the chips wrap to two rows |
| D4, 1440 × 1734 | 460 × 420 at (490, 657) | the line wraps to two rows |
| F5, 1440 × 1220 | about 460 × 420, centred on y 610 | the line wraps to two rows |

| Part, top to bottom | Rule [boards; cs-foundation] | Utilities |
| --- | --- | --- |
| Dialog | padding 24, radius 16, stack gap 16 | `glass rounded-lg p-6 gap-4 w-full max-w-dialog-form`; layer `fixed inset-0 grid place-items-center p-dialog-viewport z-(--z-dialog)`; scrim `inset-0 bg-scrim` |
| Head | stack gap 4: the title 600 16/24, then the line 14/20 Mist | `flex flex-col gap-1`; `text-dialog-title`; `text-body text-text-muted` |
| Banner slot | empty unless a write failed or the item changed (section 8) | `Banner` critical or warning |
| Reason | stack gap 8: "Reason" 500 12/16, then the chips, wrapping at 8; chips 32 high | `flex flex-col gap-2`; `text-label tracking-label`; `flex flex-wrap gap-2`; Chip |
| Field | gap 6: the label 500 12/16, then the Textarea, at least 96 high, resizing down only | `Field` `gap-field`; `Textarea` |
| Actions | at the end, gap 8: secondary "Cancel", then the danger button, 40 high | `flex justify-end gap-2`; `Button` secondary, danger |

The validation message sits under the chips or the field, in the Field's error form, and pushes the parts below it down.

## 5. Components

- Kit [components; 05 §10]: `Dialog`, `Scrim` and `Glass` (overlays), `Chip`, `Field`, `Textarea`, `Button` (secondary, danger; loading), `Banner` (critical, warning), `VisuallyHidden`, `Toast` (the opener's).
- **Proposed kit variant: Chip, `choice` form.** Purpose: one choice from a short list that looks like chips, as the three boards draw the reasons, with the radio semantics the Dialogs board gives them (a `fieldset` of radios, legend "Reason"). Form: the same classes as the Chip; the pressed look also answers `aria-checked:`; a wrapper `ChipChoiceGroup` (`role="radiogroup"`, roving focus). No new token. Extends the Inputs board's chips and the Dialogs board's reason fieldset. For approval with the overlays group.
- **Code home (06 Q20, settled by ADR 0010 rule 1; the catalogue is O7-Q5 (a), memo-1).** 06 §2.2 gives O7 to `approvals`, yet D4 (`worklist`), F5 and F3 (`email-agent`), G2, G3 and J11 (`reports`) and D14 (`changes`) open it, and features never import each other (P39). So the dialog is presentational, `components/overlays/reject-dialog.tsx`, taking the subject, the reasons and the write's status and raising `onSubmit({ reasonCode, note })` and `onClose`; the opener's store sends the decision through its own service, as F5, D4 and J11 already do; the reason catalogue and its fixtures sit in `lib/approvals/` (O7-Q5). Copy namespace `approvals`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Subject | `approval_id` uuid; `subject_type` enum [07b · workflow.approval]; `label`; `context` `page` or `queue`; `content_hash` | — | the title and line of 6.1 | passed by the opener from its own read (E7 item, D4 note, F5 reply, G2 report, J11 change) | E7 `approvalsFixtures.waitingForYou` (the note on NR_0412_2); D4 `features/worklist/mocks/notes.fixtures.ts` · `notesFixtures.waitingForYou`; F5 `repliesFixtures.regulatorDesk` (V1), `.analysisHeld`, new `.complaintRiversideForYou` (**proposed**: the complaint reply waiting for the signed-in approver); G2 `reportsFixtures.heldForApproval`; J11 `recipientListsFixtures.northRegion` (RAN optimisation, by Ali Example) |
| Care agent | display name or null | — | the complaint line of 6.1 | the reply read's `care_agent` (**inferred**, P67) | `.complaintRiversideForYou` ("Sam Example", F8's care agent [02b §3]); `.complaintUnassigned` (null) |
| Reasons | array `{ code, chip, short }` per subject type, in display order | — | the chips of 6.2 | O7-Q5: (a) `GET /v1/workspaces/{ws}/approvals/reasons` (**inferred**), or (b) the contract's enum with words in the `approvals` messages | `lib/approvals/mocks/approval-reasons.fixtures.ts` · `approvalReasonsFixtures.mvp`, `.v1` (**proposed** path, 06 Q20) |
| Reason chosen | `reason_code` from the list | — | one chip pressed | → the decision body (**inferred**: `workflow.approval` has no reason column [DID · DDL; 07b §2]; O7-Q3) | none pressed on open |
| Note | string, 0 to 500 characters (approved, P100, as P85's reason); required with `other` (approved, P100) | characters | the Textarea; kept as typed | → the decision body's `note`, stored in `workflow.approval.comment` [DID · DDL] | empty; set in tests |
| Draft | `{ reason_code, note }` keyed by user, workspace and approval | — | restored when O7 reopens for the same approval | tab-scoped session storage (P35; 0009 · C14) | — |
| Session | capabilities, flags, zone | — | gates the opener's button | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager), `.reviewer`, `.workspaceAdminOnly` (J11), `.secondWorkspaceAdmin` (the change's author), `.mvpRelease` |
| Clock | instant | — | the opener's decided line and toast time | — | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.approvalAlreadyDecided` (409), `.contentChanged` (412), and new `.reasonRequired` (422 with `errors[]` on `reason_code`) |

**The write** [07 §11.4, §11.6; E7 §6]: `POST /v1/workspaces/{ws}/approvals/{approvalId}/decision` with `{ "decision": "rejected", "reason_code", "note", "content_hash" }` and an `Idempotency-Key` made at the first press and reused on its retries [06 §6.4]. The answer is the decided approval with `reason_label`, the short label [E7 §6]. The API audits the decision, enqueues the subject's decision job and writes `approval.decided` [07 §11.4]. A note's rejection also becomes a label in `ai.label` for the weekly retrain (**inferred**) [DID · ai.label; ARCH · Learning loop]; which other types feed a model is O7-Q4. A rejected reply closes its run, and F2 shows the email "Handed to a person" [ARCH · Agent design; F2 §6]; a rejected complaint reply returns to the care agent with its reason (approved, P67; deviation D3). A mock write changes the opener's in-memory copy and raises `approval.decided` [06 §7].

### 6.1 Variants by subject type

The title is "Reject {object}": on a page the short object, in E7 the object with its label, as E7 §4.2 names it. The danger button is "Reject" in E7 and "Reject {noun}" on a page, as drawn.

| Subject | Title: page · E7 | Line | Field label · placeholder | Button on a page |
| --- | --- | --- | --- | --- |
| `note` | "Reject the note" · "Reject the note on NR_0412_2" [boards] | D4: "The reason goes to the cell's history and helps CellScribe learn." E7: "CellScribe keeps the reason with the item, and nothing is sent." [boards] | D4: "What should it say instead?" · "For example: the transport team confirmed the ring was healthy overnight". E7: "Anything to add?" · "Say what should change" [boards] | "Reject note" |
| `reply`, `external_reply` (V1) | "Reject the reply" · "Reject the reply to {label}", or "Reject the external reply to {label}" | "Nothing is sent. The {label} email goes back to the queue with your reason." [board F5] | "Anything to add?" · "Say what should change" | "Reject reply" [board F5] |
| `complaint_reply` | "Reject the complaint reply" · "Reject the complaint reply for {label}" | "Nothing is sent. The reply goes back to {careAgent} with your reason, to edit and send again." With nobody named: "Nothing is sent. The reply goes back to Complaints with your reason, for a care agent to edit." (P67; words approved, P100) | as the reply; help under it: "Leave out the customer's name and number." (**proposed**, as P67 masks them) | "Reject reply" |
| `report` | "Reject the report" · "Reject the report for {label}" | "Nothing is sent to {recipients}. CellScribe keeps the reason with the report." (approved, P100) | as the reply | "Reject report" |
| `recipient_list_change` | "Reject the change to {list}" in both [J11 §9] | "The list stays as it is. CellScribe keeps the reason with the change." (approved, P100) | as the reply | "Reject change" |
| `compliance_pack` (V1) | "Reject the compliance pack" · "…for {label}" | "Nothing goes to the regulator. The pack goes back to draft with your reason." (approved, P100, as G3's rejected state) | as the reply | "Reject pack" |
| `ticket` (V1), `change_draft` (V2) | "Reject the P1 ticket" · "Reject the change draft", with "…for {label}" in E7 | "Nothing is sent. CellScribe keeps the reason with the item." (approved, P100) | as the reply | "Reject ticket" · "Reject change" |

### 6.2 Reasons

One code per reason; the short label is what the decided pill and lines show ("Rejected · cause is wrong" [board e7 decided today]). Order as listed.

| Subject | Chips (code) | Label |
| --- | --- | --- |
| `note`, from every opener (D4, E7) | "A figure is wrong" (`figure_wrong`), "The cause is wrong" (`cause_wrong`), "Not enough evidence" (`not_enough_evidence`), "Not a real issue" (`not_a_real_issue`), "Other" (`other`) | approved, P100: D4's four [board D4] plus "Not a real issue", which the plan's false-alarm count needs; E7's drawn list ("Wrong cause or wording", "Not ready yet") gives way to it in B3's corrected reference set |
| `reply`, `external_reply` | "A figure is wrong", "Needs a person to answer" (`needs_person`), "Wrong recipients" (`wrong_recipients`), "Other" | confirmed [board F5] |
| `complaint_reply` | "A figure is wrong", "The verdict is wrong" (`verdict_wrong`, F8's verdicts), "Needs rewording" (`needs_rewording`), "Other" | approved, P100 |
| `report` | "A figure is wrong", "Files are missing" (`files_missing`), "Wrong recipients", "Other" | approved, P100 |
| `recipient_list_change` | "An address is wrong" (`address_wrong`), "Someone shouldn't get it" (`should_not_get_it`), "Someone is missing" (`someone_missing`), "Other" | approved, P100 |
| V1 `compliance_pack`, `ticket`; V2 `change_draft` | set when V1 and V2 are planned (D14-Q5) | — |

Short labels: the chip in lower case without its article where it reads better: "a figure is wrong", "cause is wrong", "not enough evidence", "not a real issue", "needs a person to answer", "wrong recipients", "verdict is wrong", "needs rewording", "files are missing", "an address is wrong", "someone shouldn't get it", "someone is missing", "other" (**proposed**; the decided pill's "cause is wrong" is drawn).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Choose a reason | A chip; arrow keys within the group | That chip is pressed and any other is released; a validation message clears | as O7 | none | the pressed look | — |
| Write a note | Typing in the field | Kept as typed and as a draft (P35) | as O7 | none | — | "Keep it under 500 characters." under the field |
| Reject | The danger button; Enter does not submit from the Textarea | Validates, then the opener sends the write (section 6) | `reject` in `allowed_actions` | O7 is the confirmation | O7 closes; the opener's decided state (section 3); E7 also shows the status toast "{Type} rejected · {label}" with "View {object}", such as "Note rejected · NR_0412_2" and "View note" (approved, P100, as its approve toast) | Section 8, by the answer |
| Cancel | "Cancel", Escape | Closes; the draft stays | — | none: nothing is lost | focus returns to the opener's "Reject" | — |

- The scrim does not close O7, so a stray click loses no input (approved, P100).
- While the write is pending, the danger button shows its loading form, "Cancel", the chips and the field are disabled and Escape does nothing, so one press sends one decision.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Open | the opener's "Reject" | Section 6.1 and 6.2 for the subject, with no chip pressed and an empty field, or the restored draft | each opener's default |
| Captured | the reference scenarios | E7: "Reject the note on NR_0412_2", "CellScribe keeps the reason with the item, and nothing is sent.", "Reason", "A figure is wrong" pressed, "Wrong cause or wording", "Not ready yet", "Other", "Anything to add?", "Say what should change", "Cancel", "Reject". D4: "Reject the note", "The reason goes to the cell's history and helps CellScribe learn.", "Reason", "A figure is wrong", "The cause is wrong" pressed, "Not enough evidence", "Other", "What should it say instead?", "For example: the transport team confirmed the ring was healthy overnight", "Cancel", "Reject note". F5: "Reject the reply", "Nothing is sent. The regulator desk email goes back to the queue with your reason.", "Reason", "A figure is wrong", "Needs a person to answer" pressed, "Wrong recipients", "Other", "Anything to add?", "Say what should change", "Cancel", "Reject reply" [boards]. In B3's corrected reference set (P100) both note dialogs show the five chips of 6.2 instead of their drawn lists; the other lines stay as drawn | E7, D4, F5 reject scenarios |
| Validation | Reject with no reason; "Other" with no note; over 500 characters; 422 `errors[]` | Under the chips: "Choose a reason." Under the field: "Say why you're rejecting it." or "Keep it under 500 characters." A 422 shows the API's message on its field. Focus moves to the first field in error; the input is kept | `.reasonRequired` |
| Sending | the write runs | The danger button's loading form; the status region says "Rejecting {object}" | slow |
| Failed | time-out, network, 5xx | Critical Banner in the slot: "**Couldn't reject {object}.** {cause} Your reason is kept." with the shared cause line, such as "The request timed out." (06 §9); the danger button retries with the same key | error, then Reject |
| Rate limited | 429 | The same Banner with "Too many requests. Try again in {seconds} seconds."; the danger button is disabled for the wait, with that reason | `problemFixtures.rateLimited` |
| Changed | 412: the item changed since the opener loaded it (E7-Q5) | Warning Banner: "**This {noun} changed since you opened it.** Your reason is kept. Check the latest version before you reject it." The opener reloads underneath, so a second press sends the new hash; "Cancel" keeps the draft for review | `problemFixtures.contentChanged` |
| Already decided | 409 `/problems/approval-already-decided` [07 §11.4] | O7 closes and the draft is dropped; the opener's copy: E7 "Already decided: {object}. The list is up to date."; F5 and F3 "Someone already decided this reply. It now shows the latest state."; G2 "Already decided: the report for {day}. The page is up to date."; elsewhere "Already decided: {object}. The page is up to date." (**proposed**) | `.approvalAlreadyDecided` |
| Gone | 404 | O7 closes; status toast "{Object} no longer exists. The page is up to date." | `.notFound` |
| No permission | 403 | O7 closes; alert toast "You don't have access to reject {object}."; `/v1/me` refreshes and the opener's "Reject" turns disabled with its reason [06 §6.2] | `.forbidden` |
| Session ended | 401 | A6 with `returnTo`; the draft stays (P35) [06 §6.2] | — |
| Loading | only under O7-Q5 (a), while the reasons load | Four chip-shaped Skeletons 32 high under "Reason"; the danger button disabled with "Loading the reasons" | slow |
| Not applicable | Empty, Partial data, Not enough data, Stale, Waiting for approval, Offline | O7 shows no list, figures or data age; the item's waiting state is the opener's; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- O7 opens no overlay. It sits over its opener, and over J11's drawer (section 11).
- **Emails.** A rejection sends nothing: "CellScribe keeps the reason with the item, and nothing is sent." [board e7 reject]. No M8 or M6 follows. The care agent finds a returned complaint reply on F8 ("Returned", F8 §8).
- O4's help for the item's page covers O7; O7 adds none.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 460 wide, centred, as section 4 |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Full width less 20 a side (350 at 390). The title and line wrap; the chips wrap. The two buttons each take the full width in DOM order, "Cancel" first and the danger one last, nearest the thumb, as K9 stacks its Sheet's buttons (**proposed**; one rule for O6, O7 and O13). When the keyboard opens, the dialog keeps `max-h-full` of the dynamic viewport and its body scrolls, with the actions after it in the scroll |

Test widths 1920, 1440, 1280, 1024, 768 and 390; at 320 nothing scrolls sideways.

## 11. Motion

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Dialog and scrim | open, close | Scale 0.98 to 1 with a fade, the scrim fading with it, `--dur-panel`, `ease-enter` in and `ease-exit` out [05 §8] | Fade |
| Chips, buttons | press, hover | Colour at `--dur-fast` | The same |
| Validation, banners | appear | At once, no slide | The same |
| Busy button | the write runs | The icon spins (`animate-spinner`) | Still icon |

- **Over J11's drawer.** The drawer and the dialog are both glass, which would make three blurred layers with the page's panels. While O7 is open the drawer keeps its fill without its blur, as P56 does for the top bar, and O7's scrim covers the drawer (approved, P100).

## 12. Accessibility

- **Dialog.** `role="dialog"`, `aria-modal="true"`, labelled by the title and described by the line, as the boards mark it; focus is trapped; Escape cancels; focus returns to the opener's "Reject".
- **First focus.** The pressed chip, else the first chip, so the person starts with the choice the inventory puts first.
- **Reasons.** A `radiogroup` labelled "Reason", `aria-required="true"`; each chip `role="radio"` with `aria-checked`; Tab enters and leaves the group, arrow keys move and choose (the proposed Chip `choice` form). An error sets `aria-invalid` and is tied to the group through `aria-describedby`.
- **Note.** The Textarea is labelled by its visible label; help and errors are tied through `aria-describedby`; no hard `maxlength`, so pasted text is never cut silently.
- **Names.** The danger button keeps its visible label first [WCAG 2.5.3]; in E7, "Reject" carries the accessible name "Reject the note on NR_0412_2".
- **Live regions.** The failure Banner is `role="alert"`; "Rejecting {object}" is a polite status; the opener announces the result.
- **Contrast and surfaces.** `focus-visible:focus-ring` on every control; AA in Midnight and Daylight, including the pressed chip's `primary-text` on `primary-soft` and Mist on glass [05 §7]; the dialog turns solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The E7, D4 and F5 reject captures match their references at 1440 in both themes within 0.1 %, with section 8's pressed chips | Playwright: "O7 matches the reference in E7, D4 and F5 at 1440 in both themes" |
| 2 | At 1440 the dialog is 460 wide at x 490; 400 high at y 320 over E7 and 420 high at y 657 over D4 | Playwright: "O7 places its dialog as measured" |
| 3 | Each subject type shows the title, line, chips, field and button of 6.1 and 6.2, in E7 and on its page | "O7 words itself for each subject type" |
| 4 | O7 opens with no chip pressed; pressing one releases the others | "O7 holds one reason at a time" |
| 5 | Reject with no reason shows "Choose a reason." and sends nothing; "Other" needs a note; 501 characters are refused | "O7 checks the reason and the note" |
| 6 | Reject sends one decision with `rejected`, the code, the note, the content hash and an `Idempotency-Key`; a retry reuses the key | "O7 sends one rejection per press" |
| 7 | After success O7 closes and each opener shows its decided state with focus as section 3 sets | Playwright: "O7 hands each opener its result" |
| 8 | Cancel, Escape and Back keep the draft; reopening for the same approval restores it; success clears it | "O7 keeps what was typed" |
| 9 | 409, 404, 403, 412, 429, time-out and 422 give section 8's copy, closing only on 409, 404 and 403 | "O7 handles a failed rejection" |
| 10 | A complaint reply's line names the care agent, or Complaints when nobody is named | "O7 says where a rejected complaint reply goes" |
| 11 | Over J11's drawer, at most two blurred layers render and O7's scrim covers the drawer | Playwright: "O7 over a drawer keeps two blurred layers" |
| 12 | Keyboard: focus starts on the reasons, arrows choose, Tab reaches the field and the buttons, Escape returns focus to "Reject" | Playwright: "O7 works by keyboard" |
| 13 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "O7 at the test widths" |
| 14 | No serious or critical axe violation in both themes, open over E7, D4, F5 and J11, with a validation error showing | Playwright: "O7 passes accessibility checks in both themes" |

**Settled by approved decisions, not reopened:** a rejected complaint reply returns to the care agent with its reason (P67; deviation D3); a held report is decided on G2 (02b §2); an author may reject their own item except a list change (P33); F5's and E7's wording rules (P58, P69).

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O7-Q1 · P100:** one list of reasons wherever a note is rejected: D4's four plus "Not a real issue", five chips; B3's reference set is regenerated for D4, E7 and F5, as P58 did.
- **O7-Q2 · P100:** over J11's drawer, the drawer keeps its fill without its blur (P56) and O7's scrim covers it.
- **O7-Q6 · P100:** the reasons of 6.2 for complaint replies, reports and list changes; the lines of 6.1 marked proposed; a note of up to 500 characters, required with "Other"; no chip pressed on open; the scrim does not close O7; E7's success toast.

**For the architect, at the start of Phase 2 (02b §5):**

**Settled by ADR 0010 (20 Nov 2026):**

- **O7-Q3 · ADR 0010:** (a); `reason_code` on the approval, checked against the subject's catalogue; `reason_label` comes from the code.
- **O7-Q4 · ADR 0010:** (a); only note rejections feed the cause model; other reasons go to the weekly review or are stored only.
- **O7-Q5 · ADR 0010 (06 Q20):** (b); O7 and O6 are dialogs in `components/overlays`, with their store in `lib/approvals`.
- **O7-Q5 · The reason catalogue and O7's home** (joins 06 Q20). (a) The API serves the reasons per subject type with chip and short labels, as E7-Q2 (a) has it for display text, and the web caches them per workspace; O7 shows a loading state. (b) Codes in the contract, words in the web's `approvals` messages, and the API's `reason_label` built from the same table. Recommendation: (a), with the dialog in `components/overlays` and the catalogue's store in `lib/approvals`, so every opener reads one list.

**For a later step:**

- **O7-Q7 · Route map** (main thread): 06b's O7 row gains G2, G3 (V1) and D14 (V2); 07b §2 gains the reason column under O7-Q3.
- **O7-Q8 · V1 and V2 lists:** compliance packs, P1 tickets (F3) and change drafts (D14-Q5), when those releases are planned; D14's own toast after a rejection is checked against 6.1 then.
- **O7-Q9 · Fixtures** (step 2.5): F5's `.complaintRiversideForYou` and `.complaintUnassigned`; `problemFixtures.reasonRequired`.

**Built in batch 3.2** (25 Nov 2026):

- The draft is in the tab's session storage (P35). In Midnight the placeholder takes the kit's colour (P161); Daylight keeps the drawn grey.

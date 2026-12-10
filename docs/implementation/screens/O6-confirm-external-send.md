# O6 · Confirm external send

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O6 · Confirm external send [INV · O6] |
| Opened from | V1, flag `external_sends`: "Approve and send" on an external reply in F5 (the draft's actions), E7 (its card), F3 (the draft card), and H1's "What waits for you" card (`manager_pages`) [06b · O6; F3 §9; H1 §7]. Under G3-Q4 (a), still open: "Approve and send" on a compliance pack in G3, and "Approve" on E7's pack card (`compliance_packs`). Section 3 holds every opener |
| URL state | None [06b · O6] |
| Release | The inventory tags it MVP; it is built with F5 and stays behind `external_sends`, a V1 flag, since nothing in the MVP sends outside the company [02 · N2; 06b · Counts; 07 §10]. In the MVP no opener mounts it (section 3) |
| Label | confirmed [INV · O6; board dialogs-and-feedback, "Confirm an external send"]. The read behind it is **inferred**; the per-recipient pill, the secondary label and the scrolling are **proposed** |
| Can see it | The approver who presses an enabled "Approve and send": `approve` in the item's `allowed_actions` over `approvals.decide.external_reply` (MG), or for a pack `approvals.decide.compliance_pack` (MG) [07b · 4; 07 §11]. An engineer never releases anything that leaves the company [INV · Roles] |
| Can act on it | The same person; the API checks the capability again on the decision [07 §11.4]. An author may approve their own reply (P33) |

## 2. Reference

- Not one of the six designed screens. Drawn on the Dialogs and feedback board, whose lead reads "Anything that leaves the company or can't be undone is confirmed in a dialog first.", under "Confirm an external send · Shows the reply exactly as it will arrive, with its attachments." [board dialogs-and-feedback]. Screenshots: `reference/screenshots/dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`.
- The board's text, all sample values except the fixed words: the title "Send this reply outside the company?"; the close button "Close"; the warning Banner "This leaves the company and can't be recalled once sent."; "To" "Regulator desk · 2 people"; "Cc" "Optimisation team"; "Subject" "Re: Weekly availability, North region"; the message "Availability for the North region was 99.3% in week 46, above the 99.0% target. Three cells pulled the average down; the attached pack lists them with their outage hours."; the attachment "Compliance_pack_wk46.pdf" "1.1 MB"; the success Pill "Number check" and "3 of 3 figures match the data"; "Back to edit" and "Approve and send".
- No pixel capture: the gallery compares the board's composition (step 2.3) [05 §14]. Width 560, "with a preview" [02 · DS2; 05b · `max-w-dialog-preview`].
- Pattern: Overlays, the Dialogs board. F5's recipients card and its "Outside your company" Pill [board F5] give the per-recipient mark.

## 3. Purpose, entry points and exits

Show exactly what will leave the company (who receives it, the message as it will arrive and its attachments) and send it only when the approver confirms [INV · O6; PLAN · Risks: "a person approves anything that changes the network or leaves the company"].

| Opener | Trigger | Passed | After it confirms | Secondary button |
| --- | --- | --- | --- | --- |
| F5 | "Approve and send" on an external reply | approval ID, reply ID, content hash shown [F5 §9] | F5 shows Sending, then "Approved by you and sent at {time}."; focus to the banner [F5 §8] | "Back to edit" |
| E7 | "Approve and send" on an external reply card | approval ID, reply ID [E7 §9] | the card leaves; toast "Reply approved · {label}" with "View reply" [E7 §7] | "Cancel" |
| F3 | "Approve and send" on the draft card | approval ID, reply ID, content hash [F3 §9] | Sending, then Sent; focus to the banner | "Cancel" |
| H1 (V1, `manager_pages`) | "Approve and send" in What waits for you | approval ID, reply ID [H1 §7] | toast "Reply approved · {label}" with "View reply" | "Cancel" |
| G3 (V1, under G3-Q4 (a)) | "Approve and send" on a waiting pack | approval ID, pack ID, content hash [G3 §9] | the pack shows Sent; focus to its banner | "Back to edit" |
| E7 (under G3-Q4 (a)) | "Approve" on a compliance pack card | approval ID, pack ID | the card leaves; toast "Compliance pack approved · {label}" with "View pack" | "Cancel" |

- "Back to edit" closes O6 and opens the opener's editor with focus in the text; it shows only where the opener holds an editor (F5, G3) and `edit` is allowed, and reads "Cancel" otherwise, so the button names its result (**proposed**; the board draws "Back to edit").
- **What the MVP shows.** Nothing: `external_sends` is off, so the API returns no external reply [F4], E7 lists none, an external reply's address shows A9 on F5, and F5's and F3's "Approve and send" on an internal or complaint reply decide at once [F5 §4.2; 02 · S4]. O6's code loads only when the flag is on (**proposed**: a lazy import, inside the 200 KB route budget).
- **Exit.** O6 closes back to its opener; nothing is sent unless "Approve and send" is confirmed.

## 4. Layout

**Kind and size.** A dialog (`Dialog`, `role="dialog"`, as the board marks it) with a close button, glass, centred over the plain scrim, 20 from the viewport's edges, at most 560 wide. It is never taller than the viewport less those 20s: the head, the banner and the actions stay in view, and the recipients, message and number check scroll between them (**proposed**).

| Part | Rule [board dialogs-and-feedback; cs-foundation] | Utilities |
| --- | --- | --- |
| Dialog | padding 24, radius 16, stack gap 16 | `glass rounded-lg p-6 gap-4 w-full max-w-dialog-preview max-h-full flex flex-col`; layer `fixed inset-0 grid place-items-center p-dialog-viewport z-(--z-dialog)`, `h-dvh` |
| Head | the title (600 16/24) and the close IconButton sm, start-aligned, space between, gap 12; the button pulled 4 up and 8 to the end | `flex items-start justify-between gap-3`; `text-dialog-title`; `IconButton` sm `-mt-1 -me-2` |
| Banner | warning, `triangle-alert` 16 | `Banner` warning |
| Scrolling body | the three parts below, gap 16 | `min-h-0 overflow-y-auto flex flex-col gap-4` |
| Recipients | a `dl` grid: a 56 label column, then the rest; gap 6 × 12; 13/20; labels Mist | `grid gap-y-mark-row gap-x-3 text-secondary`, columns from a 56 token; labels `text-text-muted` |
| Message | an inset block: padding 14 × 16, radius 12, `surface-1` fill, the border, 13/20, stack gap 10; the body, then the attachments, each 32 high, wrapping at 8 | `bg-surface-1 border border-border px-4 text-secondary flex flex-col gap-card-tight`, block padding and radius from tokens; `FileChip` |
| Number check | a row, gap 8, 13/20: the success Pill "Number check" with `circle-check`, then the sentence | `flex items-center gap-2 text-secondary`; `Pill` success |
| Actions | at the end, gap 8: the secondary, then primary "Approve and send" with `send` 16 | `flex justify-end gap-2`; `Button` secondary, primary |

**Values without a name yet.** The 56 label column, the block's 14 padding and 12 radius and the attachment's 10 padding are the board's; 05b names them at step 2.2 (`--spacing-send-label`, `--spacing-message-preview`, `--radius-message-preview`, `--spacing-file-chip-pad`, **proposed** names), adding no new value. Daylight keeps the geometry on solid surfaces.

## 5. Components

- Kit [components; 05 §10]: `Dialog`, `Scrim`, `Glass`, `IconButton` sm, `Banner` (warning, critical), `Pill` (success, warning `sm`), `Button` (secondary, primary; loading), `Skeleton`, `ErrorState`, `VisuallyHidden`, and `SafeEmailBody`, shared with F5 and F3 (06 §16).
- **Proposed kit component: `FileChip`** (`components/ui`). Purpose: name a file that goes with a message: the `file` icon in Mist, the name at 500, the size in Mist, tabular. Form: `inline-flex items-center gap-2 h-control-sm rounded-control-sm bg-surface-2 border border-border`, inline padding 10; not interactive here, since opening an attachment is in no source (F5-Q7). Variants: none. Extends the Dialogs board's drawn attachment. For approval with the overlays group.
- **Code home.** Feature `approvals`, which owns O6 [06 §2.2]: `components/confirm-external-send.tsx`, `outgoing-recipients.tsx`, `outgoing-message.tsx`; `services/outgoing-service.ts` with `.mock.ts` and `.http.ts`; `store/outgoing-store.ts`, one per approval in the workspace's registry; `hooks/use-outgoing.ts`. F5, F3, H1 and G3 sit in other features, so how they open it is 06 Q20 (O6-Q2). Copy namespace `approvals`.

## 6. Data

Instants arrive in UTC and show in the workspace zone (06 §12). Sizes use tabular numerals.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Outgoing message | one composed read | — | the dialog | `GET /v1/workspaces/{ws}/approvals/{approvalId}/outgoing` (**inferred**: no source endpoint returns a message as it will be sent; keyed by the approval, it serves a reply and a pack alike; O6-Q1) | `features/approvals/mocks/outgoing.fixtures.ts` · `outgoingFixtures.regulatorDesk` |
| Subject type | `external_reply`; `compliance_pack` under G3-Q4 | — | the title's noun | → `subject_type` | `external_reply` |
| To, Cc | arrays of `{ label, address, list_id, member_count, external }` | people | a list: "{label} · {count, plural, one {# person} other {# people}}" [board]; an address as written, wrapping anywhere; joined with commas; each `external` one followed by the warning Pill `sm` "Outside your company" with `globe` (**proposed**, as F5) | → `to`, `cc` (**inferred**: recipients are list IDs, or the thread's sender for a reply [ARCH · Agent design; F5 §6]) | To "quality.desk@regulator.example", external; Cc "North region operations team", internal, `member_count` null shows the label alone [F5 §6] |
| Subject line | text | — | the "Subject" row | → `subject` | "Re: North region: service availability for week 46" [board F5] |
| Body | sanitised HTML and its text part, rendered by the send path exactly as M6 will send it, with any footer M6 adds | — | `SafeEmailBody` inside the block; remote images never load and links show as text (F5-Q5) | → `body` (**inferred**) | F5's draft, from "Dear Service Quality Desk," to "North region network operations" [F5 §8] |
| Attachments | array `{ name, size_bytes, media_type }` | bytes | `FileChip`: the name; the size "{n} KB" under 1 MB, else "{n.n} MB" (`lib/format`, **proposed**); none: the block ends with the body | → `attachments` (**inferred**: F5 reads names only) | "North_week46_availability.xlsx", 188,416 bytes, "184 KB" (**proposed** value); `.withPack` holds the board's "Compliance_pack_wk46.pdf", "1.1 MB" |
| Number check | `{ matched, total }` | figures | Pill "Number check"; "{matched} of {total} figures match the data" [board] | → `number_check` [04b · ai.number_check] | 6 of 6 |
| Content hash | string | — | sent with the decision | → `content_hash` [07 §11.5; E7-Q5] | the hash F5's `.regulatorDesk` carries |
| Session | capabilities, flags, zone | — | gates; the flag | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Muhammad Aziz, Manager) at release V1; `.mvpRelease` |
| Clock | instant | — | the opener's "sent at" | — | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.approvalAlreadyDecided` (409), `.contentChanged` (412) |

- Other fixtures: `outgoingFixtures.changed` (a later hash, for 412), `.figureHeld` (5 of 6), `.longBody` (to scroll), `.noAttachments`, `.withPack` (V1, G3-Q4). The openers' items: F5 `repliesFixtures.regulatorDesk`, `.sending`, `.regulatorDeskSent`; E7 `approvalsFixtures.waitingForYou`, the external reply "Regulator desk · weekly availability, North region"; G3 `compliancePacksFixtures.waiting`.
- **The write** [07 §11.4]: `POST /v1/workspaces/{ws}/approvals/{approvalId}/decision` with `{ "decision": "approved", "content_hash" }`, the hash of the message O6 showed, and an `Idempotency-Key` made at the first press and reused on its retries [06 §6.4]. The decision job sends M6 in the thread, once, keyed by the inbound message [07 §10; INV · M6]. A mock write decides the item in memory and raises `approval.decided` and `reply.updated`, so F5 moves through `.sending` to sent and E7, D1 and C1's count agree [06 §7].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Approve and send | Primary "Approve and send" | Posts the decision; on 200 O6 closes and the opener shows the send | `approve` in `allowed_actions`, over the type's capability | O6 is the confirmation | The opener's, as section 3 | Section 8 |
| Back to edit | Secondary, on F5 and G3 | Closes; the opener's editor opens with focus in the text; nothing is sent | `edit` allowed | none | the editor | — |
| Cancel | Secondary "Cancel"; "Close"; Escape; the scrim | Closes; nothing is sent | — | none | focus returns to the opener's button | — |
| Retry | "Retry" in the read's error | Reads the message again | as O6 | none | the message shows | the error stays, with its reference |

While the decision is pending, "Approve and send" shows its loading form, the secondary and "Close" are disabled, and Escape and the scrim do nothing, so one press sends once.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the read answers | Title "Send this reply outside the company?"; Banner "This leaves the company and can't be recalled once sent."; "To" "quality.desk@regulator.example" with "Outside your company"; "Cc" "North region operations team"; "Subject" "Re: North region: service availability for week 46"; the message; "North_week46_availability.xlsx" "184 KB"; "Number check" "6 of 6 figures match the data"; "Back to edit" or "Cancel"; "Approve and send" | V1 default from F5 |
| A pack (G3-Q4 (a)) | `compliance_pack` | Title "Send this pack outside the company?"; the rest as Default, with the pack's file | `.withPack` |
| Loading | the read runs | Under the banner: three 20-high row Skeletons; a block of six 13-high lines and one 32-high chip; a 24-high pill. "Approve and send" disabled, reason "Loading the message"; `aria-busy="true"` | slow |
| Read failed | the read fails | In the body: `ErrorState` "Couldn't load the message" · the shared cause line, such as "The request timed out." · "Nothing was sent." · "Reference {traceId}" · "Retry" (06 §9). "Approve and send" disabled, reason "Load the message first" | error |
| Held back | the read's check finds a mismatch | Warning Pill "Number check" with `triangle-alert`, "{matched} of {total} figures match the data"; "Approve and send" disabled, reason "A figure doesn't match its source rows." (P61). The opener normally disables its button first | `.figureHeld` |
| Sending | the decision runs | The primary's loading form; status "Approving and sending the reply" | slow |
| Decision failed | time-out, network, 5xx | Critical Banner under the warning one: "**Couldn't approve the reply.** {cause} Nothing was sent."; "Approve and send" retries with the same key | error, then confirm |
| Rate limited | 429 | The same Banner with "Too many requests. Try again in {seconds} seconds."; the primary disabled for the wait | `.rateLimited` |
| Changed | 412: the hash no longer matches | O6 reads the message again and shows it; warning Banner "**This reply changed since you opened it.** Check the message below before you send it." | `.contentChanged` with `.changed` |
| Already decided | 409 [07 §11.4] | O6 closes; the opener's toast: F5 and F3 "Someone already decided this reply. It now shows the latest state."; E7 and H1 "Already decided: {object}. The list is up to date." | `.approvalAlreadyDecided` |
| Gone | 404 | O6 closes; status toast "This reply no longer exists." | `.notFound` |
| No permission | 403 | O6 closes; alert toast "You don't have access to approve this reply."; `/v1/me` refreshes and the opener's button turns disabled [06 §6.2] | `.forbidden` |
| Flag off | release MVP | Not mounted; nothing opens it (section 3) | `meFixtures.mvpRelease` |
| Not applicable | Empty, Partial data, Not enough data, Stale, Waiting for approval, Validation, Offline | A message always has a recipient and a body; its figures were checked on the item's page; O6 holds no input; offline is the field app's [06 §9] | — |

For a pack the nouns change: "Couldn't approve the pack.", "This pack changed since you opened it.", "This pack no longer exists."

## 9. Overlays and emails

- O6 opens no overlay.
- **Emails.** Confirming starts the decision job, which sends M6 to the recipients in the same thread [INV · M6; 07 §11]. Whether a reply to an outside sender carries any link is M6's spec [06b · Emails]; O6 shows whatever M6 will send, so the two never differ. A pack with no email behind it is G3-Q6. Nothing else is sent: no M8.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 560 wide, centred; at 1040 high, a long message scrolls inside |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Full width less 20 a side (350 at 390), up to the dynamic viewport's height. The recipients keep their two columns; addresses and attachment names wrap anywhere. The buttons each take the full width in DOM order, "Approve and send" last (**proposed**; one rule for O6, O7 and O13) |

Test widths 1920, 1440, 1280, 1024, 768 and 390; at 320 nothing scrolls sideways.

## 11. Motion

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Dialog and scrim | open, close | Scale 0.98 to 1 with a fade, `--dur-panel`, `ease-enter` and `ease-exit` [05 §8] | Fade |
| Message | read again after 412 | Swaps in place | The same |
| Buttons | hover, press | Colour at `--dur-fast` | The same |
| Busy button | the decision runs | The icon spins (`animate-spinner`) | Still icon |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- **Dialog.** `role="dialog"`, `aria-modal="true"`, labelled by the title and described by the Banner's sentence, so a screen reader hears that it leaves the company on opening. Focus is trapped and returns to the opener's button.
- **First focus.** The secondary button, the choice that sends nothing (**proposed**).
- **Close.** The IconButton is named "Close", as drawn.
- **Recipients.** A `dl`; each address in `bdi`; the Pill reads "Outside your company".
- **Message.** An `article` named "The message as it will arrive" (`VisuallyHidden` heading); sanitised [MP 6.9]; never announced live. While the body overflows, the scrolling area is focusable and named "Message and attachments".
- **Attachments.** A list named "Attachments"; each item reads "{name}, {size in words}", such as "North_week46_availability.xlsx, 184 kilobytes".
- **Names.** The primary keeps its label first: "Approve and send the reply to quality.desk@regulator.example".
- **Live regions.** The failure Banner is `role="alert"`; "Approving and sending the reply" is a polite status.
- **Contrast and surfaces.** `focus-visible:focus-ring` on every control; AA in both themes. O6 carries data, so its glass stays at least 86 % opaque (P41); it turns solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | At release MVP no opener mounts O6 and its code is not in the route's bundle | "O6 stays off at release MVP" |
| 2 | At V1, "Approve and send" on an external reply opens O6 from F5, E7, F3 and H1, and posts nothing until it is confirmed | Playwright: "O6 confirms an external send from each opener" |
| 3 | O6 shows the To, Cc and Subject, the message, each attachment with its size and the number check of the outgoing read, with "Outside your company" on each outside recipient | "O6 shows the message as it will arrive" |
| 4 | Confirming sends one decision with `approved`, the hash O6 showed and an `Idempotency-Key`; a retry reuses the key | "O6 sends one approval per press" |
| 5 | After success O6 closes and each opener shows the result of section 3 | Playwright: "O6 hands each opener its result" |
| 6 | "Back to edit" on F5 opens the editor; "Cancel", "Close", Escape and the scrim send nothing and return focus | "O6 closes without sending" |
| 7 | 412 reads the message again with the banner; 409, 404 and 403 close with the opener's copy; a time-out and 429 keep O6 open with their Banner | "O6 handles a failed send" |
| 8 | A held figure disables "Approve and send" with its reason | "O6 refuses a message with a figure held back" |
| 9 | A long message scrolls inside while the head, banner and actions stay in view | Playwright: "O6 scrolls a long message inside" |
| 10 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "O6 at the test widths" |
| 11 | Keyboard: focus starts on the secondary, Tab reaches every control, Escape closes | Playwright: "O6 works by keyboard" |
| 12 | No serious or critical axe violation in both themes, in the default, loading and failed states | Playwright: "O6 passes accessibility checks in both themes" |

**Settled by approved decisions, not reopened:** external sends and O6 arrive with V1 under `external_sends` (N2); routine internal replies go out on their own and the rest wait (S4, P69); an author may approve their own reply (P33); a figure held back blocks approval (P61).

**For the user (02b §5):** none for the MVP: O6 is V1 [02 · N2]. Its proposals wait under "For a later step".

**For the architect, at the start of Phase 2 (02b §5):**

**Settled by ADR 0010 (20 Nov 2026):**

- **O6-Q1 · ADR 0010:** (a); one outgoing read, rendered by the same code the send job uses; the send job re-renders and refuses a changed hash.
- **O6-Q2 · ADR 0010 (06 Q20):** (b); O6 is a dialog in `components/overlays`, with its store in `lib/approvals`.
- **G3-Q4 · A pack through O6**, already with the architect: under (a) G3 and E7's pack card open O6, and 06b's O6 row gains `compliance_pack` and G3.

**For a later step:**

- **O6-Q3 · Before the V1 build (user):** "Back to edit" where the opener holds an editor and "Cancel" elsewhere; the "Outside your company" Pill on each outside recipient; first focus on the secondary; the scrolling body; a lazy import behind the flag; `FileChip`; the token names of section 4. Recommendation: accept all.
- **O6-Q4 · Route map and E7** (main thread): under G3-Q4 (a), E7 §7's "Approve" on a pack card opens O6 like "Approve and send" does.
- **O6-Q5 · Fixtures** (step 2.5): `outgoingFixtures.*`, and a size on F5's attachment.

**Built in batch 3.4** (26 Nov 2026):

- Built in `components/overlays` and `lib/approvals`, opened by F5, F3 and E7 (P224). Every external reply asks it: the decision hooks route by recipient, and E7's approve refuses an external reply itself.
- Recipients show their address; links' targets and the text part are P226. `SafeEmailBody` takes `tabbable={false}` here (P225). Live sends stay blocked until V1 (P228).

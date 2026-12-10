# O13 · Confirm destructive action

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O13 · Confirm destructive action [INV · O13] |
| Opened from | MVP: J3 "Deactivate" and "Withdraw"; I2 "Remove access"; J13 "Retire"; J20 "Remove the logo"; F7 "Delete"; E4 "Replace"; E5 "Cancel analysis". V1: J15 "Revoke" a key (`integrations`); J16 "Revoke" a device (`field`); J3's removal of an organisation admin (P75). Field app, V1: K9 "Sign out", in the phone form. Section 3.2 holds every opener with its copy [06b · O13; each opener's §9] |
| URL state | None [06b · O13] |
| Release | MVP, no flag [INV · O13]; each opener keeps its own flag |
| Label | inferred [INV · O13, "MVP · inferred"]. The long form is drawn [board dialogs-and-feedback]; the short form is the drawn dialog without its field (**inferred**); the phone form follows the phone kit's Sheet (**inferred**, 06c §9). Each opener's copy is its own spec's |
| Can see it | Whoever may take the opener's action: "that of the action" [06b · O13] |
| Can act on it | The same; the API checks the capability again on the write [06 §8] |

## 2. Reference

- **Drawn once**, as "Confirm what can't be undone · The red button wakes only when the name is typed." [board dialogs-and-feedback]: `role="alertdialog"`; the title 'Revoke the key "Ticketing sync"?'; the line "Ticket updates stop at once. Requests already made stay in the audit log. This can't be undone."; the label "Type Ticketing sync to confirm" over an Input holding "Ticketing sy" in its focus state; "Cancel" and the danger "Revoke key", disabled. Screenshots: `reference/screenshots/dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`. Sample text: the product shows the opener's.
- **Kit.** 05 §10 lists `ConfirmDialog` beside `Dialog`: "a destructive confirm wakes only when the name is typed". 06 §2.2 makes O13 a kit composition in `components/`, with no data of its own (inferred, 1C).
- **Width.** 440, "for short confirmations" [02 · DS2; 05b · `max-w-dialog`]; the long form keeps it, since its one field fits.
- **Phone.** No board draws the phone [06c §9]. The phone form is the phone kit's `Sheet` [06c §3], as K3's finish Sheet and K9's sign-out Sheet are drawn in words: Daylight by default, no glass or blur (P91).

## 3. Purpose, entry points and exits

Make a person stop before an action that loses something: say what is lost and what stays, and, for what cannot be undone, ask for its name to be typed [INV · O13; board dialogs-and-feedback].

### 3.1 The two forms

| | Short form | Long form |
| --- | --- | --- |
| When | The loss can be made good: the account turned back on, the person added again, the file or analysis started again. Also the approved exceptions: J13's Retire (P82) and F7's Delete (02b §2), which are final | The action cannot be undone, and the thing has a name an admin entered, safe to show and type [INV · O13; board] |
| Title | A question naming the action and the thing: "{Verb} {thing}?" | The same |
| Body | One paragraph: what is lost, then what stays; "This can't be undone." when it can't. A second paragraph only when the API adds one (J3) | The same, ending "This can't be undone." |
| Field | none | The label, then an Input; the danger button wakes only when the value matches |
| Buttons | Secondary first: "Keep {thing}", or "Cancel" where nothing reads better, the board's word. Then danger: "{Verb} {thing}" | The same |
| Role and first focus | `alertdialog`; focus on the secondary, the choice that loses nothing (approved, P102) | `alertdialog`; focus in the field (approved, P102) |

- **Matching** (approved, P102): the typed text equals the value once outer spaces are trimmed, ignoring case, both in Unicode NFC form. Paste is allowed. Enter submits once it matches.
- **What O13 does on confirm.** It closes and hands the choice back; the opener sends its write and shows its own busy state, success and failure, as each opener's §7 sets. The phone form stays open while K9's write runs, since the wipe follows the answer [K9 §8].

### 3.2 Every opener

Release MVP unless marked. "Lost" is what the action takes away; the body says what stays.

| Opener · action | Form | Exact copy (title · body · field · secondary · danger) | Lost | Write |
| --- | --- | --- | --- | --- |
| J3 · Deactivate | short (approved, P74) | "Deactivate {name}?" · "{name} loses access to every workspace in {organisation} at once. Invitations waiting for {email} are withdrawn. Their name stays on notes, approvals and the audit log. You can turn the account back on later, but their access must be given again." · when the person is a named approver, a second paragraph from the API: "{name} approves {item types} in {workspace}. Until a workspace admin names someone else, those items wait for the fallback approver." (J3-Q5) · "Keep the account" · "Deactivate account" | access to every workspace in the organisation; waiting invitations; approver duties | `POST /v1/organisations/{organisationId}/users/{userId}/deactivate` (**inferred**) |
| J3 · Withdraw an invitation | short (P74) | "Withdraw the invitation for {email}?" · "The link in their email stops working. You can invite them again later." · "Keep the invitation" · "Withdraw invitation" | the invitation's link | `POST /v1/organisations/{organisationId}/invitations/{invitationId}/withdraw` (**inferred**) |
| I2 · Remove access | short (inferred: adding again gives access back) | "Remove {name} from {workspace}?" · "{name} loses access to {workspace} at once: its data, approvals and reports. Their name stays on notes, approvals and the audit log. To give access back, add them again." · on the admin's own row: "You lose access to {workspace} at once. As an organisation admin you can add yourself again from Workspaces." · "Keep access" · "Remove access" | access to one workspace | `POST …/memberships/{membershipId}/end` (**inferred**; memberships end, never deleted [0009 · C5]) |
| J13 · Retire an action | short (approved, P82) | "Retire this action?" · "{title} stops being suggested on new notes. Notes that already list it keep it. A retired action can't be brought back; add a new one instead." · "Keep the action" · "Retire the action" | the action, for good | `POST /v1/workspaces/{ws}/library-actions/{id}/retire` with `If-Match` (**inferred**) |
| J20 · Remove the logo | short (approved, P84) | "Remove the logo?" · "Reports built from now on show the name alone. Reports already sent keep their logo." · "Keep the logo" · "Remove the logo" | the logo on new reports, until one is uploaded again | `DELETE …/branding/logo` (**inferred**) |
| F7 · Delete a held email | short (F7-Q2, settled 02b §2: nobody types an address taken from untrusted mail) | "Delete this email?" · "The email from {address} and its attachments are removed from CellScribe. This can't be undone. The audit log keeps a record that you deleted it." · "Keep the email" · "Delete email" | the email and its attachments, for good | `DELETE …/quarantine/{emailId}` (**inferred**) |
| E4 · Replace a file | short (settled 02b §1) | "Replace {file}?" · "The new file replaces its rows for {period}. The days are analysed again, and reports already sent are marked "data changed after sending"." · "Keep the current file" · "Replace the file" | nothing deleted: the old load stays in the history, marked replaced [DID · Lineage] | `POST …/files` with `replaces_load_id` and an `Idempotency-Key` |
| E5 · Cancel an analysis | short (settled 02b §1) | "Cancel this analysis?" · "CellScribe stops after the current step. Results so far are discarded; the files and their data health stay, and you can start the analysis again." · "Keep running" · "Cancel analysis" | the results so far | `POST /v1/workspaces/{ws}/runs/{runId}/cancel` (**inferred**) |
| J15 · Revoke a key (V1, `integrations`) | long [INV · O13] | "Revoke this key?" · "Anything that uses “{name}” stops working at once. This can't be undone. The audit log keeps a record that you revoked it." · field "Type {value} to confirm" (approved, P102), the value the key's name · "Keep the key" · "Revoke key" | the key, for good | `DELETE …/api-keys/{keyId}` [DID · Endpoints] |
| J16 · Revoke a device (V1, `field`) | long [INV · O13] | "Revoke this device?" · "{owner}'s {model} loses access to CellScribe, and the data on it is wiped. Visits and results that haven't synced from it are lost. This can't be undone. The audit log keeps a record that you revoked it." · field "Type {value} to confirm" (approved, P102; J16-Q4), the value the owner's display name · "Keep the device" · "Revoke device" | the phone's access and its unsynced results, for good (J16-Q3) | `DELETE …/devices/{deviceId}` (**inferred**) |
| J3 · Remove an organisation admin (V1) | short (**proposed**: giving the role again undoes it) | O13 with a fresh MFA check (approved, P75); copy set with backlog B27 | the organisation admin role | with B27 |
| K9 · Sign out (field app, V1) | short, phone Sheet [K9 §9] | "Sign out of CellScribe?" · "This phone leaves {workspaceName}, and CellScribe's data on it is deleted. Your synced results stay in CellScribe. To use this phone again, you'll need a new code from your admin." · "Stay signed in" · "Sign out". Offered only when nothing waits to sync (approved, P89) | the phone's enrolment and its local data | `POST /v1/devices/me/sign-out` (**inferred**, 06c §5.4) |

- **Not openers, by their own specs:** K3's finish Sheet uses the same phone `Sheet` but deletes nothing, so it is not O13 [K3 §9]; nor are J10, J11, J12, K8, K6, D9, D13 or F8.
- **Openers waiting on a decision:** J15-Q5 (Disconnect, short), K13-Q3 (Cancel visit, short), K8-Q3 (Remove, long), J19-Q4 and J18-Q4. Each recommendation keeps O13 out except J15-Q5 and K13-Q3.
- **Exits.** Keep closes back to the trigger; confirm closes and the opener moves focus as its §9 sets: J3 to the row's state cell; J13 to the next row's "Edit", else the card's heading; J20 to "Choose a file"; E4 into O11; E5 to the stopping banner. Where an opener names none (I2, F7, J15, J16), focus goes to the next row's first action, else the list's heading (approved, P102).

## 4. Layout

**Web.** An alert dialog (`ConfirmDialog`), glass, centred over the plain scrim, 20 from the viewport's edges, at most 440 wide [board; 02 · DS2].

| Part | Rule [board; cs-foundation] | Utilities |
| --- | --- | --- |
| Dialog | padding 24, radius 16, stack gap 16 | `glass rounded-lg p-6 gap-4 w-full max-w-dialog`; layer `fixed inset-0 grid place-items-center p-dialog-viewport z-(--z-dialog)`; scrim `inset-0 bg-scrim` |
| Head | stack gap 6: the title 600 16/24, then the body 13/20 Mist; a second paragraph 8 below the first (**proposed**) | `flex flex-col gap-stack-tight`; `text-dialog-title`; `text-secondary text-text-muted` |
| Field, long form | gap 6: the label 500 12/16, the Input 40 | `Field` `gap-field`; `Input` |
| Actions | at the end, gap 8, 40 high | `flex justify-end gap-2`; `Button` secondary, danger |

**Phone (field app).** A bottom `Sheet` in dp from the theme [06c §9]: full width, at most 560 and centred on large screens; top corners `rounded-t-sheet` (22); solid Daylight or Midnight surface, no glass (P91), over the scrim. Top to bottom: the handle (36 × 4, `w-sheet-handle h-sheet-handle-h`) centred in a 40 head row (`h-sheet-head`); the title in `text-section-heading` (16/24); the body at 16/24, the phone's body size [06c §8]; in the long form, the label and a 48 Input; then the actions, each 48 high (`h-sheet-item`), 8 apart, side by side with the secondary at the start, stacking at full width when they don't fit, the danger one at the bottom [K9 §10]. Inline padding 16; the bottom padding adds the safe area.

## 5. Components

- **Web kit** [05 §10]: `ConfirmDialog` (with `Dialog`, `Scrim`, `Glass`), `Field`, `Input`, `Button` (secondary, danger). Home `components/overlays/confirm-dialog.tsx`, presentational [06 §2.2]; the opener passes its copy from its own namespace; the typed label's pattern and "Cancel" sit in `common`. No new component.
- **Phone kit** [06c §3]: `Sheet`, `Button` (secondary, danger), `Input`. A shared composition `apps/field/components/confirm-sheet.tsx` (approved, P102), which K9's `sign-out-sheet` wraps, so later phone openers share one form. No new component.

## 6. Data

O13 reads and writes nothing itself; the opener passes everything.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Form | `short` or `long` | — | 3.1 | — | — |
| Title, body | display text; one or two paragraphs | — | 3.1; the second paragraph is display text from the API (J3-Q5) | the opener's messages; J3's paragraph from its user read | — |
| Value to type | display text, long form only | — | shown in the label, in `bdi` | the opener's read: the key's name [J15 §6], the owner's display name [J16 §6] | `apiKeysSample` ("Operations agent platform"); `devicesSample` ("Hamza Qureshi", Pixel 8) |
| Secondary, danger labels | display text | — | 3.1 | the opener's messages | — |
| Opener's write | — | — | — | section 3.2's last column | the openers' own |

**Fixtures for tests**, all the openers': J3 `usersFixtures.sampleTelecom` and its invitations; I2 `membershipsFixtures`; J13 `actionLibraryFixtures.exportActions`; J20 `brandingFixtures.withLogo`; F7 `quarantineFixtures.detail`; E4 `loadsFixtures`; E5 `runsFixtures.running`, `.cancelAccepted`; J15 `apiKeysSample`; J16 `devicesSample`; K9 `signOutFixtures.allSynced`. Sessions `meFixtures.orgAdmin` (J3, I2), `.workspaceAdminOnly` (J13, J15, J16, F7), `.setupAdmin` (J20); the clock `clockFixtures.referenceMorning`. The kit gallery shows the board's own sample, "Ticketing sync".

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Confirm, short form | The danger button | O13 closes; the opener sends its write | the opener's action | O13 itself | the opener's toast, such as "Account deactivated · {name}" | the opener's, such as "Couldn't deactivate {name}. The request timed out." with "Retry" |
| Type the value | Typing or pasting in the field | The danger button wakes when the value matches; a shown mismatch clears | — | — | the danger button's enabled look | — |
| Confirm, long form | The danger button, or Enter in the field | As the short form, once it matches; otherwise the field's error | the opener's action | the typed value | the opener's, such as "Key revoked · {name}" | the opener's, such as "Couldn't revoke the key" with "Retry" |
| Keep | The secondary; Escape; Android's back on the phone | Closes; nothing changes | — | none | focus returns to the trigger | — |

The scrim does not close O13, as an alert dialog (approved, P102, the same on the phone). While the danger button is not awake it stays focusable with `aria-disabled` and its reason [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Short form | an opener of that form | its row of 3.2 | each opener's default |
| Long form, empty | open | its row of 3.2; the danger button asleep, reason "Type {value} to confirm." | J15, J16 at V1 |
| Long form, typing | part typed | as drawn: 'Revoke the key "Ticketing sync"?' · "Ticket updates stop at once. Requests already made stay in the audit log. This can't be undone." · "Type Ticketing sync to confirm" · "Ticketing sy" · "Cancel" · "Revoke key", asleep [board] | gallery |
| Long form, mismatch | confirm before it matches | Under the field: "That doesn't match. Type {value} to confirm." (**proposed**); the field keeps the text | J15 with a typo |
| Long form, matched | the value matches | The danger button awake | J15 |
| Phone, signing out | K9's write runs | "Sign out" in its loading form; "Stay signed in" disabled; announced "Signing out" [K9 §8] | `signOutFixtures.allSynced`, slow |
| Phone, failed | time-out or 5xx | The Sheet closes; K9's critical Banner "**Couldn't sign out.** Nothing was deleted. Try again." [K9 §8] | `problemFixtures.timeout` (field) |
| Not applicable | Loading, Empty, Error, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline | O13 holds no data; a missing capability disables the opener's trigger, so O13 never opens; errors are the opener's; offline, the phone disables "Sign out", so the Sheet cannot open [K9 §8] | — |

## 9. Overlays and emails

- O13 opens no overlay and sends no email; no opener's action sends one either (J3 §9, I2 §9).
- O4's help for each opener covers its action; O13 adds none.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 440 wide, centred |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Full width less 20 a side (350 at 390); the title and body wrap; the buttons each take the full width in DOM order, the danger one last (approved, P102; one rule for O6, O7 and O13) |

**Field app** [06c §9]: compact phones (360 × 640) and standard (412 × 915) as section 4; large screens 600 and wider, the Sheet at most 560, centred; landscape, the Sheet up to the full height, its body scrolling; font scale up to 200 %, every line wraps and the buttons stack, the danger one at the bottom [K9 §10].

Web test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Dialog and scrim | open, close | Scale 0.98 to 1 with a fade, `--dur-panel` [05 §8] | Fade |
| Phone Sheet and scrim | open, close | Slides up from the bottom edge over `--dur-panel` (200 ms) [K9 §11] | Fade [06c §8] |
| The danger button | wakes on a match | Colour at `--dur-fast` | The same |
| Phone busy button | K9's write runs | The icon spins | Still icon |

## 12. Accessibility

- **Web.** `role="alertdialog"`, `aria-modal="true"`, labelled by the title and described by the body, as the board marks it; focus is trapped; first focus as 3.1; Escape keeps; focus returns as section 3.2's exits say.
- **The field.** Labelled by "Type {value} to confirm", the value in `bdi` for names in other scripts; `autocomplete="off"`, `spellcheck="false"`, `autocapitalize="off"`; paste allowed. The asleep danger button keeps focus and names its reason through `aria-describedby`; a mismatch error is tied the same way and announced politely.
- **Names.** The danger button keeps its visible label first [WCAG 2.5.3]: "Revoke key Operations agent platform", "Deactivate account Sam Example" as accessible names (**proposed**).
- **Phone (TalkBack).** The Sheet is modal (`accessibilityViewIsModal`), takes focus on its title and holds it; Android's back and the secondary close it; focus returns to the trigger; 48 dp targets; "Signing out" is a polite live region [K9 §12].
- **Contrast and surfaces.** `focus-visible:focus-ring` on every control; AA in both themes, including the asleep danger button's disabled colours, which explain themselves on hover and focus; the web dialog turns solid under reduced transparency or solid surfaces (P43); the phone is solid always (P91).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked; field app jest-expo) |
| --- | --- | --- |
| 1 | The kit gallery's long form matches the board's composition in both themes | Playwright: "O13 matches the Dialogs board in the gallery" |
| 2 | Each web opener of 3.2 opens its form with its exact copy and sends nothing until confirmed | Playwright: "O13 confirms each opener's action" |
| 3 | The short form starts with focus on the secondary; the long form in the field | "O13 places first focus by form" |
| 4 | The long form's danger button stays asleep, focusable and explained until the value matches, ignoring case and outer spaces; Enter confirms only on a match; a mismatch shows its error | "O13 wakes the danger button on the typed name" |
| 5 | Keep and Escape leave everything unchanged and return focus to the trigger; a click on the scrim does nothing | "O13 keeps the item when not confirmed" |
| 6 | On confirm O13 closes and the opener's write, feedback and focus follow its own spec | Playwright: "O13 hands the opener its confirmation" |
| 7 | J3's second paragraph shows only when the API returns it | "O13 shows the API's extra paragraph" |
| 8 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "O13 at the test widths" |
| 9 | No serious or critical axe violation in both themes, short and long forms, with a mismatch showing | Playwright: "O13 passes accessibility checks in both themes" |
| 10 | K9's Sheet shows its copy, keeps focus, closes on back, and stays open with "Sign out" loading until the answer | jest-expo: "O13 phone sheet confirms K9's sign-out" |
| 11 | At 200 % font scale the Sheet's buttons stack with the danger one at the bottom, and nothing truncates | jest-expo: "O13 phone sheet at large font sizes" |

**Settled by approved decisions, not reopened:** Deactivate and Withdraw use the short form (P74); Retire is final after the short form (P82); Remove the logo uses the short form (P84); signing out with results waiting is blocked, not confirmed (P89); a second organisation admin is removed with O13 and a fresh MFA check from V1 (P75).

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O13-Q1 · P102:** F7's Delete keeps the short form, so nobody types an address taken from untrusted mail; the long form applies where the action can't be undone and the name is one an admin entered (rule of 3.1).
- **O13-Q2 · P102:** the typed label reads "Type {value} to confirm", as the board draws it; J15 and J16 adopt it.
- **O13-Q3 · P102:** the secondary reads "Keep {thing}" where the thing has a short name, else "Cancel", so J13's becomes "Keep the action"; typed names match ignoring case and outer spaces, and paste is allowed; focus starts on the safe button in the short form; the scrim does not close; on phones the buttons stack with the main one last (DOM order); focus after confirm for I2, F7, J15 and J16; the phone `confirm-sheet`.

**For the architect, at the start of Phase 2 (02b §5):** nothing new. J3-Q5 (the approver paragraph the API adds) is settled by ADR 0010, which also has J3 and I2 add a paragraph listing the person's phones with their last sync (FA-10). J16-Q3 (when a revoked phone learns of it) is answered in part: the phone learns at its next contact (pull only), and revocation wipes it.

**Settled in the group review (main thread, 20 Nov 2026), P102's rules in one place:**

- The secondary reads "Keep {thing}" where the thing has a short name, else "Cancel".
- Typed names match ignoring case.
- Focus starts on the safe button.
- The scrim does not close the dialog.
- The main button is last on phones.
- The typed label reads "Type {value} to confirm". J15 and J16 adopt it.
- A disabled reason reads "Needs the {roles} role."

**For a later step:**

- **O13-Q4 · Route map** (main thread): 06b's O13 row gains K9's phone form and J3's V1 removal of an organisation admin (P75); the inventory's row names J3, I2, J15 and J16 only.
- **O13-Q5 · Body order** (copy review, step 2.3): the board ends the body with "This can't be undone."; F7, J15 and J16 put it before the audit-log sentence. Recommendation: end with it, as drawn.
- **O13-Q6 · V1:** the copy for removing an organisation admin, with backlog B27; the openers waiting on J15-Q5, K13-Q3, K8-Q3, J18-Q4 and J19-Q4.

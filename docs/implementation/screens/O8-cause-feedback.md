# O8 · Cause feedback

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O8 · Cause feedback |
| Opened from | D4: "Reject" on a cause row opens the reject form; "Accept" there records at once [D4 §7; D4-Q9]. E6: the likely cause in an issue row, a button (E6-Q2), opens the check form; not on phones, where cause feedback stays on D4 [E6 §10]. [INV · O8; 06b · Overlays] |
| URL state | None [06b · O8]. The opener passes `issueId`, an optional `causeCode` (absent: the issue's leading cause) and the form, `check` or `reject` (**inferred**) |
| Release | MVP, no flag [INV · O8] |
| Label | confirmed [INV · O8; PLAN · Functionality map, Likely cause with confidence; DID · Morning triage]. The two forms, the right-cause choice and the request body are **inferred**; "Not sure yet" is approved (P101) |
| Can see it | Whoever can open it: `issues.read` on D4 and E6 [07b · 4] |
| Can act on it | Accept and reject: `issues.label`, held by Engineers, Reviewers and Managers (P60), and `accept` or `reject` in the cause's `allowed_actions` [F3]. The web never compares roles [0009 · C13] |

## 2. Reference

Partly designed.
- **Words.** D4's Likely causes card: "Accept", "Reject", "Rejecting a cause asks for a reason" [board d4-issue-analysis]. The Cards board's issue card: "Accept cause", "Choose another" [board cards · Issue].
- **Form.** The reject dialog D4's board draws for the note: glass, 460 wide (DS2's form width), 20 from the viewport's edges, centred over the plain scrim; a head of title and 14/20 Mist line, gap 4; a labelled choice; a Field with a Textarea; Cancel and the main button [board d4-issue-analysis--reject-the-note]. The Dialogs board draws its reasons as radios, the Checkbox's radio form (DS6), which O8 uses since one cause is chosen [board dialogs-and-feedback · Reject with a reason]. O7 draws its reasons as chips because its screen boards do [O7 §2]; O8's choices are long cause names with their confidence, which fit radio rows better. Screenshots `reference/screenshots/d4-issue-analysis--midnight--reject-the-note.png`, `dialogs-and-feedback--midnight.png` and their Daylight pairs.
- **Cause row.** D4's: the name (500 14/20) over a 12/16 Mist line, and the wide Confidence "High · 82%" [D4 §4.1].
- No designed screen draws O8, so it has no pixel test.

## 3. Purpose, entry points and exits

Let the person who knows the network accept the likely cause, or reject it and choose the right one, so the answer is stored with the facts that produced it and teaches the cause model [INV · O8; DID · Morning triage, step 5].

What the feedback changes, and what it does not:
- **Stored.** A label in `ai.label`, "with the facts that produced" the cause [DID · Table catalogue; ARCH · Other flows, Learning loop] (confirmed).
- **Retraining.** Weekly per workspace, once enough new labels exist; the new model is scored on a held-out set and replaces the current one only if it beats it; the old one stays for rollback [ARCH · Other flows, Learning loop; PLAN · Step by step, 9; 07 §7] (confirmed).
- **This issue.** Its causes and confidence stay as computed: an issue is never edited, and a re-run supersedes it [DID · Rules the model enforces] (inferred). The cause row shows the verdict, "Accepted by you" or "Rejected by you" [D4 §7].
- **The note.** It does not change; a reviewer who disagrees with it rejects it through O7 with "The cause is wrong" (approved, P101).

**Entry points:** section 1. **Exits:** back to the opener, focus on the trigger; the opener reloads the cause.

## 4. Layout

**Kind:** a modal Dialog, centred over the plain scrim [05 §7; P41]. **Size:** `max-w-dialog-form`, 460 wide (DS2); as tall as its content, at most the viewport less `p-dialog-viewport` (20) on each edge, the body scrolling.

Both forms share the viewport (`fixed inset-0 grid place-items-center p-dialog-viewport z-(--z-dialog)`, `Scrim` `inset-0 bg-scrim`) and the Dialog (`glass rounded-lg p-6 gap-4 w-full max-w-dialog-form`). The head is a row, space between: a title block, gap 4, of the `h2` (`text-dialog-title`) and the line "NR_0412_2 · PSCell change success · 17 Nov" (`text-body text-text-muted`, as D4's reject line [board d4 reject]); then the close `IconButton` sm "Close" (`-mt-1 -me-2`).

### 4.1 Check form (E6)

| Part | Rule | Kit and utilities |
| --- | --- | --- |
| Title | "Is this the right cause?", as the Dialogs board titles its questions | `text-dialog-title` |
| Cause | `text-label` Mist "Likely cause", 6 below it the cause row: a row that wraps, space between, gap 8 × 16; the name block (the name 500 14/20 over its 12/16 Mist line), then `Confidence` wide | `text-label text-text-muted`; `Confidence` wide (`w-conf-bar-lg`) |
| Verdict line | Only when the cause holds a label: "You accepted this cause at 08:12." or "Sara Nasser rejected this cause at 07:58." | `text-secondary text-text-muted` |
| Help | "Your answer is stored with the facts behind this cause and used in the weekly retraining. This issue's causes don't change." | `text-meta text-text-muted` |
| Actions | End-aligned, gap 8: secondary "Choose another", primary "Accept cause" [board cards · Issue] | `Button` secondary, primary; `justify-end gap-2` |

### 4.2 Reject form (D4's "Reject"; E6's "Choose another")

| Part | Rule | Kit and utilities |
| --- | --- | --- |
| Title | "Reject the cause", as D4's "Reject the note" [board d4 reject] | `text-dialog-title` |
| Rejected cause | `text-label` Mist "CellScribe suggested", then the cause row as 4.1 | as 4.1 |
| Choice | `fieldset`, `legend` "What caused it?" (`text-label`), 6 below it the radios, gap 6, each at least 32 high: every other cause of the issue in the API's order, its name then a Mist " · Low · 14%"; "Another cause", which shows a `Select` under it at the fieldset's width, grouped by family [J13 §5]; "Not sure yet" (**proposed**, O8-Q1). "Another cause" shows only when the cause list holds a cause the issue does not | Checkbox, radio form (DS6) `min-h-target-pointer gap-check`; `Select` with groups and typeahead |
| Note | `Field` "Anything to add?" with the hint "Optional", `Textarea` (kit height), placeholder "For example: the transport team confirmed the link was healthy overnight" [board d4 reject] | `Field`, `Textarea` |
| Help | As 4.1 | `text-meta text-text-muted` |
| Banner | Only after a failed save (section 8), above the actions | `Banner` compact |
| Actions | End-aligned, gap 8: secondary "Cancel", primary "Reject cause" | `Button` secondary, primary |

"Reject cause" is primary, not danger: a label stops nothing and sends nothing, where O7's danger "Reject note" stops a note (inferred). Pressing "Choose another" swaps the check form for the reject form in place, with the same cause.

## 5. Components

- Kit: `Dialog`, `Scrim`, `IconButton` sm, `Button` (primary, secondary), `Confidence` wide, `Checkbox` radio form (DS6), `Select` with groups and typeahead (approved for B3; J13), `Field`, `Textarea`, `Banner` (critical, warning, info; compact), `Toast`, `Skeleton`, `ErrorState`, `ActionButton`, `Tooltip` [05 §10; 06 §8, §9]. No new component and no new token.
- Icons [05 §9]: `x`, `circle-x`, `triangle-alert`, `info`.
- **Code home**, feature `worklist` [06 §2.2]: `components/cause-feedback-dialog.tsx`, `cause-check-form.tsx`, `cause-reject-form.tsx`, `cause-summary.tsx`; `schemas/cause-feedback-schema.ts` (Zod with React Hook Form [06 §10]); the write as `label()` in `services/issues-service.ts`, beside D4's accept; `services/causes-service.ts` for the cause list until "Shared lists" gives it one home (J13-Q5); `store/issue-store.ts` (D4's, keyed by issue) and `store/causes-store.ts`; `hooks/use-issue.ts`, `use-cause-list.ts`. D4 and E6's issues table are both `worklist`'s [E6 §5], so O8 crosses no feature; only the cause list is shared (O8-Q5). Copy in `worklist` [06 §12].

## 6. Data

Paths sit under `/v1/workspaces/{workspaceId}`. On D4 the issue is already in the store; from E6, O8 reads it, since E6's row names its cause without a code [E6 §6] (O8-Q7).

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Issue | `{ id, cell { name }, kpi { name }, day, run { status, superseded_by } }` | — | the head line "{cell} · {KPI} · {day}" | `GET …/issues/{issueId}` [DID · Endpoints; D4 §6] | `features/worklist/mocks/issues.fixtures.ts` · `issuesFixtures.nr04122` (D4's; E6's row 1); `.superseded` |
| Causes | `{ code, family, name, line, confidence_pct, confidence_word, label, allowed_actions }[]` | % | "Transport · X2 link degraded"; its line; "High · 82%"; the word from the API, its cut-offs not agreed [02 · I9] | → `causes` [DID · Examples; D4 §6] | `nr04122`'s three: X2 link degraded 82 %, missing neighbour relation 14 %, uplink interference 4 % [board d4] |
| Label | `{ verdict, right_cause_code, by_name, by_you, at }`; `verdict` `accepted` or `rejected` | — | 4.1's verdict line; D4's "Accepted by you" | → `causes[].label`, the newest verdict by anyone, `by_you` saying whether the caller gave it, `by_name` "Former member" once the person left (**inferred**; D4 names `verdict`, `by_name`, `by_you`; this adds `right_cause_code` and `at`; batch 5.5; P101); a cause code is at most 64 characters | none on `nr04122`; `.labelledByOther`: Sara Nasser rejected the leading cause at 04:58Z, 07:58 in Riyadh (approved, P101) |
| Cause list | `{ families: [{ code, label, causes: [{ code, label }] }] }` | — | the Select's groups and options | `GET …/causes` (**inferred**, as J13 §6) | `features/worklist/mocks/causes.fixtures.ts` · `causesFixtures.exportCauses` (J13's three); `.wider`: one test cause in each of the eight families of 07b, named as placeholders until backlog B14 (**proposed**) |
| Allowed actions | `accept`, `reject`, each with a reason when absent | — | `ActionButton`'s disabled form | → `causes[].allowed_actions` [F3] | `nr04122` (both, for the Manager); `.viewer` scenario (none) |
| Me | user, zone, capabilities | — | "you"; times in the zone (P59) | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Muhammad Aziz, Manager, Asia/Riyadh), `.engineer`, `.viewer` |
| Clock | instant | — | the time of a mock label | — | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.notFound`; new `.issueSuperseded` (409, **proposed**) |

**The write**: `POST …/issues/{issueId}/labels` [DID · Endpoints; 04b · ai.label], with an `Idempotency-Key` made once per press and reused on its resends [DID · Conventions; 06 §6.4]. No `If-Match`: a label is added, never edited (**inferred**). Bodies (**inferred**):
- accept: `{ "cause_code": "x2_link_fault", "verdict": "accepted" }`, as D4 sends it [D4 §6];
- reject: `{ "cause_code": "x2_link_fault", "verdict": "rejected", "right_cause_code": "missing_neighbour", "note": "…" }`; `right_cause_code` null means "Not sure yet", stored as its own value and left out of retraining (P122); `note` null or up to 500 characters (**proposed**).
- The answer is the label, 201 (**inferred**). The mock adds it to the in-memory issue, by "you" at the clock's time.

Scenarios [06 §7]: default `nr04122` with `exportCauses`; slow; error (503 on the write); no permission (403). Empty, partial and stale return the default: O8 holds one cause, and the marks show on its opener. Set in tests: `.wider`, `.labelledByOther`, `.superseded`, 404, 409, 422 and 429.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Accept the cause | "Accept cause" (check form) | Posts `accepted`; O8 closes | `issues.label` and `accept` | none: the dialog is the step | Toast "Cause accepted · {cell}"; E6's row reloads; focus returns to the cause | Section 8's failed banner; the press can be repeated with the same key |
| Choose another | "Choose another" | The reject form replaces the check form | `issues.label` and `reject` | none | Focus moves to the first radio | — |
| Choose the right cause | A radio; "Another cause" then the Select | Sets the form's value | as above | none | — | Section 8's validation |
| Reject the cause | "Reject cause" | Checks the form, posts `rejected` with the choice and the note; O8 closes | `issues.label` and `reject` | none | Toast "Feedback saved · {cell}"; D4's row shows "Rejected by you"; E6's row reloads; focus returns to the trigger | Validation under the fields; a failed save as section 8, the answer kept |
| Cancel, close | "Cancel", the close button, a press on the scrim; Escape when the note is empty | O8 closes; nothing is saved | — | none | Focus returns to the trigger | — |
| Retry the list | "Retry" under "Another cause" | Reads the cause list again | `issues.read` | none | The Select fills | The line stays |

A disabled button stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8]: "Needs the Engineer, Reviewer or Manager role." from `required_roles`; "A newer analysis replaced this issue." [D4 §7].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default, check | Opened from E6 | 4.1: "Is this the right cause?", "Likely cause", the cause row, the help, "Choose another", "Accept cause" |
| Default, reject | Opened from D4, or after "Choose another" | 4.2: "Reject the cause", "CellScribe suggested", "What caused it?", the other causes, "Another cause", "Not sure yet", "Anything to add?", "Optional", the placeholder, the help, "Cancel", "Reject cause" |
| Loading | The issue is not in the store yet (E6) | The head line, a 48-high cause row and three 32-high radio rows in skeleton; `aria-busy="true"` |
| Error | The issue read fails | `ErrorState` in the body: "Couldn't load this cause" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" |
| List error | The cause list fails | Under "Another cause": "Couldn't load the cause list." with tertiary sm "Retry"; the other choices work |
| Already labelled | The cause holds a label | 4.1's verdict line. In the reject form, under the help: "You rejected this cause at {time}. Saving again records your new answer." (**proposed**, O8-Q4) |
| Only one cause | The issue has no other cause and the list adds none | The radios hold "Not sure yet" alone; without "Not sure yet" the form cannot be saved, which is why it is offered (approved, P101) |
| Validation | Nothing chosen; "Another cause" with no pick; the note over 500 characters | Under the legend: "Choose the right cause, or Not sure yet."; under the Select: "Choose a cause from the list."; under the note: "Keep the note under 500 characters." Nothing typed is lost |
| Saving | After the press | The main button's loading form; the fields read-only |
| Failed | Time-out, network, 5xx | Critical compact banner: "**Couldn't save your feedback.** {cause line} Your answer is kept." The main button resends |
| Rate limited | 429 | Warning compact banner: "Too many requests. Try again in {seconds} seconds."; the main button waits |
| No permission | 403, or the capability or action missing | Warning compact banner: "**You can't give cause feedback.** Needs the Engineer, Reviewer or Manager role." The main button is disabled with the reason; `/v1/me` refreshes [06 §6.2] |
| Superseded | The run is superseded, or 409 | Info compact banner: "**A newer analysis replaced this issue.** Your feedback wasn't saved." The main button is disabled with D4's reason |
| Not found | 404 | "This issue no longer exists" · "Close" |
| Success | Saved | Section 7's toasts, `role="status"` |
| Not applicable | Empty, Partial, Stale, Waiting for approval, Offline | O8 holds one cause and no approval; marks show on the opener; a lost connection is an error [06 §9] |

## 9. Overlays and emails

- O8 opens nothing over itself and sends no email.
- **After a save** the opener reloads the cause: D4's issue store, E6's row [D4 §9; E6 §9]. 07 §8 names no label event, so another person's label shows on the next read (inferred; O8-Q4).
- **Beside O7.** Rejecting a note with "The cause is wrong" is O7's; under O7-Q4 it writes a label on the note, not on a cause, so a reviewer who also knows the right cause uses O8 as well (inferred).

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | The dialog, 460 wide, centred over the scrim |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; radios and buttons take a 44 hit area on coarse pointers [02 · DS5] |
| Phone, under 768 | Opened from D4 only [E6 §10]. The dialog fills the width less 20 each side; the cause row stacks the name block over the confidence; the actions stack at full width, the main button last, as O6, O7, O13, O9 and O12 |

## 11. Motion

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Dialog | Open, close | Scale 0.98 to 1 with a fade over the scrim, `--dur-panel` [05 §8] | Fade |
| Form swap; the Select appearing | "Choose another"; "Another cause" | In place, without motion | The same |
| Buttons, radios | Hover, press | Colour at `--dur-fast` | The same |
| Toast | Show, hide | Slide at `--dur-panel` | Fade |

## 12. Accessibility

- **Role.** Radix Dialog, `aria-modal="true"`, named by the `h2` and described by the line under it. The check form focuses its `h2` (`tabindex="-1"`), so the cause is read before the choice; the reject form focuses the first radio, read with its legend. Tab stays inside.
- **Escape.** It closes O8 while the note is empty; with text in it, Escape does nothing, so no text is lost by accident (as D4's editor [D4 §12]).
- **Choice.** Native radios in a `fieldset` with its `legend`; arrow keys move between them. Each reads its cause and its confidence in words: "Mobility, missing neighbour relation, confidence low, 14%". The Select follows "Another cause" in the order and is named "Another cause".
- **Names.** Confidence "Confidence high, 82%", the meter `aria-hidden`. Disabled buttons expose their reason through `aria-describedby`. Errors under fields are tied to them with `aria-describedby`; a failed save is `role="alert"`.
- **Contrast and surfaces.** AA in both themes; Mist on glass at 5.2:1 [05 §7]; the dialog turns solid with reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | "Reject" on a D4 cause opens the reject form for that cause; "Accept" on D4 does not open O8 | Playwright: "O8 opens its reject form from D4" |
| 2 | E6's cause button opens the check form for the row's leading cause, read from the issue | Playwright: "O8 opens its check form from E6" |
| 3 | "Accept cause" posts `accepted` with an `Idempotency-Key`, closes and shows the toast | "O8 accepts a cause" |
| 4 | "Choose another" swaps to the reject form; the radios list the issue's other causes in order | "O8 lists the issue's other causes" |
| 5 | "Another cause" shows the grouped Select, only when the list holds a cause the issue does not | "O8 offers the workspace's cause list" |
| 6 | Saving with nothing chosen shows the message and posts nothing | "O8 asks for the right cause" |
| 7 | "Reject cause" posts `rejected` with the right cause and the note; D4's row then reads "Rejected by you" | "O8 rejects a cause and records the right one" |
| 8 | A failed save keeps the answer and resends with the same key | "O8 keeps the answer when a save fails" |
| 9 | Without `issues.label` the main button is disabled and focusable with its reason | "O8 explains feedback a role cannot give" |
| 10 | A superseded issue disables saving with its banner | "O8 refuses feedback on a superseded issue" |
| 11 | Escape closes an empty form and does nothing once the note holds text | Playwright: "O8 keeps a typed note from Escape" |
| 12 | 1440, 1024, 768 and 390 behave as section 10 | Playwright: "O8 at four widths" |
| 13 | No serious or critical axe violation in both themes, over D4 and E6 | Playwright: "O8 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O8-Q1 · P101:** "Not sure yet" is offered, so nobody guesses a label; the cause is rejected without a right one.
- **O8-Q2 · P101:** rejecting the leading cause adds a label only; the note and the daily report stay as they are, and a reviewer rejects the note through O7.
- **O8-Q3 · P101:** the person who gave a verdict is named, and every reader sees the name ("Sara Nasser rejected this cause at 07:58."), as D4's `by_name`.

**Settled by ADR 0010 (20 Nov 2026):**

- **O8-Q4 · ADR 0010 (P122):** labels are added, never edited; the latest label per person counts; "Not sure yet" is stored as its own value and left out of retraining (it is not a rejection of the cause); a note of at most 500 characters is never used in training; disagreement between people leaves the item out of training.
- **O8-Q5 · ADR 0010 (06 Q20, 02b §1):** O8 lives in its feature (`worklist`), mounted by the opener's route; the cause list is one read-only reader in `lib/reference`.

**Settled in the group review (main thread, 20 Nov 2026):**

- NR_0412_2's impact is D4's in every fixture: 4,812 failed of 9,930 attempts, with E6's units (failed, users, drops). The cause shares are D4's: 82, 14 and 4 %.
- On phones, stacked dialog buttons put the main one last; O8 now follows O6, O7, O13, O9 and O12.

**For a later step:**

- **O8-Q6 · Contract (step 2.5):** the `/labels` body and answer, the label on each cause, the note's length, the 409 problem type.
- **O8-Q7 · E6's cause code.** E6's row names its cause without a code [E6 §6] while E6 passes "the leading cause's code" [E6 §9]; O8 reads the issue instead. The contract may add `likely_cause.code` to the row, saving that read.
- **O8-Q8 · The real cause list** waits for backlog B14 (N15). D4's board names a family "Radio", which is not among 07b's eight families.

**Answers to other specs:** D4-Q9: confirmed; D4's "Accept" records at once and O8's check form serves E6. E6-Q2: the check form is O8's E6 form.

**Built in batch 3.3** (26 Nov 2026):

- "Not sure yet" sends `not_sure` (P189). The mock keeps the right cause and the note.
- The cause cell in E6's table names itself with a hidden line inside the button, so its name holds its visible text.
- "Only one cause" is tested with a stubbed service; its switcher state is P206.

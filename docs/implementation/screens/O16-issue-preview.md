# O16 · Issue preview

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O16 · Issue preview |
| Opened from | D2: a click on an issue row outside its controls, Enter on the focused issue row, or on phones a tap on an issue card outside its name [D2 §7, §10]. D6: "Preview issue" on a cell in the site list [D6 §7]. [INV · O16; 06b · Overlays] |
| URL state | `?issue=<issueId>` [06b · O16]. Its nuqs parser lives in `lib/navigation` (**proposed**). Opening from a click adds one history entry; j and k on D2 replace it in place [D2 §7]; closing removes it. An address holding `?issue=` opens O16 over the loaded page |
| Release | V1, flag `web_workspace` [06b · O16]. With the flag off D2 and D6 are Page not found (A9), so O16 never shows |
| Label | inferred [INV · O16]. Its content and actions are drawn [board dialogs-and-feedback · Drawer]; its forms at each width, its read and its states are **inferred**; its width is **decision** (O16-Q1) |
| Can see it | `issues.read`: Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4] |
| Can act on it | "Open issue analysis": `issues.read`. "Assign": `issues.triage`, held by Engineers [07b · 4], and `assign` in the issue's `allowed_actions` [F3; D2 §7]. The web never compares roles [0009 · C13] |

## 2. Reference

Partly designed. The Dialogs and feedback board's "Drawer" is this preview over a worklist [board dialogs-and-feedback · Drawer], and the Glass board lists "Drawers, such as the issue preview" [board glass]. Screenshots `reference/screenshots/dialogs-and-feedback--midnight.png` and `--daylight.png`.

The board draws: the title "NR_0412_2" and the line "PSCell change success · 17 Nov"; the close button "Close the preview"; "51.5%" over "vs 74.5% normal", the critical pill at the end; "Likely cause" · "Transport" "High · 82%"; "Impact" · "2,140 attempts"; a divider; "For: X2 setup failures rose to 38 an hour from 02:10"; "Against: none found; interference counters stayed normal"; then "Open issue analysis" (primary sm, a link) and "Assign" (secondary sm). Padding 18 × 18 × 16, gap 14, the start corners rounded 16.

Where O16 departs from the board, it says so:
- **Width.** The board draws 360; the kit's drawer is 480 [board spacing-shape-and-layout · Drawer width]. Decision O16-Q1.
- **"Against".** The board marks it with a red minus; D4 marks it in Mist [board d4-issue-analysis], and red appears only for critical [DID · Principles 6; 05 §3.3]. O16 follows D4 (O16-Q4).
- **Impact.** The board, the Tables and the Cards boards give NR_0412_2 "2,140 attempts"; D4 and E6 give "4,812" failed. Settled in the group review: D4's figure, in every fixture.
- **Evidence words** come from the API: the board's "For" line is hourly, a V1 part under `hourly_data` [D4 §4.2].
- **Scrim.** None is drawn; the modal forms take the plain scrim (**inferred**: a modal layer marks the page behind as inert [05 §7]).

## 3. Purpose, entry points and exits

Show an issue's cause, impact and evidence at a glance without leaving D2's list or D6's map [INV · O16]: "the selected row drives the evidence panel on the right, so an engineer works down the list without leaving the page" [DID · Worklist wireframe; Morning triage, step 2].

- **Entry points.** Section 1.
- **Exits.** "Open issue analysis" to D4 [06b · D4]; back to the row or the "Preview issue" button on close; assigning stays in place.
- **Issues only** (answers D2-Q12): an episode row opens D3, and j or k onto an episode row closes O16 [D2 §7].
- **Plain evidence.** The For and Against lines carry no `SourceLink`: O5 over the drawer would stack a third blurred layer [MP 6.12]; the sourced evidence is one press away on D4 (inferred).

## 4. Layout

**Kind and size.** Three forms of one content (section 10 gives which width takes which):
- **Beside** (D2 from 1280): a non-modal panel in the page, after the table frame, as tall as the frame; the Card's panel surface, since it sits on the page, not over it [05 §6.2, §7].
- **Drawer** (D2 from 768 to 1279; D6 from 768): modal, glass, at the inline end, full height, over the plain scrim.
- **Sheet** (under 768): the Glass board's phone sheet [board glass].
- **Width** in the first two: 360, as the board draws it, `w-drawer-preview` (**proposed** name for the existing 360 of `--container-menu-wide` [05b]); 480 (`w-drawer`) if O16-Q1 keeps the kit's width.

| Part | Rule | Kit and utilities |
| --- | --- | --- |
| Beside | A column, gap 14, padding 18 × 18 × 16; the frame's surface | `Card`: `bg-panel panel-backdrop shadow-panel rounded-lg border border-border pt-drawer-pad px-drawer-pad pb-4 gap-card-loose w-drawer-preview shrink-0` |
| Drawer | The same column on glass; the layer and scrim as O15's | `Drawer`: `glass w-drawer-preview rounded-s-lg pt-drawer-pad px-drawer-pad pb-4 gap-card-loose border-s border-glass-line`; `Scrim` |
| Head | A row, space between, top-aligned, gap 8. Title block, gap 2: `h2` "NR_0412_2" (`text-card-heading`); "PSCell change success · 17 Nov" (`text-meta text-text-muted`). The close `IconButton` sm "Close the preview" | `IconButton` sm `-mt-1 -me-2` |
| Figure row | A row, space between, end-aligned: a column of "51.5%" (`text-figure-lg`) over "vs 74.5% normal" (`text-meta text-text-muted`, tabular); the severity `Pill` | `text-figure-lg tabular-nums`; `Pill` |
| Facts | A `dl`, rows 8 apart, 13/20, each row space between: "Likely cause" (Mist) · "Transport" (500) then "High · 82%" (Mist, tabular), gap 8; "Impact" (Mist) · "4,812 failed" (tabular; the board's "2,140 attempts" is sample text) | `text-secondary`; `text-text-muted`; `font-medium` |
| Divider | A hairline | `h-hairline bg-glass-line` (drawer, sheet) or `bg-border` (beside) |
| Evidence | A stack, gap 8, 13/20: each line a row, gap 6: a 16 icon, then "**For:** {text}" or "**Against:** {text}"; `plus` in `success`, `minus` in Mist | `gap-inline-mark`; `text-success`; `text-text-muted` |
| Actions | At the foot (`mt-auto`), a row, gap 8: primary sm "Open issue analysis", a link; secondary sm "Assign", which opens D2's assignee menu | `Button` primary sm as `Link`; `Button` secondary sm; `Menu` |

The confidence is words, not the meter, as drawn; the cause is the family, as D2's column shows it [D2 §4].

## 5. Components

- Kit: `Card` (beside), `Drawer`, `Sheet`, `Scrim`, `IconButton` sm, `Button` (primary sm as a link; secondary sm; primary block and secondary block on phones), `Pill` (critical, warning, neutral, outline), `Menu` (D2's assignee menu), `Banner` (info, warning; compact), `Toast`, `Skeleton`, `ErrorState`, `Tooltip`, `ActionButton` [05 §10; 06 §8, §9]. No new component; one proposed token name, `--container-drawer-preview`, for an existing value (O16-Q1).
- Icons [05 §9]: `x`, `plus`, `minus`, `octagon-alert`, `triangle-alert`, the filled dot, the dashed circle, `info`.
- **Code home**, feature `worklist` [06 §2.2], **proposed** for 06 Q20 (O16-Q5): `components/issue-preview.tsx` (the content), `issue-preview-panel.tsx` (beside), `issue-preview-drawer.tsx` (drawer and sheet), `issue-preview-evidence.tsx`; D2's `assignee-menu.tsx` and `store/triage-store.ts`; D4's `services/issues-service.ts` and `store/issue-store.ts`, keyed by issue; `hooks/use-issue-preview.ts`. D6's route mounts O16 from `worklist`'s public entry, driven by `?issue=`, so `network` imports nothing from `worklist` (P39). Copy in `worklist` [06 §12].

## 6. Data

One read, D4's: `GET /v1/workspaces/{workspaceId}/issues/{issueId}` [DID · Endpoints; D4 §6]; the issue store keeps it, so D4 opens with it held. Fixtures in `features/worklist/mocks/issues.fixtures.ts`. Days in the workspace zone; a missing figure is "—" with its reason, never 0.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Cell, KPI, day | `cell { id, name }`, `kpi { name }`, `day` | — | "NR_0412_2"; "PSCell change success · 17 Nov" | → `cell`, `kpi`, `day` | `issuesFixtures.nr04122` (D4's; D2's row 2 of the Tables board) |
| Value, normal | numbers or null; `missing_reason` | the KPI's | "51.5%", "vs 74.5% normal"; null: "—" and "No value: /0 in the source" | → `value`, `normal` [D4 §6] | `nr04122`; `.missingValue` (NR_0533_1, **proposed**) |
| Severity | `critical`, `major`, `minor` | — | `Pill` with icon and word [02 · S11] | → `severity` | `nr04122`; `.minor` (NR_0614_3) |
| Leading cause | `causes[0] { family, confidence_pct, confidence_word }`, or `not_enough_data { reason }` | % | "Transport" · "High · 82%"; the word from the API [02 · I9] | → `causes`, `not_enough_data` [D4 §6] | `nr04122`; `.notEnoughData` (NR_0107_2) |
| Impact | `impact_count { count, unit }` | attempts, users or failed | "4,812 failed", the count tabular, the unit as a word; never the score [02 · N14] | → `impact_count` (**inferred**: the same field as D2's row [D2 §6], so the row and the preview agree) | `nr04122`: 4,812 failed of 9,930 attempts, as D4 |
| Evidence | `evidence[] { side, text }`; the first line of each side | — | "For: {text}"; "Against: {text}"; with no Against line, "Against: none found" | → `evidence` [D4 §6] | `nr04122`: "X2 setup success on the cell fell to 90.2% from a normal 99.7%, in the same hours"; "Signal quality stayed normal: SINR 14.2 dB against 14.5 dB usually" [board d4] |
| Run | `{ status, superseded_by }` | — | the superseded banner | → `run` [D4 §6] | `.superseded` |
| Marks | `partial`, `stale` | files | compact banners | → marks [06 §6.4] | `.partial`, `.stale` |
| Triage | `state`, `assignee { user_id, display_name }`, `allowed_actions` | — | the menu's check on the current assignee | → as D2's row [D2 §6] (**inferred** on the single read) | `nr04122` (assigned to you, as D2's row) |
| Assignees | `{ user_id, display_name }[]` | — | the Assign menu | `GET …/assignees` (**inferred**, D2 §6) | `assignees.fixtures.ts` · `assigneesNorth` |
| Me | user, zone, capabilities | — | "you"; Assign enabled or not | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` (acts), `.twoWorkspaces` (Manager: no `issues.triage`), `.viewer` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.notFound`, `.forbidden`, `.timeout`, `.rateLimited` |

- **The write** is D2's: `PATCH …/issues/{issueId}` with `{ state, assignee_id }` [DID · Endpoints; D2 §6], the version as `If-Match` if D2-Q10 adds it; Undo writes back the earlier state and assignee [D2 §7].
- **Live updates** [06 §6.5]: the issue store follows D2's triage event; another person's change refreshes O16 in place.
- **Scenarios** [06 §7]: default `nr04122` over D2's `worklist17Nov` or D6's `sitesNorth`; partial `.partial`; stale `.stale`; slow; error (503 on the issue); no permission (403). Empty returns the default: a preview always has its issue. Set in tests: the other fixtures and 404.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open | Section 1's triggers; an address with `?issue=` | Sets the parameter; O16 reads the issue, or uses the store's copy | `issues.read` | none | Beside: focus stays on the row and the polite region says "Preview: {cell}, {KPI}". Drawer and sheet: focus moves to the title | Section 8's error forms, inside O16 |
| Follow the rows | j or k on D2, with O16 beside the table | `?issue=` replaced in place; an episode row closes O16 [D2 §7] | `issues.read` | none | O16 shows the next issue | As Open |
| Open issue analysis | Primary sm "Open issue analysis" | D4 `/w/[workspaceId]/issues/[issueId]` [06b · D4] | `issues.read` | none | D4 opens with the issue held | A9 or A8 in place |
| Assign | Secondary sm "Assign", then D2's menu "Assign to": "Assign to me", the people, "Unassign" [D2 §7] | Writes the issue as assigned to that person, or back to the state the API gives | `issues.triage` and `assign` | none: Undo | Toast "Issue assigned to {name}", or "Issue assigned to you", with "Undo"; D2's Status updates [D2 §7] | Alert toast "Couldn't assign the issue" with the cause line and "Retry"; the menu's check reverts |
| Close | The close button, Escape, a press on the scrim (drawer, sheet) | Removes `?issue=` | — | none | Focus returns to the row (D2) or to "Preview issue" (D6) | — |
| Retry | "Retry" in the error form | Reads the issue again | `issues.read` | none | The preview fills | The error stays, with its reference |

A disabled "Assign" stays focusable (`aria-disabled`) and shows its reason [06 §8]: "Needs the Engineer role." from `required_roles`, or "A newer analysis replaced this issue." [D4 §7].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | The issue loads | Section 4's copy; "Close the preview", "Open issue analysis", "Assign" |
| Loading | First read | Bars of 14 and 12 for the head; a 32-high figure block and a pill block; two 20-high `dl` rows; two 40-high evidence lines; `aria-busy="true"` |
| Error | Time-out, network, 5xx | `ErrorState`: "Couldn't load this issue" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; for Assign, the alert toast with the same line |
| Not found | 404 | "This issue no longer exists" · "A newer analysis may have replaced it." · secondary sm "Close the preview" |
| No permission | 403 | "You can't see this issue" · the API's reason, such as "Needs the Viewer role." · "Close the preview" |
| Not enough data | `not_enough_data` | "Likely cause" shows the outline `Pill` "Not enough data", then the Mist line "The data for {cell} can't support a cause, so CellScribe does not guess." [board tables; D2 §8]. The divider and the evidence do not show |
| Missing value | `value` null | The figure "—" with the Mist line "No value: {reason}", such as "/0 in the source"; "Impact" "—" with its reason in the tooltip [board tables] |
| Superseded | The run is superseded | Info compact banner under the head: "**A newer analysis replaced this issue.**"; "Assign" disabled with the reason; "Open issue analysis" stays [D4 §8] |
| Partial data | `partial` | Warning compact banner: "**Partial data.** {loaded} of {expected} files loaded for {day}; this issue may change." [D4 §8] |
| Stale | `stale` | Warning compact banner: "**Stale data.** The last file arrived {date} · {time}." [D4 §8] |
| Success | Assigned | Section 7's toast; the menu checks the new assignee |
| Not applicable | Empty, Waiting for approval, Validation, Offline | A preview always has its issue; the note's approval lives on D4; no form; a lost connection is an error [06 §9] |

## 9. Overlays and emails

- O16 opens D2's assignee menu, a kit Menu anchored to "Assign", not counted as an overlay [D2 §9]. It does not open O5 or O8: a dialog over the drawer would stack a third blurred layer [MP 6.12]; cause feedback opens from D4 and E6 [INV · O8].
- No email.

## 10. Responsive behaviour

| Width | D2 | D6 |
| --- | --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) | The same |
| Desktop, 1280 and up | Beside the table frame, gap 16, non-modal; the frame narrows and scrolls sideways with its pinned columns [D2 §4]. At 1280 with the full rail, main is 984 wide: the panel 360, the frame 608 (488 with 480) | The drawer over the page's end, modal: the map and the list already fill the row [D6 §10] |
| Laptop, 1024 to 1279 | The drawer, modal [05 §6.2] | The drawer |
| Tablet, 768 to 1023 | The drawer; targets 44 on coarse pointers [02 · DS5] | The drawer |
| Phone, under 768 | The Glass board's sheet: `glass rounded-t-sheet border-t border-glass-line`, full width, padding 8 × 12 × 16, the handle (`w-sheet-handle h-sheet-handle-h`), at most the viewport less the phone top bar (`max-h-[calc(100dvh-var(--spacing-topbar-phone))]`); the actions stack: "Open issue analysis" (primary block) over "Assign" (secondary block) | The same sheet |

## 11. Motion

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Beside | Open, close | None; the frame's width changes at once (inferred: moving rows would break j and k) | The same |
| Drawer | Open, close | Slides from the inline end at `--dur-panel`, `ease-enter` and `ease-exit`; the scrim fades (inferred, as O15) | Fade |
| Sheet | Open, close | Slides up and down, as the drawer | Fade |
| Content | j or k | Swaps without motion | The same |
| Toast; menu | Show, hide | Slide at `--dur-panel`; fade at `--dur-menu` | Fade; instant |
| Skeleton | Loading | The pulse, 1.6 s | Still |

## 12. Accessibility

- **Beside.** An `aside` named "Issue preview", after the table in the order; not modal. Focus stays on the row, so j and k keep working; Tab after the table's controls reaches it. Escape closes it while focus is in the table body or the panel (inferred: Escape has no other use there).
- **Drawer and sheet.** Radix Dialog: `role="dialog"`, `aria-modal="true"`, named by the `h2`. Focus moves to the `h2` (`tabindex="-1"`); Tab stays inside; Escape closes. The drawer mirrors right to left [DID · Localisation].
- **Names.** "Close the preview" [board dialogs-and-feedback]; "Open issue analysis for {cell}"; "Assign {cell}"; the figure "51.5%, against a normal of 74.5%"; the cause "Transport, confidence high, 82%"; the severity reads its word; the For and Against icons are hidden and their words read. A disabled Assign exposes its reason through `aria-describedby`.
- **Live region.** D2's polite region announces "Preview: {cell}, {KPI}" and the assignment; toasts `role="status"`, failures `role="alert"`.
- **Focus, contrast, surfaces.** The focused row never hides under the panel [WCAG 2.4.11]; AA in both themes; Mist on glass at 5.2:1 [05 §7]; solid with reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `web_workspace` off there is no O16, since D2 and D6 are A9 | "O16 does not exist with the flag off" |
| 2 | A click or Enter on a D2 issue row sets `?issue=` and shows the preview beside the table at 1440, focus staying on the row | Playwright: "O16 previews an issue beside the worklist" |
| 3 | j and k move the preview with the row, replacing `?issue=`; an episode row closes it | Playwright: "O16 follows the rows with j and k" |
| 4 | "Preview issue" on D6 opens the drawer with the cell's issue; closing returns focus to the button | Playwright: "O16 previews an issue over the map" |
| 5 | The preview shows the figure, normal, severity, cause with confidence, impact and the first For and Against lines | "O16 shows cause, impact and evidence" |
| 6 | "Open issue analysis" opens D4 with the issue held | "O16 opens issue analysis" |
| 7 | "Assign" writes the issue, shows the toast with Undo and updates D2's Status; without `issues.triage` it is disabled with its reason | "O16 assigns an issue" |
| 8 | Not enough data, a missing value, superseded, partial and stale show their copy | "O16 shows its states" |
| 9 | 404, 403 and an error show their forms; Retry reads again | "O16 shows its error forms" |
| 10 | An address with `?issue=` opens O16 on load | Playwright: "O16 opens from a shared address" |
| 11 | 1920, 1440, 1280, 1024, 768 and 390 take the forms of section 10 | Playwright: "O16 at the test widths" |
| 12 | No serious or critical axe violation in both themes, in each form | Playwright: "O16 passes accessibility checks in both themes" |

**Before the V1 build:**

- **O16-Q1 (user) · Width.** Options: (a) the kit's drawer, 480 (`w-drawer`) [board spacing-shape-and-layout]; (b) 360, as the board draws the issue preview, under a new name `--container-drawer-preview` for an existing value. Recommendation: (b): it is the drawn preview, and beside the table at 1280 it leaves the table 608 instead of 488. Also: the plain scrim under the modal forms, which the board does not draw.
- **O16-Q2 (user) · Actions.** As drawn, "Open issue analysis" and "Assign" only. The Cards board's issue card adds "Accept cause" and "Choose another" [board cards · Issue], but the inventory opens O8 from D4 and E6 only [INV · O8]. Recommendation: as drawn.
- **O16-Q3 (user) · One impact figure for NR_0412_2** (settled below; the unit list stays for the contract). The Drawer, Tables and Cards boards say "2,140 attempts"; D4 and E6 say 4,812 failed, of 9,930 attempts. Options: (a) one figure in every fixture, D4's 4,812 failed changes, since D4 and E6 are pixel-tested and D2 and O16 are not; (b) keep both as two measures, each named. Recommendation: (a), with one unit list for the impact count, settled with N14 at the contract (E6 has `failed`, `users`, `drops`; D2 has `attempts`, `users`, `calls`).
- **O16-Q4 (user) · The "Against" mark.** The board's red minus against D4's Mist one. Recommendation: Mist, as D4: red is for critical only [DID · Principles 6].
**Settled by ADR 0010 (20 Nov 2026):**

- **O16-Q5 · ADR 0010 (06 Q20):** (a); `worklist` owns O16; D6's route mounts it from one public entry, driven by `?issue=`; the assign write stays in `worklist`.

**Settled in the group review (main thread, 20 Nov 2026):**

- NR_0412_2's impact is D4's: 4,812 failed of 9,930 attempts in every fixture, with E6's units (failed, users, drops). The cause shares are D4's: 82, 14 and 4 %. The boards' "2,140 attempts" is sample text.
- The 412 fixture is `problemFixtures.contentChanged` everywhere.

**For a later step:**

- **O16-Q6 · Contract (step 2.5):** whether the preview reads the full issue or a lighter view; `impact_count` and the triage fields on `GET /issues/{id}`; the triage event (D2-Q10).
- **O16-Q7 · Hourly evidence** wording in V1 under `hourly_data` comes from the API (D4-Q7).

**Answers to other specs:** D2-Q12: O16 previews issues only; an episode row opens D3.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).

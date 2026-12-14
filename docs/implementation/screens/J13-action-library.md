# J13 · Action library

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J13 · Action library [INV · J13] |
| Route | `/w/[workspaceId]/settings/action-library`, route group `(app)`, inside the app frame (C1) with Settings as the current rail area and the settings menu of C1 §4.4, its "Workspace" group, this entry current [06b · J13; C1 §4.4]. Query (proposed): `?family=` one cause family (absent: all); `?retired=1` shows retired actions; `?from=setup` adds "Back to setup" [B5 · Q6] |
| Release | MVP (no flag) [06b · J13] |
| Label | confirmed [INV · J13]. The endpoints, the cause list's read, the field rules and the retire flow are **inferred** or **proposed**; section 6 marks each |
| Can see it | `library_actions.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. A field engineer or a care agent gets A8 |
| Can act on it | Add, edit and retire: `library_actions.manage` (WA) [07b · 4; INV · Roles: the workspace admin sets up the action library]. Back to setup: B5's `settings.manage` [06b · B5]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" for the plain header, the banner slot and a stack of cards [patterns · E7], and draws each action as D4's Suggested actions card draws it, the title over a 12/16 Mist line "owner · reference" [patterns · D4; D4 §4], so an action reads the same here as on the note. The form follows "Forms and settings", the Inputs and Cards boards [reference-design]. The settings menu is C1's `SettingsMenu` (C1 §4.4, §5), not redrawn here.

Boards: `reference/extracted/boards/e7-approvals.html`, `d4-issue-analysis.html` (Suggested actions), `inputs.html`, `cards.html`. Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `d4-issue-analysis--midnight.png`, `d4-issue-analysis--daylight.png`, `inputs--midnight.png`, `inputs--daylight.png`, `cards--midnight.png`.

## 3. Purpose, entry points and exits

Hold the actions CellScribe suggests for each likely cause, with their owner, reference and parameter hints, as written with the client's senior engineer, so notes and replies suggest the same fixes every time [INV · J13; PLAN · Functionality map, Approved action library; PLAN · Week 1, setup].

- **Entry points.** The settings menu; B5's optional step "Review the action library", with `?from=setup` (approved, P49) [B5 §7]; D4's empty Suggested actions card, "Open the action library" [D4 §7]; the address typed.
- **Exits.** "Back to setup" to B5; the other settings pages through the menu.
- **Where the actions go.** D4's Suggested actions lists the actions for the issue's likely cause, and ticked ones join the note [D4 §6]; the reply's issue line ends "Action: <approved action>" [PLAN · Reply format]. Only actions that are not retired are offered (inferred).

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, or 20 at the top when "Back to setup" shows; regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Action library" first. The regions below after the menu all sit in the content column.

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Settings menu | First in the order. C1 §4.4: from 1024 a 240-wide column at the start of the page body; below 1024 the full-width disclosure naming "Action library" | `SettingsMenu` `column` (`w-rail`) or `disclosure` |
| Content column | The rest of main, a stack, gap 20, with no narrower cap. Worked out: 864 wide at 1440, 724 at 1280, 652 at 1024 (main's inner width, less 240 and a 20 gap) | `grow min-w-0 flex flex-col gap-page-region` |
| Back to setup | Only with `from=setup`: first in the content column, a small tertiary with `chevron-left` above the header, in the place of a crumb row, as E3 draws it [E3 §4] | `Button` tertiary sm, `-ms-3` |
| Page header, plain | Title and Mist line at the start; primary "Add an action" (`plus`) at the end; the row 50 high [patterns · Page header] | `PageHeader` |
| Banner slot | The view-only banner; the conflict banner | `ViewOnlyBanner`, `Banner` warning |
| Toolbar | A row that wraps, gap 8 × 16: the family chips (wrap, gap 8), then the Switch "Show retired actions" at the end (`ms-auto`) | `Chip`, `Switch` |
| New action | The form card (4.2), first in the stack, after "Add an action" | `Card` |
| Cause cards | One Card per cause, in the order the cause list gives (family, then cause), padding 18 × 20, gap 12 (4.1) | `Card` `py-card-block px-card-inline gap-3` |

### 4.1 The cause card

- **Head**, a row: the `h2` card title "{family} · {cause}", such as "Transport · X2 link degraded" [board d4-issue-analysis · Likely causes], then the Mist 12/16 count; at the end a tertiary sm "Add an action" (`plus`), pulled 8 to the end (`-me-2`), shown with `library_actions.manage`.
- **Action rows**, a list. Each row has a top hairline (`border-t border-border`, the first without), padding 12 0, and wraps at 8 × 16:
  - text block (`grow basis-approval-text min-w-0 gap-1`): the title at 500 14/20; the 12/16 Mist line "{owner} · {reference}", or the owner alone; one `text-secondary` line per hint, "{parameter}: {hint}"; the 12/16 Mist meta line "Added by {name} on {date}", or "Changed by {name} on {date}";
  - at the end (`ms-auto flex gap-2`): secondary sm "Edit" (`pencil`), then danger-quiet sm "Retire";
  - a retired row, shown only with the switch on: the outline Pill "Retired" after the title, the meta line "Retired by {name} on {date}", no buttons.
- **No action yet:** the Mist 13/20 line "No actions for this cause yet." and, with manage, a tertiary sm "Add an action" pulled to the text edge (`-ms-3`), the Cards board's "Not enough data" form [05 §11].
- **Causes no longer listed** (inferred): actions whose cause code the list no longer holds gather in a last card, titled "Causes no longer listed", each row naming its code in Mist.

### 4.2 The form

A Card titled "New action", or the row itself turned into the form with the title "Edit action". One form is open at a time (proposed): opening another asks the unsaved-changes guard first [06 §10]. Fields 16 apart [board inputs]:

1. **Cause**: a Select grouped by family, required; set to the card's cause when opened from a card.
2. **Action**: an Input, required.
3. **Owner**: an Input, required.
4. **Reference**: an Input, optional.
5. **Parameter hints**: a `fieldset`, up to five rows. Each row is a Select "Parameter" (Tilt, Power, Handover offset, Load balancing, Carrier aggregation [PLAN · Functionality map]) beside an Input "Hint", with a small IconButton (`x`) to remove the row; then a tertiary sm "Add a parameter hint" (`plus`), hidden at five.
6. **Preview**, a 12/16 Mist line: "On a note: {action} · {owner} · {reference}", D4's line as it will read.
7. **Buttons**, 14 below a hairline, gap 8: primary "Add the action" or "Save the action"; tertiary "Cancel".

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `Card`, `Chip`, `Switch`, `Field`, `Input`, `Select` (with groups), `Button` (primary; secondary, tertiary and danger-quiet, small), `IconButton` (small), `Pill` (outline), `Banner` (warning), `ViewOnlyBanner`, `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. `SettingsMenu` is C1's (C1 §5, for approval with this group). O13 has its own spec. No new component.
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `plus`, `pencil`, `chevron-left`, `x`, and B5's `book-open-check` for the empty state.
- Code home, feature `admin` [06 §2.2]: `components/action-library-toolbar.tsx`, `cause-card.tsx`, `library-action-row.tsx`, `library-action-form.tsx`, `parameter-hints-fieldset.tsx`; `schemas/library-action-schema.ts`; `services/library-actions-service.ts` (`list`, `create`, `update`, `retire`) and `causes-service.ts` (`list`), each with `.mock.ts` and `.http.ts`; `store/action-library-store.ts` in the workspace's registry [06 §6.3]; `hooks/use-action-library.ts`; `lib/action-library-query.ts` (nuqs); `lib/parameter-names.ts` (the five parameters' words). Copy namespace `admin`.
- The cause list is also read by D4 and O8 (feature `worklist`). Where its service lives joins "Shared lists" (02b §1, with 06 Q20).

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Cause list | `{ families: [{ code, label, causes: [{ code, label }] }] }` | — | the chips, the cards' order and titles, the Select's groups | `GET /v1/workspaces/{ws}/causes` (**inferred**: a two-level list, the families then the workspace's causes, as N15 accepts its shape) | `features/admin/mocks/causes.fixtures.ts` · `causesFixtures.exportCauses`: "Transport · X2 link degraded" (`x2_link_fault` [D4 §6]), "Mobility · missing neighbour relation", "Radio · uplink interference" [board d4-issue-analysis · Likely causes]; `.empty` |
| Library | `{ data: LibraryAction[] }`, the whole library in one answer (proposed: a library holds tens of actions; J13-Q5 sets a cap) | — | rows grouped by cause | `GET /v1/workspaces/{ws}/library-actions?retired=` (**inferred**: no source has an endpoint for the library [04 §9.3]); the table is `ai.action` [07b · 1] | `features/admin/mocks/action-library.fixtures.ts` · `actionLibraryFixtures.exportActions`; `.withHints`, `.withRetired`, `.empty`, `.orphaned`, `.long` (60 actions, faker on the shared fixed seed) |
| `id` | UUIDv7 | — | the write's address | `data[].id` [07b · 1] | each fixture |
| `cause_code` | string | — | the row's card | `data[].cause_code` [07b · 1] | `x2_link_fault` for the export's two |
| `title` | string, 3 to 120 characters (proposed) | — | 500 14/20; as written, on D4 too | `data[].title` [07b · 1] | "Check the X2 transport link on ring R-12"; "Hold parameter changes on the ring until the link is cleared" [board d4-issue-analysis · Suggested actions] |
| `owner` | string, 2 to 80 characters (proposed), required | — | first in the Mist line | `data[].owner` (added in 1C [02b §1]) | "Transport team"; "RAN optimisation" [board d4] |
| `reference` | string, up to 80 characters (proposed), or null | — | after the owner, joined with " · "; left out when null [D4 §6] | `data[].reference` (added in 1C) | "procedure TR-07"; null [board d4] |
| `hints` | array of `{ parameter, text }`, 0 to 5, one per parameter (proposed); `parameter` is `tilt`, `power`, `handover_offset`, `load_balancing` or `carrier_aggregation`; `text` up to 200 characters | — | "{Parameter}: {text}", the word from `lib/parameter-names.ts` | `data[].hints` (`hints jsonb` [07b · 1]; the shape is **inferred**; the five parameters are approved, P82) | none on the export's two; `.withHints` (**proposed**): "Add the missing neighbour relation" · "RAN optimisation", hint Handover offset "Check the offset after the relation is added; change it only if handovers still fail" |
| `written_by`, `created_at` | `{ id, display_name }`; RFC 3339, UTC | — | "Added by {name} on 12 Nov 2026"; "you" for the signed-in person (as E7) | `data[].written_by` [07b · 1]; `created_at` (**inferred**) | "Added by you on 12 Nov 2026" |
| `updated_by`, `updated_at` | the same, or null | — | "Changed by {name} on {date}" once edited | `data[].updated_by`, `.updated_at` (**inferred**) | `.withHints` changed 17 Nov 2026 |
| `retired_at`, `retired_by` | RFC 3339 and `{ id, display_name }`, or null | — | the Retired pill and line | `data[].retired_at` [07b · 1]; `retired_by` (**inferred**) | `.withRetired`: "Reset the X2 link" (**proposed**), retired 15 Nov 2026 |
| `version` | integer | — | sent as `If-Match` on edit and retire | `data[].version` [07b · 1; 0007 · B8] | every fixture |
| Family counts | integers | actions | "Transport · 2" on the chips; retired actions counted only with the switch on | counted by the store from the list (presentation only) | 2, 0 and 0 with `.exportActions` |
| Dates | `YYYY-MM-DD` in the workspace zone | — | "12 Nov 2026" | `GET /v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` (acts; Asia/Riyadh), `.twoWorkspaces` (Manager: view only), `.viewer`, `.careAgent` (A8) |
| Clock | instant | — | "you" and the dates | — | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.contentChanged` (412); new `.validation` (422 with `errors[]`, **proposed**) |

- **Writes** go through the store's `write`, with an `Idempotency-Key` made once per click and `If-Match` with the version held [06 §6.4]. All three routes are **inferred**:
  - add: `POST /v1/workspaces/{ws}/library-actions` with `{ cause_code, title, owner, reference, hints }`, answered 201 with the action;
  - edit: `PATCH /v1/workspaces/{ws}/library-actions/{id}` with the changed fields, answered with the new version; 412 when it changed meanwhile;
  - retire: `POST /v1/workspaces/{ws}/library-actions/{id}/retire`, answered with `retired_at` set. The row stays, so notes and the audit log keep naming it [07b · 1]. Retiring does not move the version: the answer carries the same `version` and ETag (batch 5.8).
- **Audit.** Each add, edit and retire is an admin action and writes an audit event [ARCH · Security, Audit trail]; J14 shows it under "Admin actions" (inferred).
- **The export's third row**, "Raise a P1 ticket" · "Needs a named approver", is the V1 ticket action (`p1_tickets`), not a library entry (inferred) [D4 §4]. The fixtures leave it out.
- **Mocks.** A mock write changes the in-memory copy, so D4's Suggested actions agree within the page's life [06 §7].
- **Live updates.** 07 §8 names no event for the library. The store refetches on `reset` and when the page regains focus (inferred, as F1's mailboxes); a change made elsewhere meanwhile meets 412 on save.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open the form | Primary "Add an action" in the header, or a card's tertiary "Add an action" | The New action card opens at the top, the Cause set when opened from a card; focus moves to the first empty field | `library_actions.manage` | none | The form shows | Disabled with its reason, such as "Workspace admins change the action library" from `required_roles` [06 §8] |
| Add the action | Primary "Add the action" | `POST …/library-actions`; the row joins its cause card | `library_actions.manage` | none | Toast "Action added · {title}"; focus moves to the new row's title | Messages under the fields (422), input kept. Alert toast "Couldn't add the action. The request timed out." with "Retry", the same key. 409: "This cause already has an action with this title." under Action (inferred). 403: "You don't have access to change the action library." and `/v1/me` refreshes. 429: "Too many requests. Try again in {seconds} seconds." |
| Edit | Secondary sm "Edit" on a row | The row becomes the form, filled | `library_actions.manage` | none | The form shows; focus moves to Action | Disabled with its reason |
| Save the action | Primary "Save the action" | `PATCH …/library-actions/{id}` with `If-Match` | `library_actions.manage` | none | Toast "Action saved · {title}"; the row returns with "Changed by you on {date}" | 412: the conflict banner (section 8), input kept. 404: status toast "This action no longer exists. The list is up to date." Time-out, 403 and 429 as Add |
| Cancel | Tertiary "Cancel" | Closes the form and drops what was typed | anyone with the form | none: it is the person's choice | Focus returns to the button that opened the form | — |
| Add or remove a hint | Tertiary sm "Add a parameter hint"; the row's IconButton | A hint row joins or leaves the form | `library_actions.manage` | none | Focus moves to the new row's Parameter, or to "Add a parameter hint" | — |
| Retire | Danger-quiet sm "Retire" | Opens O13's short form (section 9); on confirm, `POST …/retire` with `If-Match`; the row leaves the list, or shows Retired with the switch on | `library_actions.manage` | O13, short form (approved, P82) | Toast "Action retired · {title}"; focus moves to the next row's "Edit", else the card's heading | Alert toast "Couldn't retire the action. The request timed out." with "Retry", the same key. 412 and 404 as Save |
| Filter by family | A chip | Sets `?family=`; only that family's cards show | `library_actions.read` | none | The cards narrow | — |
| Show retired actions | The Switch | Sets `?retired=1` and reads the list with retired actions | `library_actions.read` | none | Retired rows join, marked | The error state |
| Back to setup | Tertiary sm "Back to setup", with `from=setup` | Opens B5 | `settings.manage`; hidden without | none | B5 opens | — |
| Retry | "Retry" in the error state | Reads the causes and the library again | `library_actions.read` | none | The cards show | The error stays, with its reference |

- A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8].
- While a write is pending its button shows its loading form, so one click sends one request.
- The form keeps its input across a failed write and across navigation, through the unsaved-changes guard [06 §10; MP 7].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the cause list and the library load | Title "Action library". Line "Actions CellScribe suggests on notes for each likely cause, agreed with your senior engineer". Button "Add an action". Chips "All causes · {n}", then "{family} · {n}" each. Switch "Show retired actions". Card title "{family} · {cause}" with "{count, plural, =0 {No actions} one {# action} other {# actions}}". Rows as 4.1 | default |
| The form | the form is open | Card title "New action" or "Edit action". Labels "Cause", "Action", "Owner", "Reference (optional)", fieldset "Parameter hints (optional)", row labels "Parameter" and "Hint". Help: Action "What to do, starting with a verb. Notes show it as written."; Owner "The team or person who does it, such as Transport team."; Reference "A procedure or document, such as procedure TR-07."; hints "Say how far to change a setting, or what to check first." Preview "On a note: {action} · {owner} · {reference}". Buttons "Add the action" or "Save the action", "Cancel" | default, then Add an action |
| Validation | a field breaks its rule (Zod first, then `errors[]`) | Cause: "Choose the cause this action is for." Action: "Write the action." · "Write at least 3 characters." · "Keep the action under 120 characters." Owner: "Name the team or person who does it." · "Keep the owner under 80 characters." Reference: "Keep the reference under 80 characters." Hint: "Write the hint, or remove the row." · "Keep the hint under 200 characters." · "Each parameter can have one hint." Under the field, input kept; focus moves to the first message [INV · States] | `.validation` |
| Loading | first load | The header renders; the chip row, then three cause cards in skeleton (a 14 title line, two rows of a 14 and a 12 line each); `aria-busy="true"` | slow |
| Empty | causes exist, the library has no action | An in-card empty state above the cause cards, without an icon (P12): "No actions yet" · "Add the actions your senior engineer recommends for each cause. CellScribe suggests them on notes." · small secondary "Add an action" (disabled with its reason without manage). Each card shows "No actions for this cause yet." | empty |
| No causes | the cause list is empty | Full-page empty form (P12), icon `book-open-check` in a tinted circle: "No causes yet" · "Causes appear here once this workspace's cause list is set up. Then you can add actions for each one." No button (inferred: the list is not edited here, N15) | `causesFixtures.empty` |
| No retired actions | the switch is on and none is retired | Under the toolbar, Mist 13/20: "No retired actions." | `.exportActions` with `?retired=1` |
| Retired row | `retired_at` set, switch on | Outline Pill "Retired"; "Retired by {name} on {date}" | `.withRetired` |
| Error | either read fails | In place of the cards, the in-card ErrorState: critical icon, "Couldn't load the action library" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The header's button stays | error |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Conflict | 412 on save or retire | Warning Banner: "**This action changed since you opened it.** The latest version is shown; your input is kept. Save again to keep yours." | `problemFixtures.contentChanged` |
| View only | no `library_actions.manage` | ViewOnlyBanner above the toolbar: "**View only.** Ask your workspace admin to add or change actions." [05 §11]. The buttons show disabled with their reason | `.twoWorkspaces` (Manager) |
| No permission | no `library_actions.read`, or 403 on the list | A8 in place [06 §3.3] | no permission; `.careAgent` |
| Success | a write is accepted | The toasts of section 7 | default, then a write |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Offline | The library holds no KPI period or figure; no source asks for a library change to be approved; offline is the field app's [06 §9] | partial and stale behave as default |

## 9. Overlays and emails

- **O13, short form**, for Retire (the inventory names add, edit and retire, and no way back [INV · J13]; approved, P82). Title "Retire this action?" Text "{title} stops being suggested on new notes. Notes that already list it keep it. A retired action can't be brought back; add a new one instead." Buttons danger "Retire the action" and secondary "Cancel". Escape and Cancel close it and return focus to "Retire". 06b's O13 row gains J13 (for the main thread).
- The frame's O1 to O4 and O14 [C1]. O4's help for this page (proposed): "Each card is a likely cause, with the actions CellScribe suggests on notes for it. Your workspace admin adds and changes them with your senior engineer."
- No email from J13.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the settings menu first, with the content column beside it, 20 apart (864 at 1440, 724 at 1280). Rows keep their buttons at the end |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. Content 652 at 1024: a row's buttons wrap under its text, at the end |
| Tablet, 768 to 1023 | Menu sheet; the settings menu becomes its full-width disclosure Button, first in the order, with the content column under it at full width (C1 §4.4). Hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. "Add an action" sits under the line at full width. Chips wrap; the switch takes its own line. A row stacks: the text, then "Edit" and "Retire", each half the width. Form fields at full width; a hint row puts Parameter over Hint, the remove button at the end of the Parameter row; the form's buttons stack, the primary first |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The frame's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Chips, switch, buttons | Colour at `--dur-fast`; the switch thumb with `transition-transform` | The same; the thumb jumps |
| The form opening or closing, a row leaving | In place, without motion | The same |
| Busy button | The icon spins (`animate-spinner`) | Still icon |
| O13 | Its dialog preset: scale 0.98 to 1 with a fade at `--dur-panel` | Fade |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Skeleton | The export's pulse | Still |

## 12. Accessibility

- `h1` "Action library"; document title "Action library · CellScribe". The settings menu is `nav aria-label="Settings"` with this entry `aria-current="page"` [C1 §12].
- Each cause card is a `section` named by its `h2`; its actions are a `ul`. The chips are `role="group"` named "Cause family", each `aria-pressed`, read as "Transport, 2 actions". The switch is named "Show retired actions".
- Buttons keep their visible label first [WCAG 2.5.3]: "Edit Check the X2 transport link on ring R-12", "Retire …", "Add an action for Transport · X2 link degraded", "Remove the Tilt hint".
- The form is named "New action" or "Edit action {title}"; the hints are a `fieldset` with the legend "Parameter hints (optional)". Messages tie to their fields through `aria-describedby`, with `aria-invalid`; on a failed submit focus moves to the first message.
- Focus: after add, the new row's title (`tabindex="-1"`); after cancel, the button that opened the form; after retire, the next row's "Edit", else the card's heading.
- Live region: one polite `role="status"`, for the toasts and, after a filter change, "{count, plural, one {# action shown} other {# actions shown}}". Nothing on the first load.
- Retired is a word on an outline pill, never colour alone [MP 6.11]. `--focus-ring` on every control; AA in Midnight and Daylight; solid surfaces under reduced transparency or the solid surfaces setting (P43). At 320 wide the rows reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each cause in the list has a card titled "{family} · {cause}" in the API's order, with its actions, and "No actions for this cause yet." when it has none | "J13 groups actions by cause" |
| 2 | An action shows its title, then "owner · reference", or the owner alone, its hints and its meta line, as D4 shows them | "J13 shows an action as the note shows it" |
| 3 | Add sends one `POST` with an `Idempotency-Key`; the row joins its card and the toast reads "Action added · {title}" | "J13 adds an action" |
| 4 | Edit sends `PATCH` with `If-Match`; a 412 shows the conflict banner and keeps the input | "J13 saves an edit and keeps input after a conflict" |
| 5 | Retire opens O13's short form; confirming sends `POST …/retire`; the row leaves, and shows as Retired with the switch on | "J13 retires an action after confirming" |
| 6 | Each validation rule shows its message under its field, input kept, focus on the first message | "J13 validates the action form" |
| 7 | The chips filter by family and set `?family=`; the switch sets `?retired=1`; a reload restores both | Playwright: "J13 keeps its filters in the URL" |
| 8 | Without `library_actions.manage` the view-only banner shows and every write button is disabled with its reason; without `library_actions.read`, A8 | "J13 is view only without manage" and Playwright: "J13 shows Access denied without library_actions.read" |
| 9 | With `from=setup`, "Back to setup" opens B5; without `settings.manage` it is hidden | "J13 shows Back to setup when opened from the checklist" |
| 10 | Loading, empty, no causes, error and rate limited show their copy | "J13 shows its loading, empty and error states" |
| 11 | An action whose cause the list no longer holds shows in "Causes no longer listed" | "J13 keeps actions whose cause left the list" |
| 12 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "J13 at the test widths" |
| 13 | No serious or critical axe violation in both themes at 1440 and 390, with the form open and closed | Playwright: "J13 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J13-Q1 · P82:** retiring is final, after O13's short form. To use an action again, add it anew.
- **J13-Q2 · P82:** hints use a fixed list of the plan's five parameters: tilt, power, handover offsets, load balancing and carrier aggregation.
- **J13-Q3 · P82:** titles are plain text, the same on every issue.

**Settled by ADR 0010 (20 Nov 2026):**

- **J13-Q4 · ADR 0010:** (a); library actions are versioned and never edited in place; a note keeps its actions' versions, so a sent note never changes.
- **J13-Q5 · ADR 0010 (02b §1):** (b); one read-only reader in `lib/reference` for causes, groups, KPIs and bands; the action library is read whole up to 500, with a `truncated` mark. Writes stay with J13 and invalidate the reader.

**For a later step:**

- **J13-Q6 · Contract, step 2.5:** `/causes`, `/library-actions` and `/retire`; `?family=`, `?retired=`; the 409 for a repeated title.
- **J13-Q7 · The real cause list** waits for backlog B14 (N15); until then the fixtures use the export's three causes.
- **J13-Q8 · D4's link** could pass `?family=` for the issue's cause family (proposed; for the main thread with D4).

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`action-library-*`, `library-action-*`). Retire confirms through O13. Fixtures wait for N15.

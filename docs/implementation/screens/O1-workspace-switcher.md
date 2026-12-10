# O1 · Workspace switcher

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O1 · Workspace switcher [INV · O1] |
| Opened from | The top bar's workspace button, named "{workspace}, switch workspace"; on phones the workspace mark alone, with the same name [C1 §9]. On every page with the app frame: workspace, organisation and account pages [C1 §4.5]. Not in the `(auth)` and `(setup)` layouts, which have no top bar [B1 §9] |
| URL state | None [06b · O1]. Choosing another workspace leaves the page with a full document load; closing returns to the page as it was |
| Release | MVP, no flag [INV · O1; 06b · O1] |
| Label | confirmed [INV · O1: "the workspaces this person can open, the current one marked; choosing another reloads the page"]. The start route and the full load are the plan's [06b · O1; 0009 · C13]. The empty form is C1's (approved, P53). The search form is approved (P95). "All workspaces" is **inferred** from B4-1, which names O1 as an entry point of B4 |
| Can see it | Anyone with the frame. The list holds memberships only, `workspaces[]` of `/v1/me` [0009 · C4] |
| Can act on it | Open a workspace: any member, for each of their memberships; no capability [06b · O1]. "Manage workspaces" in the empty form: `workspaces.read` (org) [07b · 4; B4 §7]. The web never compares roles [0009 · C13] |

## 2. Reference

Drawn twice, never as a screen:
- **Navigation board, "Workspace switcher".** A glass menu under the button, `role="menu"` named "Workspaces"; one `menuitemradio` per workspace: "North region" with " · Manager" in Mist and a `check` in `primary-text` at the end, then "South region · Viewer"; under them the Mist line "Switching reloads the page; nothing carries over." [board navigation].
- **Glass board, "Phone sheet, dark".** A glass sheet from the foot over the scrim: the handle, the label "Switch workspace", 48-high rows of two lines (the name in 500, the role in Mist), a 20 `check` on the current row, then "Switching reloads the page." [board glass].
- Files: `reference/extracted/boards/navigation.html` (section "Workspace switcher"), `glass.html` (third stage). Screenshots: `reference/screenshots/navigation--midnight.png`, `navigation--daylight.png`, `glass--midnight.png`, `glass--daylight.png`. No measurement exists for the menu [measurements.json].
- The boards' two notes differ; O1 uses the Navigation board's at every width, since it says that nothing carries over (proposed). The roles drawn are the fixtures' [C1 §6].

## 3. Purpose, entry points and exits

Move to another workspace the person belongs to, from any page, in one choice [INV · O1]. An MSP moves between its operators' workspaces this way, since the portfolio view is left out [INV · Decisions 4; 02 · I4].

- **Entry.** The workspace button, or the mark on phones [C1 §9].
- **Exits.**
  - Another workspace: its `start_route`, with a full document load [06b · O1; 0009 · C13]. The new workspace layout writes the last-workspace cookie on mount (path `/`, SameSite=Lax, the ID only) [06 §3.3]; that is how O1 "sets the last-workspace cookie" [06b · O1].
  - "All workspaces": B4, `/workspaces`, the full list with the last one visited marked [B4 §3].
  - "Manage workspaces", in the empty form: I1 [B4 §7].
  - Closing: back to the page, with focus on the trigger.
- **Why a full load.** Stores sit in a registry keyed by the workspace, and drafts are cleared on a switch, so nothing carries over [06 §6.3; 0009 · C14; ADR 0004].

## 4. Layout

**Kind and size.** A glass `Menu` anchored to the workspace button from 768; a `Sheet` from the foot below 768 [C1 §9; board glass]. Overlays portal to the end of the body at `z-(--z-dialog)`, above the sticky bars [05b §7.4]. While O1 is open the glass top bar keeps its fill without its blur (approved, P56).

**4.1 Menu form** (1 to 7 workspaces; 768 and up)
- Panel: `glass rounded-md p-menu-pad gap-menu-stack`, below the trigger, start-aligned, 4 from it (`sideOffset` from the token object's `spacing-1`; the boards' stages differ, so proposed). Width: at least `min-w-menu-min` (220) and the trigger's width, at most `max-w-menu-wide` (360) (proposed, existing tokens).
- One item per workspace, in the order `/v1/me` returns (B4-4): `h-menu-item gap-menu-item-pad px-menu-item-pad rounded-sm text-body`, highlight `bg-primary-soft`. Content: the name, then " · {role}" in `text-text-muted`; the name truncates first, with a `Tooltip`. The current item adds `justify-between` and a trailing `check` (`size-icon`, `text-primary-text`) [board navigation].
- Separator (`h-hairline my-1 mx-menu-pad bg-glass-line`); the item "All workspaces" with a trailing `chevron-right` in `text-text-muted`.
- The note, `text-meta text-text-muted`, padding 4 · 10 · 6 as drawn (`pt-1 px-menu-item-pad pb-menu-pad`).

**4.2 Search form** (8 or more workspaces; approved, P95)
- The same panel, built on `SearchMenu` (section 5). On top, inside the panel's padding, the search `Input` (`h-control`, leading `search` icon, `ps-input-icon-start`), placeholder "Find a workspace" [board inputs].
- Under it the matching workspaces as options in the item form of 4.1. The options scroll inside the space the viewport leaves (`max-h-(--radix-popover-content-available-height)` on the panel, the list `overflow-y-auto`); the search, "All workspaces" and the note stay in place. No new height value.

**4.3 Phone sheet** (under 768) [board glass; C1 §10]
- Over the plain scrim: `glass rounded-t-sheet border-t border-glass-line pt-2 px-3 pb-4 gap-menu-stack`, full width, at most the viewport less the phone top bar (`max-h-[calc(100dvh-var(--spacing-topbar-phone))]`).
- The handle (`w-sheet-handle h-sheet-handle-h rounded-full bg-border-control mb-2`, centred, decorative), then the label "Switch workspace" (`text-label text-text-muted`, start padding 4 as drawn: `ps-1`).
- Rows `h-sheet-item` (48), two lines: the name (`text-body font-medium`, truncated) over the role (`text-meta text-text-muted`); the current row ends in the `check` at `size-icon-lg` in `text-primary-text`. In the search form the Input sits under the label.
- "All workspaces" as a 48-high row, then the note.

**4.4 Empty form** (no membership) [C1 §4.5]
- The Menu panel at `w-menu-wide` (360), so the line does not wrap narrow (proposed). A text block, `pt-2 px-menu-item-pad pb-1 gap-stack-text`: the title in `text-card-heading`, the line in `text-secondary text-text-muted`; then, for an organisation admin, the item "Manage workspaces" with its chevron. On phones the same content in the sheet.

Daylight keeps every geometry on solid surfaces; reduced transparency and "solid surfaces" turn the glass solid [05 §7; 02 · P43].

## 5. Components

- Kit [components; 05 §10]: `Menu` (radio items, link items, label, separator), `Popover`, `Input` (leading icon), `Sheet` (phone form), `Scrim`, `Tooltip`, `VisuallyHidden`. The trigger is C1's `WorkspaceButton` and phone mark.
- `ChoiceRow` (P57) "may be shared" with O1 [B4 §5]. O1 does not use it: the boards draw menu items, 36 high, with no chevron (inferred). B4 keeps it.
- **SearchMenu** (`components/overlays`; approved, P95).
  - Purpose: a menu whose items are filtered by a search field: a search Input above a listbox of options drawn as menu items, with arrow keys moving through the options from the field.
  - Variants: `popover`, anchored to a trigger; `sheet`, inside the phone `Sheet`.
  - States: idle; filtered; no match (one Mist line in place of the list).
  - Extends the Navigation board's `cs-menu` and `cs-menu-item` and the Inputs board's "Find a cell" search Input. Global search (V1, 02 · I7) may use it. It joins the kit gallery at step 2.3 before O1 uses it.
- Icons, proposed for the step 2.2 mapping [05 §9]: `check`, `chevron-right`, `search`; the trigger's `chevrons-up-down` is C1's.
- Code home: feature `workspaces` [06 §2.2]: `components/workspace-switcher.tsx` (picks the form), `workspace-menu.tsx`, `workspace-search-menu.tsx`, `workspace-sheet.tsx`, `no-workspace-menu.tsx`; `hooks/use-switch-workspace.ts` (the guard, then the full load). No store or service of its own: `/v1/me` belongs to the root session store, read through `useMe` [06 §5; B4 §6]. The layout fills C1's slot with it [06 §4]. Copy namespace `workspaces`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspaces | array of `{ id, organisation_id, name, time_zone, role, capabilities[], flags, start_route }` | — | one item each, in the order returned; only `id`, `name`, `role` and `start_route` are read | `GET /v1/me` → `workspaces[]`, through the session store [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (North region · Manager, South region · Viewer), `.oneWorkspace`, `.manyWorkspaces` (about 25, faker on the fixed seed [06 §7]) |
| Name | string | — | one line, truncated with a tooltip [MP 7] | as above | as above |
| Role | display text | — | " · Manager"; in the sheet, the second line. Never compared [0009 · C13]. Missing: the name alone | as above | as above |
| Start route | path | — | the item's target | as above, computed by the API [0009 · C13] | as above |
| Current workspace | ID | — | the checked item | the path's `[workspaceId]`; on organisation and account pages, the last workspace: the cookie, else the first membership [C1 §4.5] | `meFixtures.twoWorkspaces`, with the cookie set in the test |
| Search text | string | — | not kept, not in the URL; matched against names, ignoring case and accents (proposed) | none | — |
| Organisation admin, organisation ID | boolean; uuid | — | the empty form's link and its path | `organisations[].is_admin`, `organisations[].id`; `workspaces.read` in `organisations[].capabilities` | `meFixtures.orgAdminNoMembership` ("Sample Telecom"), `.noMembership` |

- No time is shown, so no zone is named. The web does not sort the list (B4-4).
- **Live.** A `membership.changed` event refreshes `/v1/me` [06 §6.5]; an open O1 updates in place, and focus stays on its item when that item remains. A current workspace that is no longer a membership answers 404 on the page's next request and shows A9 [06 §3.3].
- **Mocks.** The session mock follows the toolbar's workspace and release [06 §5, §13]; a choice in O1 loads the mock workspace's start route. Scenarios do not change O1: it reads no service of its own.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open another workspace | Click, Enter or Space on its item or option | The shared unsaved-changes guard runs when a form holds input, since a switch clears drafts [06 §10; 0009 · C14] (inferred); then a full document load of its `start_route` | a member | the guard only | The new workspace's start page | Not a member any more: A9 inside that workspace's frame (the API answers 404) [06 §3.3]. A 401: A6. While an upload is in transit, the browser's own leave warning comes first [E3 §7] |
| Choose the current workspace | The checked item | On a workspace page: closes, with no load. On an organisation or account page: opens its `start_route` the same way (inferred: the person is outside it) | a member | as above | as above | as above |
| Find a workspace | Typing in the search | Filters the options as typed; the first match is highlighted | anyone | none | The status "{count, plural, one {# workspace} other {# workspaces}} shown" | — |
| Open all workspaces | "All workspaces" | Opens B4 | anyone signed in | the guard when a form holds input | B4 shows | B4's own states |
| Manage workspaces | The empty form's item | Opens I1, `/org/{organisationId}/workspaces` [B4 §7] | `workspaces.read` (org) | none | I1 shows | A8 when the capability is gone |
| Close | Escape; a click outside; Tab (menu); the scrim (sheet) | Closes; focus returns to the trigger | — | none | — | — |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | 2 to 7 memberships | Items "North region · Manager" (checked) and "South region · Viewer"; "All workspaces"; the note "Switching reloads the page; nothing carries over." | `meFixtures.twoWorkspaces` |
| One workspace | one membership | The one item, checked; "All workspaces"; the note. O1 still opens: the button always names the workspace [INV · C1] | `meFixtures.oneWorkspace` |
| Many | 8 or more | Placeholder "Find a workspace", then the options, "All workspaces" and the note | `meFixtures.manyWorkspaces` |
| No match | the search matches none | In place of the options: "No workspace matches "{text}"." (`text-secondary text-text-muted`, padded as an item). The search keeps its text | `meFixtures.manyWorkspaces`, typing "zz" |
| Phone | under 768 | Label "Switch workspace"; rows "North region" over "Manager", "South region" over "Viewer"; the note | `meFixtures.twoWorkspaces` |
| Empty, organisation admin | no membership, with `workspaces.read` (org) | Title "You're not in a workspace yet". Line "You can see your organisation's workspaces and add yourself to one." Item "Manage workspaces" (B4's words) | `meFixtures.orgAdminNoMembership` |
| Empty | no membership, without it (an account page) | Title "You're not in a workspace yet". Line "Ask your admin to add you to one." No item | `meFixtures.noMembership` |
| Leaving | after a choice | Nothing in O1: the page loads anew [B4 §11] | — |
| Not applicable | Loading, Error, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation, Success | The frame shows only once `/v1/me` has loaded, and its own states cover a failure [C1 §8]; O1 has no form, figures or approvals | — |

## 9. Overlays and emails

- O1 opens no overlay; it leads to B4 and I1. The unsaved-changes guard is a form rule, not an overlay [06 §10].
- O14 can open over it from the root: the menu closes as the dialog takes focus (inferred).
- No email is sent. Email links open their workspace from the path, with no switcher [06 §3.4].

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 4.1 or 4.2 under the workspace button at the start of the top bar |
| Laptop, 1024 to 1279 | The same, beside the icon rail |
| Tablet, 768 to 1023 | The same; the menu button stands before the workspace button [C1 §10]. Items and options grow their hit area to 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | 4.3, the sheet from the foot, opened by the mark; rows 48 high |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Menu | Open, close | Fade at `--dur-menu` | Instant |
| Sheet and scrim | Open, close | The sheet slides up from the foot at `--dur-panel`, `ease-enter`, and down with `ease-exit`; the scrim fades with it (approved, P55) | Fade |
| Items | Hover, highlight | Colour at `--dur-fast` | The same |
| Filtering | Typing | The list changes without motion | The same |
| Switch | A choice | A full document load: no page motion [B4 §11] | The same |

## 12. Accessibility

- **Trigger.** `aria-haspopup="menu"` and `aria-expanded` on the button; the phone mark has `aria-haspopup="dialog"`, since its form is a sheet [C1 §9].
- **Menu form.** `role="menu"` named "Workspaces" [board navigation]; each workspace a `menuitemradio`, `aria-checked="true"` on the current one, named "{name}, {role}"; the check is `aria-hidden`. "All workspaces" is a `menuitem`; the note is plain text outside the items.
- **Search form.** The Input is a `combobox` named "Find a workspace", with `aria-controls` on the listbox and `aria-activedescendant` on the highlighted option; options are `option`s named "{name}, {role}", the current one "{name}, {role}, current workspace". One polite `role="status"` gives the count shown after typing pauses.
- **Sheet.** `role="dialog"`, `aria-modal="true"`, named "Switch workspace"; focus is trapped; Escape and the scrim close it. While a cut name's tooltip shows, which covers a neighbouring row, Escape first takes the tooltip away (WCAG 1.4.13). In the search form it opens on arrows and on hover, not while typing or on touch, below its row, so it never covers the field (B58).
- **Focus.** On open, focus goes to the current workspace's item, or to the search Input in the search form (inferred). On close it returns to the trigger.
- **Keyboard.** Enter, Space or Down arrow opens [C1 §12]. Up and Down move, Home and End jump, a typed letter jumps in the menu form; Enter opens the highlighted workspace; Escape closes, with one press also while a cut name's tooltip shows beside the menu (B58); Tab closes the menu and moves on. In the search form, Up and Down move from the Input, and Escape first clears the text, then closes (proposed).
- **Truncation.** The full name shows in a Tooltip on hover and highlight, and is always in the accessible name.
- **Contrast.** AA in both themes; Mist on glass keeps 5.2:1 [05 §7]. `focus-visible:focus-ring` on the items and the Input [05 §13].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | O1 lists every membership with its role, in the order returned, the current one checked | "O1 lists the workspaces with the current one checked" |
| 2 | Choosing another workspace loads its `start_route` with a full document load, and the new layout writes the cookie | Playwright: "O1 switches workspace with a full reload" |
| 3 | With a form holding input, a choice raises the unsaved-changes guard first; cancelling it keeps the page | Playwright: "O1 guards unsaved input before switching" |
| 4 | Choosing the current workspace closes O1 on a workspace page, and opens its start route from J1 | "O1 handles the current workspace" |
| 5 | With 8 or more memberships the search shows; typing filters by name, and a miss shows the no-match line | "O1 finds a workspace in a long list" |
| 6 | "All workspaces" opens B4 | Playwright: "O1 opens the full workspace list" |
| 7 | An organisation admin with no membership sees the empty form and "Manage workspaces" opens I1; others see no link | "O1 shows the empty form without a membership" |
| 8 | Below 768 the mark opens the sheet with two-line rows; it traps focus and closes on the scrim | Playwright: "O1 opens as a sheet on phones" |
| 9 | Keyboard: Down opens, arrows move, Enter switches, Escape closes and returns focus | "O1 works from the keyboard" |
| 10 | A `membership.changed` event updates an open O1 | "O1 follows a membership change" |
| 11 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10, with no sideways scroll at 320 | Playwright: "O1 at the test widths" |
| 12 | No serious or critical axe violation in both themes, in the menu, search and sheet forms | Playwright: "O1 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O1-Q1 · P95:** a search from 8 memberships, in O1 only; B4 stays a plain list; it uses the new kit part `SearchMenu`.
- **O1-Q2 · P95:** with no membership, the workspace button names the organisation, with its first letter as the mark ("Sample Telecom", "S").

**For the architect, at the start of Phase 2 (02b §5):**

- None. O1 reads `/v1/me` as ADR 0009 shapes it.

**For a later step:**

- **O1-Q3 · Gallery (step 2.3):** `SearchMenu` (approved, P95) with its variants and states.
- **O1-Q4 · Icons (step 2.2):** `check`, `chevron-right` and `search` in the mapping.
- **O1-Q5 · Accent-insensitive matching:** the folding rule, with Arabic in mind, is set with the formatters in `lib/format` at step 2.5 [06 §12].

**Built in batch 3.2** (25 Nov 2026):

- What stands behind the open menu is inert (B66). The phone rows' text has a space between name and role.
- A choice with a form that holds input asks first ("Switch workspace without saving?", P179).

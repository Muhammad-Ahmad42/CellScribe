# O2 · User menu

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O2 · User menu [INV · O2] |
| Opened from | The top bar's account button, the 44 × 40 button holding the 32 avatar, named "Your account" [C1 §4.1, §9]. On every page with the app frame |
| URL state | None [06b · O2]. Closing returns to the page as it was |
| Release | MVP, no flag [INV · O2; 06b · O2] |
| Label | inferred [INV · O2: "name and role, Profile (J1), Notification preferences (J2), light or dark theme, sign out"]. The "Solid surfaces" row is the setting approved as P43, which puts it "in J1 and the user menu"; its form here is **proposed**. The theme is display state kept in the browser (06 Q18) |
| Can see it | Anyone with the frame |
| Can act on it | Everyone signed in, on their own account and this browser's settings; no capability [06b · O2]. The role shown is display text and is never compared [0009 · C13] |

## 2. Reference

Drawn on the Glass board, "Top bar and menu" (the Daylight stage) [board glass]:
- A glass menu, 232 wide, under the account button at the end of the top bar.
- A head: the name in 600 ("Muhammad Ahmad"), under it in Mist "Reviewer · North region". A separator.
- "Profile" with the `user` icon; "Notification preferences" with the `bell` icon.
- A 44-high row: "Theme" at the start, a SegmentedControl "Light" (pressed in the Daylight stage) and "Dark" at the end. A separator.
- "Sign out" with the `log-out` icon.

Files: `reference/extracted/boards/glass.html` (first stage); screenshots `reference/screenshots/glass--midnight.png`, `glass--daylight.png`. No measurement exists [measurements.json]. The board's name and role are sample text: the fixtures' person is "Muhammad Aziz", Manager of North region [C1 §6; J1 §6; D1 §6]. The "Solid surfaces" row is not drawn; it takes the theme row's form.

## 3. Purpose, entry points and exits

Show who is signed in and in what role, and give the doors to their account, their notification choices, the look of the app and signing out [INV · O2].

- **Entry.** The account button [C1 §9].
- **Exits.** J1 (Profile) [J1 §3]; J2 (Notification preferences) [J2 §3]; A1 after signing out [A1 §3]; closing, back to the page with focus on the trigger. Theme and solid surfaces change the page in place and keep the menu open.

## 4. Layout

**Kind and size.** A glass `Menu` (`glass rounded-md p-menu-pad gap-menu-stack`), 232 wide as drawn: `w-menu-account`, a 05b name for the board's value under P7 (**proposed** name, no new value). Below the account button, end-aligned, 4 from it (`sideOffset` from the token object's `spacing-1`, proposed). Portalled at `z-(--z-dialog)`; while it is open the glass top bar keeps its fill without its blur (approved, P56).

In order:
1. **Head**, a column, padding 8 · 10 · 10 as drawn (`pt-2 px-menu-item-pad pb-menu-item-pad`): the name in `text-card-heading`, truncated with a `Tooltip`; the line "{role} · {workspace}" in `text-meta text-text-muted`, on one line, truncated with a `Tooltip` (B58).
2. Separator (`h-hairline my-1 mx-menu-pad bg-glass-line`).
3. **Profile**: a link item, `h-menu-item gap-menu-item-pad px-menu-item-pad rounded-sm text-body`, the leading `user` icon at `size-icon` in `text-text-muted` [components · Menu].
4. **Notification preferences**: the same, with the `bell` icon.
5. **Theme**: a row, `min-h-control-touch flex items-center justify-between px-menu-item-pad`: "Theme" in `text-body`; at the end the two segments in the SegmentedControl's look (`gap-seg p-seg-track rounded-md bg-surface-3`; each `h-seg-item px-3 rounded-seg-item text-control-sm text-text-muted`; the chosen one `bg-surface-1 text-text shadow-raised`) [05 §10]: "Light", "Dark", in the board's order (approved, P95).
6. **Solid surfaces** (P43; form approved, P95): the same row: "Solid surfaces" at the start, the Switch's look at the end (`w-switch-width h-switch-height rounded-full`, on `bg-primary`, the thumb as the kit's) [05 §10].
7. Separator.
8. **Sign out**: an item with the `log-out` icon.

Daylight and solid surfaces as 05 §7: the panel turns solid, and the geometry stays.

## 5. Components

- Kit [components; 05 §10]: `Menu` (label, link items, radio items, checkbox item, separator), `Tooltip`, `Toast`, `VisuallyHidden`. The trigger and `Avatar` are C1's.
- **Kit variants, drawn on the boards (02 · DS6):** the Menu's radio items in the SegmentedControl's look, as the Glass board draws the theme row inside a menu.
- **Variant: Menu `switch` item** (approved, P95). Purpose: a `menuitemcheckbox` that shows its state with the Switch's look, for a setting that applies at once without closing the menu. No other variant. Extends the Glass board's theme row and the Inputs board's Switch; it joins the gallery at step 2.3.
- Icons, proposed for the step 2.2 mapping [05 §9]: `user`, `bell`, `log-out`.
- Code home: feature `account` [06 §2.2]: `components/user-menu.tsx`, `user-menu-head.tsx`, `appearance-items.tsx`; `hooks/use-sign-out.ts`. The name and role come from the session store through `useMe` and `useWorkspace` [06 §5]; the theme from next-themes at the root; solid surfaces from the ground provider [06 §11]; sign-out from the session store's action, so no service is imported [06 §2.3]. The layout fills C1's slot [06 §4]. Copy namespace `account`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Name | string | — | the head's first line, truncated with a tooltip | `GET /v1/me` → `user.display_name`, through the session store [06 §5] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` ("Muhammad Aziz") |
| Role and workspace | display text; string | — | "Manager · North region" | `workspaces[].role` and `.name` of the current workspace; on organisation and account pages, the last workspace's [C1 §4.5] | `meFixtures.twoWorkspaces` ("Manager · North region"; on South region "Viewer · South region") |
| No membership | boolean; string | — | "Organisation admin · {organisation}" when `is_admin` (**proposed** copy); otherwise the line is left out | `organisations[].is_admin`, `organisations[].name` | `meFixtures.orgAdminNoMembership` ("Organisation admin · Sample Telecom"), `.noMembership` |
| Theme | enum `light`, `dark` | — | "Light" is Daylight, "Dark" is Midnight; default `dark` [06 §11] | next-themes, kept in this browser; no endpoint (06 Q18) | none: browser storage |
| Solid surfaces | boolean | — | off by default, or on when the browser reports reduced transparency [J1 §6] | the ground provider, kept in this browser; no endpoint | none: browser storage |
| Targets | navigation IDs | — | J1 `/account/profile`, J2 `/account/notification-preferences`, through `hrefFor` [06 §3.2] | `config/navigation.ts` | none: configuration |
| Error | `AppError` | seconds | the sign-out toast | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.unavailable` |

- The theme and solid surfaces are the same state J1 shows: a change in either place shows in the other at once [J1 §7].
- No time is shown, so no zone is named. O2 fetches nothing: `/v1/me` is loaded before the frame shows [C1 §8].
- A saved name on J1 updates the head, as the session store takes it [J1 §7].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open Profile | "Profile" | Closes the menu; a client navigation to J1 | anyone signed in | the page's unsaved-changes guard when a form holds input [06 §10] | J1 shows | — |
| Open notification preferences | "Notification preferences" | Closes the menu; opens J2, which starts on the last workspace, the current one on a workspace page [J2 §6] | anyone signed in | as above | J2 shows | — |
| Choose a theme | A segment | next-themes sets `data-theme` at once; the menu stays open [J1 §7] | anyone signed in | none | The page and the menu change theme; the segment shows chosen | — |
| Turn solid surfaces on or off | The row | The ground provider swaps glass and the image for solid surfaces at once; the menu stays open and turns solid too | anyone signed in | none | The panels turn solid, or back to glass | — |
| Sign out | "Sign out" | The guard when a form holds input, since signing out clears drafts [0009 · C14] (inferred); then the session store's sign-out: the mock session service in Phase 3, the session sign-out handler in Phase 6 [06 §3.1]; then A1 | anyone signed in | the guard only | A1 shows | Alert toast "Couldn't sign you out. Try again." with "Retry" (C1's and B4's words); the page stays as it was |
| Close | Escape, a click outside, Tab, the account button again | Closes; focus returns to the trigger | — | none | — | — |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the frame is loaded | Head "Muhammad Aziz" · "Manager · North region". Items "Profile", "Notification preferences". Row "Theme": "Light", "Dark" (Dark chosen). Row "Solid surfaces" (off). "Sign out" | `meFixtures.twoWorkspaces`, Midnight |
| Daylight | theme `light` | As Default, with "Light" chosen | the toolbar's theme |
| Solid surfaces on | the setting is on, or reduced transparency | As Default, the row on; the panel solid | the row, or the media query |
| No membership | an organisation admin on I1, I2 or an account page | Head "{name}" · "Organisation admin · Sample Telecom"; the rest as Default | `meFixtures.orgAdminNoMembership` |
| Signing out | after "Sign out" | The menu closes; the account button shows `aria-busy="true"`; a polite status says "Signing you out" | slow |
| Sign-out failed | the handler fails | The toast of section 7 | error |
| Not applicable | Loading, Error, Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation, Success | The frame owns `/v1/me`'s loading and error [C1 §8]; O2 holds no list, form or figures; its changes show themselves | — |

## 9. Overlays and emails

- O2 opens no overlay. The unsaved-changes guard is a form rule [06 §10].
- O14 can open over it from the root; the menu closes as the dialog takes focus (inferred).
- No email is sent.

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | Below the account button, end-aligned, 232 wide |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; items and segments grow their hit area to 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The same menu, anchored to the account button in the 48 top bar: 232 fits the 390 width with 16 to spare at the start. It stays a menu, since the boards draw a phone sheet for the switcher only (proposed); its width is capped by the space the screen leaves (`max-w-(--radix-dropdown-menu-content-available-width)`, collision padding 16) |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42).

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Menu | Open, close | Fade at `--dur-menu` | Instant |
| Items, segments | Hover, highlight, choice | Colour at `--dur-fast` | The same |
| Theme change | A segment | Colours change over `--dur-fast`; nothing fades or moves [J1 §11] | At once |
| Switch thumb | Toggled | Slides over `--dur-fast` | At once |
| Toast | A failed sign-out | Slides in at `--dur-panel` | Fade |

## 12. Accessibility

- **Trigger.** `aria-haspopup="menu"`, `aria-expanded`, named "Your account" [C1 §12].
- **Menu.** `role="menu"` named "Your account" and described by the head, so opening it reads "{name}, {role} · {workspace}". The head is a menu label, not an item, so the arrow keys pass over it.
- **Items.** "Profile" and "Notification preferences" are `menuitem` links. The theme is a `group` named "Theme" holding two `menuitemradio` items, "Light" and "Dark", `aria-checked` on the chosen one. "Solid surfaces" is a `menuitemcheckbox` with `aria-checked`; its visible label begins its name [WCAG 2.5.3]. "Sign out" is a `menuitem`. Icons are `aria-hidden`.
- **Keyboard.** Enter, Space or Down arrow opens [C1 §12]; focus goes to "Profile". Up and Down move through Profile, Notification preferences, Light, Dark, Solid surfaces and Sign out; Home and End jump. Enter or Space on a theme item or on Solid surfaces applies it and keeps the menu open, with focus where it was. Escape closes and returns focus to the trigger.
- **Announcements.** None for the theme: the change is visible and the item's checked state is read. The sign-out status and the failure toast as section 8 (`role="status"`; the toast `role="alert"`).
- **Contrast and preferences.** AA in both themes, including `text-text-muted` on glass and the chosen segment. Turning on solid surfaces keeps focus on its item [J1 §12]. `focus-visible:focus-ring` on every item.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The head shows the name and "{role} · {workspace}" of the current workspace, and of the last workspace on J1 | "O2 shows the name and the role in this workspace" |
| 2 | "Profile" opens J1 and "Notification preferences" opens J2 | Playwright: "O2 opens Profile and Notification preferences" |
| 3 | A theme segment changes the theme at once, keeps the menu open, and J1 shows the same choice | Playwright: "O2 changes the theme in place" |
| 4 | Solid surfaces turns every panel and the menu solid with no reload, and J1's Switch agrees | Playwright: "O2 turns on solid surfaces" |
| 5 | "Sign out" with a form holding input raises the guard; confirmed, it ends the session and shows A1 | Playwright: "O2 signs out after the unsaved-changes guard" |
| 6 | A failed sign-out shows the alert toast with Retry and keeps the page | "O2 reports a failed sign-out" |
| 7 | With no membership the line reads "Organisation admin · Sample Telecom" | "O2 shows an organisation admin with no workspace" |
| 8 | Keyboard: the order of section 12; Enter on a theme item keeps the menu open; Escape returns focus | "O2 works from the keyboard" |
| 9 | The role is shown as given: an unknown role string shows unchanged | "O2 shows the role as display text" |
| 10 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10, with nothing cut off at 320 | Playwright: "O2 at the test widths" |
| 11 | No serious or critical axe violation in both themes, with solid surfaces on and off | Playwright: "O2 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O2-Q1 · P95:** the theme reads "Light", "Dark" in both O2 and J1, as the Glass board draws it.

**For the architect, at the start of Phase 2 (02b §5):**

- None. Sign-out goes through the session handler of ADR 0005.

**For a later step:**

- **O2-Q2 · Other tabs after a sign-out** (joins 06 Q7, step 2.5): an open tab learns of the sign-out only at its next request, which today shows A6's "lost" copy. Recommendation: the session status handler answers "signed out", and the store then shows A1 in every tab.
- **O2-Q3 · Storage (06 Q18):** whether the theme and solid surfaces stay per browser or join the account, settled with the contract at step 2.5.
- **O2-Q4 · Tokens and gallery:** `--container-menu-account` (232) joins 05b §7.4 under P7; the Menu's `switch` item (approved, P95) and the segment-look radio items join the gallery at step 2.3.

# J16 · Devices

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J16 · Devices [INV · J16] |
| Route | `/w/[workspaceId]/settings/devices`, route group `(app)`, inside the app frame (C1), with the settings menu's "Workspace" group [06b · J16] |
| Release | V1, flag `field` [06b · J16, Flags]. With the flag off the route is Page not found (A9) and the menu entry is hidden [06 §8] |
| Label | confirmed [INV · J16; ARCH · Security "Mobile"; DID · Field app]. The only device endpoint the sources name is `POST /devices`, which the phone calls to enrol; the list, the code and the revoke endpoints are **inferred** (section 6) |
| Can see it | `devices.read`: Readers [07b · 4]. A field engineer sees the field app, not this page |
| Can act on it | Issue a code, revoke a device: `devices.manage`, Workspace admin [07b · 4]. Everyone else sees the list with both actions disabled and their reason [06 §8] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form [patterns · E7], as D12 and B6 do: board `reference/extracted/boards/e7-approvals.html`, screenshots `reference/screenshots/e7-approvals--midnight.png` and `--daylight.png`. The code panel is a Card of fields from the Inputs and Cards boards; rows become cards on phones as the Tables board draws them [board tables].

## 3. Purpose, entry points and exits

Show which phones are enrolled to the workspace, whose they are and when each last reached CellScribe, issue the one-time code that binds a new phone to a person, and revoke a phone [INV · J16].

- A device registers with a one-time code; its token is bound to the user and the phone; local data is encrypted; revoking the token wipes the app's data [ARCH · Security "Mobile"; DID · Field app]. Device tokens are looked up by hash only [0009 · C3]. The field app enters the code in K1 and then calls `POST /v1/devices` (inferred: the DID's `POST /devices` sits under a workspace the phone does not know yet; 06c §5.4, FA-17) [INV · K1; DID · Endpoints].
- A `field.device` row holds the model, the OS and the app version, and belongs to a user [04b]. M10 alerts a field engineer and the workspace admin when a device has been silent for three days [INV · M10].
- **Entry points.** The settings menu; M10 (the silent-device alert); the address typed.
- **Exits.** The settings menu. The owner's name is plain text (J3 does not list field devices).

## 4. Layout

Inside C1; main as the shell gives it, 1180 wide at most, padding 24 × 28 × 40, regions 20 apart [patterns · shell].

Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Devices" first.

1. **Settings menu** (`SettingsMenu`, `column` from 1024, 240 wide) at the start; below 1024 the `disclosure` variant above the content column.
2. **Content column**, beside it, taking the rest of main with no narrower cap (864 wide at 1440), a stack, gap 20, holding items 3 to 6.
3. **Page header**, plain, as D12, first in the content column: the title and a Mist line; at the end, "Issue a code" (primary).
4. **Code panel** (only while open): a Card above the table, padding 18 × 20, gap 14: a Select "Owner" (people holding the field engineer role in this workspace), "Issue code" (primary) and "Cancel" (tertiary). After the code is issued, the same Card shows the code once (section 8).
5. **Banner slot**: the silent-devices banner.
6. **Devices table** in a card frame (`overflow-hidden`). Columns: Device (model, OS and app version as Mist), Owner, Last seen, State (Pill), and a "Revoke" action. Sorted by last seen, oldest first, so silent devices come first (**proposed**). A footer row with "Show more".

## 5. Components

- Kit [components; 05 §10]: `PageHeader`, `SettingsMenu` (C1), `Card`, `Table`, `Select`, `Field`, `Button` (primary, secondary, danger-quiet, tertiary small), `IconButton` (copy), `Pill` (success, warning, critical, neutral, outline), `Banner`, `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ActionButton`, `Gate`, `ResourceView` [06 §6.4, §8]. O13 has its own spec.
- No new component. The shown-once code uses the Banner with a read-only mono field and a copy `IconButton`, as J15's new key.
- Code home: feature `field` [06 §2.2; 06b]: `components/device-table.tsx`, `issue-code-panel.tsx`, `new-code-banner.tsx`, `services/devices-service.ts` (`.mock.ts`, `.http.ts`), `store/devices-store.ts` in the workspace's registry, `hooks/use-devices.ts`, `schemas/issue-code.ts`. Copy namespace `field`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Devices | page of devices | — | 50 a page [DID · Conventions] | `GET /v1/workspaces/{workspaceId}/devices` → `data[]`, `next_cursor` (**inferred**; only `POST /devices` is named [DID · Endpoints]) | `features/field/mocks/devices.fixtures.ts` · `devicesSample`; `devicesLong` (60, fixed seed) |
| Model | string | — | 500; "Pixel 8"; truncated with a tooltip | `data[].model` [04b `field.device`] | `devicesSample` |
| OS | string | — | "Android 14" in Mist | `data[].os` [04b] | `devicesSample` |
| App version | string | — | "1.2.0" in Mist, tabular | `data[].app_version` [04b] | `devicesSample` |
| Owner | display name | — | "Hamza Qureshi" | `data[].owner.display_name` (**inferred**; a device belongs to a user [04b]) | `devicesSample` |
| Last seen | RFC 3339, UTC, or null | — | "Today 05:48" or "16 Nov 2026 · 21:10", workspace zone named in the Mist line; null is a dash "Not seen yet" | `data[].last_seen_at` (**inferred**: the inventory shows it, but `field.device` holds no such column; J16-Q2) | `devicesSample`; `devicesSilent` |
| State | enum `active`, `silent` | — | Pills: success with a check "Active"; warning with a clock "Silent for {n} days". Silent from three days without contact [INV · M10] | `data[].state`, `data[].silent_days` (**inferred**; computed by the API) | `devicesSample`; `devicesSilent` |
| Owner choices | array of people | — | The Select's options | `GET /v1/workspaces/{workspaceId}/members?role=field_engineer` (**inferred**; `GET /members` is named [DID · Endpoints]) | `devicesSample` (three people) |
| New code | string | — | Returned once in the `POST` response; shown in the Banner and then gone. Format and lifetime: J16-Q1 | `POST /v1/workspaces/{workspaceId}/device-codes` (**inferred**) | `newCodeOnce` (a fixed fake value, labelled as such) |
| Revoke | — | — | Revokes the token | `DELETE /v1/workspaces/{workspaceId}/devices/{deviceId}` (**inferred**) | `devicesSample` (mock write removes the row) |
| Workspace time zone | IANA zone | — | Named in the Mist line | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` |

Scenarios: default `devicesSample`, empty `devicesEmpty`, partial (silent devices) `devicesSilent`, slow, error (503), no permission (403). Stale and Not enough data do not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Issue a code | "Issue a code" opens the panel; choose the owner; "Issue code" | `POST …/device-codes`; the Banner shows the code once | `devices.manage` | none | Banner "**Give this code to {owner}.** It works once and won't be shown again." and a Toast "Code issued · {owner}" | Alert toast "Couldn't issue a code" with "Retry"; the owner field shows its error |
| Copy the code | Copy IconButton in the Banner | Writes to the clipboard | `devices.manage` | none | The icon turns to a check; the live region says "Code copied" | The live region says "Couldn't copy. Select the code and copy it." |
| Hide the code | "I've shared it" in the Banner | Removes the Banner and the value from memory | `devices.manage` | none | Focus goes to "Issue a code" | — |
| Revoke a device | Danger-quiet "Revoke" on a row | O13 (long form, section 9), then `DELETE`; the row leaves | `devices.manage` | O13, the owner's name typed | Toast "Device revoked · {owner}'s {model}" | Alert toast "Couldn't revoke the device" with "Retry"; the row stays |
| Show more | Tertiary small | Next 50 | as viewing | none | Rows added; focus stays | Inline "Couldn't load more devices." with "Retry" |

Without `devices.manage`, "Issue a code" and "Revoke" are disabled with their reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | loaded | Title "Devices". Line "The phones enrolled to {workspaceName}, whose they are, and when each last reached CellScribe. Times in Asia/Riyadh." Button "Issue a code". Caption "Enrolled devices". Headers "Device", "Owner", "Last seen", "State". Row action "Revoke". Select label "Owner", placeholder "Choose a person" |
| Loading | first load (slow scenario) | The line and five table rows in skeleton, 56 high; `aria-busy="true"` |
| Empty | no device yet | In the table card: "No devices yet" · "Issue a code and give it to a field engineer. They enter it in the field app to enrol their phone." · small secondary "Issue a code" (disabled with its reason without `devices.manage`) |
| New code | after "Issue code" | Success Banner: "**Give this code to {owner}.** It works once and won't be shown again." The code in a read-only mono field, the copy button, "I've shared it". Mist line: "They enter it in the field app after signing in." |
| Partial data | at least one silent device | Warning Pill "Silent for {n} days" on the row. Banner above the table: "**{count, plural, one {# device hasn't} other {# devices haven't}} reached CellScribe for 3 days or more.** Data on {count, plural, one {it} other {them}} may be missing." |
| Never seen | `last_seen_at` null | Dash in Last seen with the tooltip "This phone hasn't reached CellScribe since it enrolled." |
| Validation | the code panel | Owner: "Choose a person." Input is kept |
| Error | the list fails | In the table card: critical icon and "Couldn't load the devices" · the shared cause line and "Nothing was lost." (06 §9) · "Retry" |
| No permission | no `devices.read`, or 403 | Access denied (A8) in place. A viewer without `devices.manage` sees the page with its two actions disabled |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Offline and Stale do not apply: the offline state belongs to the field app.

## 9. Overlays and emails

- **O13 Confirm destructive action**, long form, opens from "Revoke" [INV · O13; 06b · O13]. Passed: title "Revoke this device?"; body "{owner}'s {model} loses access to CellScribe, and the data on it is wiped. Visits and results that haven't synced from it are lost. This can't be undone. The audit log keeps a record that you revoked it." (the wipe timing and the unsynced data are **inferred** from the mobile security line; J16-Q3); the field label "Type {value} to confirm", with the owner's name as the value (approved, P102, O13's form); buttons "Keep the device" and "Revoke device". On confirm the page sends the delete; on cancel, focus returns to "Revoke".
- O14 at the root; the frame's O1 to O4 (C1). O4's help (proposed): "Each field engineer enrols a phone with a one-time code. Revoke a phone that is lost or no longer used; its data is wiped."
- **M10 Service alert** fires for a device silent for three days and links here [INV · M10; 06b · Emails]. No other email.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Menu column first, with the content column beside it, 20 apart; all table columns |
| Laptop, 1024 to 1279 | The icon rail; the menu column stays at the start; "State" folds under "Last seen" |
| Tablet, 768 to 1023 | The menu sheet; the settings menu is a full-width Button, first in the order, with the content column under it; padding 24 [02 · DS4]; the table scrolls inside its frame [05 §6.2]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Rows become cards [board tables]: model with OS and version, "Owner: {name}", the last seen line and the Pill, then "Revoke". "Issue a code" sits under the line at full width. The code is wrapped in its Banner with the copy button under it |

## 11. Motion

- The page-change preset; reduced motion: fade [06 §4].
- The code panel and the Banner open with a height and fade change over `--dur-menu`; reduced motion: no movement. O13 uses the dialog preset [02 · P41]; reduced motion: fade. Toasts slide over `--dur-panel`; reduced motion: fade. A revoked row leaves without motion; no list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Devices". The table has a caption through VisuallyHidden and `scope="col"`. Revoke buttons are named "Revoke {owner}'s {model}".
- The new code is in a read-only field with the visible label "One-time code", focused when the Banner appears. The Banner is a `role="status"` region that says "Code issued. Give it to {owner}. It won't be shown again." without reading the code aloud. The code is never put in an `aria-label`, a title or the URL.
- Silent state is a Pill with an icon and a word [MP 6.11]. The partial-data Banner is announced politely.
- Keyboard order: the menu, "Issue a code", the rows and their buttons, "Show more". The panel takes focus on its first field and returns it to "Issue a code" when it closes.
- `--focus-ring`; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `field` off the route is A9 and the menu entry is hidden | "J16 is not found with the flag off" |
| 2 | The table lists model, OS, version, owner, last seen and state | "J16 lists the devices" |
| 3 | A device unseen for 3 days or more shows the silent Pill and the Banner | "J16 flags silent devices" |
| 4 | A missing last seen is a dash with its reason | "J16 tells never seen from silent" |
| 5 | Issue a code needs an owner and shows the code once; after "I've shared it" it cannot be found in the DOM | "J16 shows a new code once" |
| 6 | Revoke opens O13 and sends nothing until the owner's name is typed; cancel returns focus | Playwright: "J16 revokes a device after confirming" |
| 7 | Without `devices.manage` both actions are disabled, focusable, with a reason | "J16 explains the disabled actions" |
| 8 | Empty, error and no-permission states show their copy | "J16 shows its states" |
| 9 | Rows become cards under 768 | Playwright: "J16 shows cards on a phone" |
| 10 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "J16 passes accessibility checks in both themes" |

**Before the V1 build:**

- **J16-Q1 (architect) · The code.** Its length, format, lifetime, whether an unused code can be seen or cancelled before it is entered, and whether one person can hold several phones are not in the sources. Recommendation: one code per issue, single use, a short lifetime set by the architect; a pending code is not listed (so the code never reappears). The code endpoint is **inferred** and fixed with the contract at step 2.5. ADR 0010 (FA-17) fixes only its strength (at least 40 bits) and the tries (5 per person per 15 minutes, 10 per address of origin); the lifetime and the rest stay open.
- **J16-Q2 (architect) · Last seen.** The inventory shows when each device was last seen, but `field.device` has no column for it [DID · Schema definitions]. Which contact counts (any call with the token, or a sync) and the field's source need a table change.
- **J16-Q3 (architect) · The wipe, answered in part.** ADR 0010 (FA-8, FA-10, rule 20): revocation, deactivation and an ended membership wipe the phone and are made in the same transaction; the phone syncs by pull only, so it learns at its next contact; there is no push in V1. What happens to data not yet synced is not stated; the O13 body keeps its inferred wording.
- **J16-Q4 (user) · What to type in O13.** A device has no name, only a model. Options: (a) the owner's name; (b) the model; (c) O13's short form. Recommendation: (a), with the body naming the model.
- **J16-Q5 (user) · Who may see this page.** `devices.read` is Readers; managers and viewers see it read only. Recommendation: keep.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).

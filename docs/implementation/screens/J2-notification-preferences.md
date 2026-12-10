# J2 · Notification preferences

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J2 · Notification preferences [INV · J2] |
| Route | `/account/notification-preferences`, route group `(app)`, inside the app frame (C1) with the last workspace's rail and Settings current (P53); the settings menu shows "Your account" with this entry current [06b · J2; C1 §4.4, §4.5]. Query: `?workspace=` the workspace being edited (**proposed**, J2-Q1) |
| Release | MVP (no flag): email. V1, flag `integrations`: the chat column [06b · Flags, J2] |
| Label | inferred [INV · J2]. The table `delivery.notification_preference` is inferred, MVP [07b · 1; P28]. The event rows are the inventory's; the wording of the lines is proposed |
| Can see it | Anyone signed in [06b · J2]. The rows a person sees are the events they can receive, which the API returns (inferred; it filters O3 the same way [06b · O3]) |
| Can act on it | The signed-in person, on their own preferences only. No capability is checked beyond being signed in |

## 2. Reference

Not designed. It follows "Forms and settings", the Inputs and Cards boards [reference-design]: `reference/extracted/boards/inputs.html` (Switch, Select, Field help lines) and `cards.html`. Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`, `cards--midnight.png`, `cards--daylight.png`. The list of rows is a Card holding RuleRows, as E7's side card does [patterns · E7], each with a Switch at the end. The page shares J1's frame and column.

## 3. Purpose, entry points and exits

Let a person choose which events reach them, and by which channel [INV · J2].

- **Entry.** O2's "Notification preferences" [INV · O2]; O3's footer link (settled, J2-Q6); the settings menu's "Your account" group [06b · J2]; the "Notification preferences" link in the email footers (1C, emails, 05c §3).
- **Exits.** J1 through the settings menu; any rail area. J15 for connecting a chat channel in V1.
- **What it controls.** Email from M4 (scheduled report), M5 (KPI alert), M8 (approval request), M9 (quarantine notice) and M10 (service alert) [06b · Emails]. It does not control M1 to M3, which belong to sign-in, or M6 and M7, which answer a sender. The bell (O3) is always on, since a row of `delivery.notification` is written whatever the preferences say (J2-Q4).

## 4. Layout

Inside C1, page layout as C1 §4.4 (P71) and as J1: the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); the content column takes the rest of main (864 at 1440) with no narrower cap. Below 1024 they stack, the menu's full-width secondary Button naming "Notification preferences" first.

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Settings menu | First in the order: the `column` variant from 1024; below, the `disclosure` variant | `SettingsMenu` |
| Page header, plain | Title "Notification preferences" and the Mist line "Choose what reaches you by email" | `PageHeader` |
| Workspace field | A Field "Workspace" with a Select of the person's workspaces, the last workspace first; hidden when the person has one workspace | `Field`, `Select` |
| Preferences card | One Card with no padding; a head (title "Email", a Mist line); one row per event, 56 high at least: the event name (500) over a Mist `text-meta` line at the start; the Switch at the end. V1: a second Switch column headed "Chat" | `Card`, `RuleRow`, `Switch` |
| Footer | The primary "Save changes" and the Mist `text-meta` line "Applies to {workspace}" | `Button` |

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Card, RuleRow (P14), Switch, Select, Field, Button (primary), Banner (critical, info), Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton`, `Gate`, `SettingsMenu` (C1 §5). No new component.
- Icons, proposed [05 §9]: `bell`, `mail`, `message-square` (the chat column head).
- Code home, feature `account`: `components/notification-preferences-form.tsx`, `preference-row.tsx`, `workspace-picker.tsx`, `schemas/notification-preferences-schema.ts`, `services/notification-preferences-service.ts` (`.mock.ts`, `.http.ts`), `store/notification-preferences-store.ts`. The event labels live in `lib/notification-kinds.ts`, presentation only. Copy in `account`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspace being edited | uuid | — | the Select; default the last workspace [06 §3.3] | `/v1/me` → `workspaces[]`; `?workspace=` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (North region, South region) |
| Preferences | `{ event_kind, channels: { email: boolean, chat?: boolean } }[]` | — | one row per kind the API returns, in the fixed order below | `GET /v1/workspaces/{ws}/notification-preferences` and `PUT` the same (**inferred**: table `delivery.notification_preference`, keyed by workspace, user, kind and channel [07b · 1]; no source has the endpoint [04 §9.3]) | `features/account/mocks/notification-preferences.fixtures.ts` · `notificationPreferencesFixtures.northRegion` (all four on), `.southRegion` (viewer: reports and alerts only) |
| Event kinds | enum `approval_requested`, `alert`, `report_sent`, `quarantine_held`, and for workspace admins `service_alert` with `locked: true` | — | names and lines below | `event_kind` (**inferred** values; they follow the inventory's four, and M10 for admins, P77) | as above; `.workspaceAdmin` adds the locked service-alert row |
| Chat channels (V1) | boolean per kind | — | the "Chat" column | the same, `channels.chat`; which chat tools exist is J15's | `.northRegionV1` |
| Default | boolean | — | every row on until the person saves (**proposed**) | the API's answer when no row is stored | `.defaults` |
| Time zone | not shown | — | the page shows no time | — | — |
| Error | `AppError`; `errors[]` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

**The rows** (wording proposed; order fixed):

| Event | Line | Email it controls |
| --- | --- | --- |
| Approvals waiting | "When an item needs your approval" | M8 |
| Alerts | "When a KPI alert fires" | M5 |
| Reports | "When a report is sent to a list" (1C, emails, P111: covers scheduled reports and on-demand reports sent to a list). Turning it off drops the person from a recipient list's send (P125; J11 shows "opted out"). Help line: "Turn this off and you won't get reports sent to a list." | M4 |
| Quarantine | "When an email is held" (1C, emails: F7 also holds after sorting) | M9 |
| Service alerts (workspace admins only; approved, P77) | "When a service needs attention" | M10 |

**Service alerts** stay on for workspace admins (P77): the row shows a locked Switch, on, with the visible line "Always on for workspace admins", because a missed parse failure stops the daily report. The API returns the row only to a workspace admin, with `locked: true` (**inferred**); other people see four rows. Finished analyses show in the bell only, since no email carries them (P77).

**Rules.** No text field, so no Zod rule beyond the shape (booleans, known kinds). The Select must hold one of the person's workspaces.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Turn an event on or off | A Switch | Changes the form only; the page is dirty | signed in | none | the Switch moves; the footer is enabled | — |
| Save changes | Primary "Save changes" | `PUT` with the full set and an `Idempotency-Key` made once per click [06 §6.4] | own preferences | none | Toast "Notification preferences saved" | 5xx or time-out: critical banner above the card. 429: alert toast. Input kept |
| Choose a workspace | The Select | Loads that workspace's preferences; sets `?workspace=` | member of it | the unsaved-changes guard when dirty [06 §10] | the rows change | The card's error state |
| Retry | The error state's "Retry" | Reloads the rows | signed in | none | the rows fill | the error stays, with its reference |
| Leave the page | A link, the rail or the menu | Navigates | — | the guard when dirty | the page changes | — |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the rows load | Title "Notification preferences". Line "Choose what reaches you by email". Field "Workspace" ("North region"). Card head "Email". Rows "Approvals waiting", "Alerts", "Reports", "Quarantine" with the lines of section 6; for a workspace admin also "Service alerts" with a locked Switch and the line "Always on for workspace admins". Button "Save changes". Footer line "Applies to North region". Help under the card: "The bell always shows everything. These settings change email only." | default |
| V1 | `integrations` on | The card head reads "Email and chat"; a second column "Chat". A chat Switch is disabled when no channel is connected, with the reason "No chat channel is connected" and a tertiary "Open integrations" (J15, `integrations.read`) | `meFixtures.managerV1` |
| Loading | rows loading | The title shows at once; the card is skeleton rows (a 12-high line over a 12-high line, and a 24 × 40 block); `aria-busy="true"` | slow |
| Error | the read fails | ErrorState in the card: "Couldn't load your notification settings", the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost.", "Reference {traceId}", "Retry" | error |
| Rate limited | 429 | Alert toast "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| Empty | the API returns no kind | EmptyState in the card: "Nothing to choose yet" · "Choices appear here once you can receive approvals, alerts, reports or held emails." | empty |
| No workspace | an organisation admin with no membership [C1 §4.5] | EmptyState: "No workspace yet" · "Notification choices belong to a workspace. Create one to set them." · "Create a workspace" (B3, `workspaces.manage`; plain text without it) | `meFixtures.orgAdminNoMembership` |
| Saving | the request runs | The button shows its loading form; a status region says "Saving your notification settings"; the Switches are read-only | slow |
| Error on save | 5xx or time-out | Critical banner "Couldn't save your notification settings. Your changes are kept. Try again." Time-out: "The request timed out. Try again; nothing will be saved twice." | error on write |
| No permission | the read or write answers 403 | Critical banner "You can't change these settings." and the Switches turn read-only | no permission |
| Success | a save answers | Toast "Notification preferences saved" | default |
| Partial data | the chat channel list fails (V1) | Warning Banner "Chat settings aren't available. Email settings still work." and the chat column hidden | partial |
| Not applicable | Not enough data, Stale, Waiting for approval, Offline | No data to age, approve or measure; scenario stale behaves as default | — |

## 9. Overlays and emails

- J2 opens no overlay of its own. O2 and O3 link here; the frame's overlays apply [C1]. O14 keeps the unsaved set as a draft (P35).
- It changes whether M4, M5, M8, M9 and M10 reach the person. It sends no email.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Settings menu of 240 and the content column beside it, 20 apart, the content column taking the rest of main (864 at 1440); each row has its text at the start and its Switch at the end |
| Laptop, 1024 to 1279 | Icon rail, padding 24; the same |
| Tablet, 768 to 1023 | Menu sheet; the settings menu becomes a full-width secondary Button naming "Notification preferences", first in the order, with the content column under it; the card is full width |
| Phone, under 768 | Bottom bar, padding 16; one column. In V1 the chat Switch sits under the email Switch of the same row, each with its visible word; "Save changes" is full width. Switches grow their hit area to 44 on coarse pointers [02 · DS5] |

Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

05 §8 presets only (P42).

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise | Fade |
| Switch thumb | toggled | Slides over `--dur-fast` | At once |
| Save button | saving | The busy icon spins | Still icon |
| Toast | after a save | Slides over `--dur-panel` | Fade |
| Skeletons | loading | The export's 1.6 s pulse | Still |

## 12. Accessibility

- `h1` is the title; the document title "Notification preferences · CellScribe". The card is a `section` labelled by its head; each row is a list item.
- Each Switch is `role="switch"` named "{Event}, email" (and "{Event}, chat" in V1), with the row's line as its description. The locked service-alerts Switch is `aria-disabled`, stays focusable and its line gives the reason. The visible label begins the accessible name [WCAG 2.5.3].
- The workspace Select is labelled "Workspace". Changing it announces nothing; the list refetches and the footer line changes (`aria-live="polite"` on that line only).
- Keyboard order: the settings menu, Workspace, the Switches in row order, Save changes. Space toggles. Status is never colour alone: each Switch carries "On" or "Off" as a hidden word.
- `--focus-ring` on every control; AA in both themes; the card is solid under reduced transparency or solid surfaces. Toasts are `role="status"`, failures `role="alert"`.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The four rows show with their lines and the person's stored choices | "J2 shows the four events with their choices" |
| 2 | Save sends the whole set once with one idempotency key and shows the toast | "J2 saves the preferences" |
| 3 | A row the API does not return is not shown | "J2 hides events the person cannot receive" |
| 4 | A failed save keeps every Switch and shows the banner | "J2 keeps the changes after a failed save" |
| 5 | Leaving with unsaved changes shows the guard | "J2 guards unsaved changes" |
| 6 | The workspace Select appears only with two or more workspaces and loads that workspace's set | "J2 switches the workspace being edited" |
| 7 | The chat column shows only with `integrations` on, and a chat Switch is disabled with its reason when no channel is connected | "J2 shows chat at V1 only" |
| 8 | An organisation admin with no membership sees "No workspace yet" | "J2 handles a person with no workspace" |
| 9 | Each state in section 8 is reachable through the scenario switcher | "J2 reaches every state" |
| 10 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10 | Playwright: "J2 at the test widths" |
| 11 | No serious or critical axe violation in both themes | Playwright: "J2 passes accessibility checks in both themes" |
| 13 | The Reports row shows its help line about lists | "J2 explains that turning off Reports leaves you out of list emails" |
| 12 | A workspace admin sees the locked "Service alerts" Switch, on, with "Always on for workspace admins"; other people do not see the row | "J2 locks service alerts for workspace admins" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J2-Q2 · P77:** four rows: approvals, alerts, reports and quarantine. Finished analyses show in the bell only.
- **J2-Q3 · P77:** service alerts (M10) stay on for workspace admins: a fifth row, "Service alerts", with a locked switch and "Always on for workspace admins".

**Settled by ADR 0010 (20 Nov 2026):**

- **J2-Q1 · ADR 0010:** (a); per workspace, as written.
- **P125 · ADR 0010 (E-A2):** a member's opt-out of report emails drops them from a list's send, and J11 shows "opted out". Only the Reports row is affected.

**For the architect, at the start of Phase 2 (02b §3), still open:**

- **J2-Q4 · The bell and the opt-out.** Whether an event that a person turns off still writes a `delivery.notification` row for O3. Recommendation: yes, the bell always lists it; preferences change email and chat only.

**For a later step:**

- **J2-Q5 · Chat channels (V1):** which chat tools J15 offers and how a person links their own account. Decide with J15.
**Settled in the group review (main thread, 20 Nov 2026):**

- **J2-Q6 · O3's footer link** to this page is settled, since the Navigation board draws it.
- The inferred endpoint and the `event_kind` values are fixed with the contract at step 2.5.

**Built in batch 3.6** (27 Nov 2026): Built in `features/account` (`notification-preferences-*`). The PUT carries no `If-Match`: the last save wins (P235). The V1 chat column is not drawn; J2-Q4 stays open.

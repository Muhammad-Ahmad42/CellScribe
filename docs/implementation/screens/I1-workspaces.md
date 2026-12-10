# I1 · Workspaces

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | I1 · Workspaces [INV · I1] |
| Route | `/org/[organisationId]/workspaces`, route group `(app)`, inside the app frame (C1) in its organisation form: the last workspace's rail with Settings current, and the settings menu with "Workspaces" current in its "Organisation" group (P53) [06b · I1; C1 §4.4, §4.5]. No query parameter |
| Release | MVP (no flag) [06b · I1]. The Plan column is V1, flag `plans_and_licence`, read from the organisation's `flags` in `/v1/me` [06b · Flags; 0009 · C12] |
| Label | confirmed [INV · I1]. Every endpoint is **inferred**: no source endpoint lists or changes workspaces [04b · core.workspace]. I1 has no edit form: J6 changes a workspace's details (approved, P72). The operator line is approved, P74 (I1-Q2); the "no workspace admin" mark is **inferred** from C4 |
| Can see it | `workspaces.read` (org): Organisation admin [07b · 4]. Every workspace of the organisation is listed, whether or not the admin is a member [0009 · C4] |
| Can act on it | Create a workspace: `workspaces.manage` (org). Manage access (opens I2): `members.manage` (org). Add me as its admin: `members.manage` (org), and `assign_me_admin` in the row's `allowed_actions` (**inferred**: 07b names no capability for `core.assign_workspace_admin`; I1-Q4). Open settings: `settings.read` in that workspace's `/v1/me` entry, which only a member has [06b · J6; 0009 · C4]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form, the "Waiting for others" tab, as B6 and J16 do [patterns · E7]: board `reference/extracted/boards/e7-approvals--waiting-for-others.html`, screenshots `reference/screenshots/e7-approvals--midnight--waiting-for-others.png` and `reference/screenshots/e7-approvals--daylight--waiting-for-others.png`. The page header is plain, as E7 and D1 draw it [patterns · Page header]. The settings menu is C1's `SettingsMenu`, as C1 §4.4 draws it, for approval with this group; this spec does not redraw it. Rows become cards on phones, as the Tables board draws them [board tables].

## 3. Purpose, entry points and exits

List the organisation's operator workspaces with each one's region, people, today's load and (V1) plan, so the organisation admin can create a workspace, reach its access and its settings, and make sure each one has an admin [INV · I1; 0009 · C4].

- **Tenancy.** A workspace row is visible to its members and to its organisation's admins [0007 · B3]. Today's load is read one workspace at a time, each in its own short transaction under its own setting, with bounded concurrency and paging, and only for the workspaces the admin is a member of [0009 · C6; 02 · DM11; 07 §6]. An organisation admin who is not a member sees the workspace here and on I2 only: never in `/v1/me`'s `workspaces[]`, and never its data [0009 · C4].
- **Admins.** The creator of a workspace becomes its admin member (B3). An audited definer function lets an organisation admin make a workspace admin of anyone in the organisation, themselves included, without reading the workspace's data, so no workspace is left without an admin; it is recorded on the workspace's chain, with a reference from the organisation's [0009 · C4, C7; 07b §3]. Here the admin assigns themselves; anyone else is made admin on I2.
- **MSPs.** A managed service provider has one workspace per operator, listed here; the portfolio view across workspaces is left out (I4), and the switcher (O1) moves between them [INV · I; 02 · I4].
- **Entry points.** The settings menu's "Organisation" group; "Manage workspaces" on B4's empty state and on B1 [B4 §7; B1 §7]; B3's "Cancel" when it was opened from here [B3 §7]; the address typed.
- **Exits.** "Create a workspace" opens B3 with `?from=workspaces` (B3-Q6, settled). "Open settings" opens that workspace's J6 with a full page load, since entering a workspace reloads the page [ADR 0004; 06b · J6]. "Manage access" opens I2 with `?workspace=` [06b · I2, entry point I1]. The settings menu.

## 4. Layout

Inside C1. Main as the shell gives it: at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1]. Page layout as C1 §4.4 (P71): the menu first, then a content column holding the header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Workspaces" first.

1. **Settings menu**: the `SettingsMenu` (`column` from 1024, 240 wide) at the start; below 1024 the `disclosure` variant above the content column.
2. **Content column**, `grow min-w-0`, a stack with gap 20 (`gap-page-region`). It takes the rest of main, with no narrower cap: 864 wide at 1440, 724 at 1280 and 652 at 1024 (worked out from the shell and 02 · DS4).
3. **Page header**, plain, first in the content column: the title and a Mist line at the start; the primary "Create a workspace" at the end; the row 50 high [patterns · Page header].
4. **Banner slot**: the partial banner and the no-admin banner (section 8).
5. **Table**, in a card frame (`overflow-hidden`), with a sticky header and a caption through `VisuallyHidden`. Columns:
   - **Workspace**: the name at 500 14/20, truncated with a tooltip [MP 7]; after it, small Pills "Not a member" (neutral) and "No workspace admin" (warning); under it, the operator name in Mist 13/20 (approved, P74).
   - **Region**: as typed in B3.
   - **People**: `num`, end-aligned, tabular.
   - **Today's load**: the load Pill, or a dash with its reason.
   - **Plan** (V1, `plans_and_licence`): display text.
   - **Actions**, header through `VisuallyHidden`: end-aligned, gap 8, wrapping: tertiary small "Open settings" with its chevron; tertiary small "Manage access"; secondary small "Add me as its admin" where the row allows it.
6. **Footer row**: tertiary small "Show more" while `next_cursor` holds.

Rows are in the API's order (name A to Z, proposed). No row selection: the page has no bulk action.

## 5. Components

- Kit [components; 05 §10]: `PageHeader`, `SettingsMenu` (C1 §5, for approval with this group), `Card`, `Table`, `Pill` (success, neutral, critical, warning; `sm`), `Button` (primary; secondary small; tertiary small), `Banner` (warning), `Tooltip`, `Toast`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate` [06 §6.4, §8]. No new component.
- The load Pill uses D1's words (section 8). If D1 and I1 render the same component, it moves to `components/` under P39 when the second one is built [06 §2.2].
- Code home, feature `workspaces` [06 §2.2]: `components/workspaces-page.tsx`, `workspace-table.tsx`, `workspace-row-actions.tsx`, `load-state-pill.tsx`; `services/workspace-service.ts` (B3's, with `.mock.ts` and `.http.ts`), which gains `list` and `assignMeAdmin`; `store/organisation-workspaces-store.ts` in the organisation layout's store registry, keyed by `organisationId` [06 §6.3]; `hooks/use-organisation-workspaces.ts`. Copy namespace `workspaces`.

## 6. Data

Each row's load time is in that workspace's own zone, named in the Pill's tooltip and accessible name (each workspace has its own "today").

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspaces | page of workspaces | — | rows in the API's order; 50 a page [DID · Conventions] | `GET /v1/organisations/{organisationId}/workspaces?limit=50&cursor=` → `data[]`, `next_cursor` (**inferred**; I1-Q5) | `features/workspaces/mocks/workspaces.fixtures.ts` · `workspacesFixtures.sampleTelecom` (North region, South region); `.long` (60, faker on the fixed seed [06 §7]); `.empty` |
| `id` | uuid | — | builds the links | `data[].id` | every row |
| `name` | string | — | 500, truncated with a tooltip | `data[].name` [B3] | "North region", "South region" |
| `operator_name` | string | — | the Mist line (approved, P74) | `data[].operator_name` [B3] | "Sample Telecom" on both |
| `region` | string | — | as typed (P48) | `data[].region` [B3] | "North", "South" |
| `people_count` | integer, 0 or more | people | "{count, plural, one {# person} other {# people}}", tabular; current memberships only [0009 · C5] | `data[].people_count` (**inferred**) | 3; 2 |
| `is_member` | boolean | — | the "Not a member" Pill; whether today's load can show [0009 · C4, C6] | `data[].is_member` (**inferred**) | North true; South false |
| `admin_count` | integer | admins | 0 shows "No workspace admin" (**inferred** from C4) | `data[].admin_count` (**inferred**) | 1; 1. `.noAdmin`: South 0 |
| `time_zone` | IANA zone | — | named in the load Pill's tooltip | `data[].time_zone` [DID · Tenancy; B3] | "Asia/Riyadh" on both |
| `load` | `{ state, day, finished_at, files_loaded, files_expected, last_day }` or null; `state` one of `analysed`, `analysing`, `analysis_failed`, `load_failed`, `partial`, `not_arrived`, `stale` | files | the Pill (section 8); `day` as "17 Nov"; `finished_at` as "06:38"; stale after 26 hours, decided by the API [02 · N17] | `data[].load` (**inferred**: composed per workspace, members' workspaces only [0009 · C6]; the same fields as D1's latest load [D1 §6]) | North: `analysed`, day 2026-11-17, 03:38 UTC (06:38 local), as D1. Variants `.analysing`, `.failed`, `.partial` (3 of 4), `.notArrived`, `.stale` (last 15 Nov) |
| `load_unavailable` | `not_member`, `error` or null | — | the dash and its reason | `data[].load_unavailable` (**inferred**) | South `not_member`; `.loadFailedOne`: North `error` |
| `plan_label` (V1) | string | — | as given | `data[].plan_label` (**inferred**, V1; I1-Q6) | `.withPlans` |
| `allowed_actions` | array of `assign_me_admin`, with a reason when absent | — | shows "Add me as its admin" | `data[].allowed_actions` [F3] | South only |
| Organisation kind, name | `operator` or `msp`; string | — | picks the line; the caption and the empty copy | `GET /v1/organisations/{organisationId}` → `kind`, `name` (**inferred**; B2's read) | `features/workspaces/mocks/organisation.fixtures.ts` · `organisationDetailsSaved` ("Sample Telecom", operator), `organisationMsp` |
| Session | user ID; the organisation's capabilities and flags; memberships with their capabilities | — | gates; "Open settings" | `GET /v1/me` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdmin` (**proposed** contents: Layla Haddad, organisation admin of Sample Telecom and Workspace admin of North region, not a member of South region); `.orgAdminNoMembership`; `.twoWorkspaces` (Muhammad Aziz, no organisation capability: A8) |
| Clock | instant | — | "today" per workspace | the clock | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026, 08:40 Asia/Riyadh) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, and new `.alreadyWorkspaceAdmin` (409) |

**6.1 Write: add me as its admin** (**inferred**, I1-Q4). `POST /v1/organisations/{organisationId}/workspaces/{workspaceId}/admins` with `{ "user_id" }` set to the signed-in user's ID and an `Idempotency-Key` made once per click [06 §6.4]. The API checks `core.is_org_admin` and runs `core.assign_workspace_admin`, which makes the person the workspace's admin member (a member already gets the Workspace admin role) and writes the event on the workspace's chain with a reference from the organisation's [0009 · C4, C7]. On success the store refreshes `/v1/me`, so the new membership joins `workspaces[]`, and reloads the row, whose load state can now show. No event stream runs on organisation pages [C1 §4.5], so nothing else refreshes the list.

**6.2 Mocks and scenarios.** A mock write flips the row's `is_member`, adds South region to the session mock's memberships and fills its load from `.analysed` [06 §7]. Scenarios: default `.sampleTelecom`; empty `.empty`; error (503); partial `.loadFailedOne`; slow; no permission (403, or `meFixtures.twoWorkspaces`); stale `.stale`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Create a workspace | Primary in the header, or the empty state's button | Opens B3 at `/org/{organisationId}/setup/workspace?from=workspaces` [06b · B3] | `workspaces.manage` (org) | none | B3 opens | Disabled with its reason when missing [06 §8] |
| Open settings | Tertiary small on a row | Opens `/w/{workspaceId}/settings/general` (J6) with a full page load | `settings.read` in that workspace | none | J6 opens | Disabled with its reason: not a member, "Add yourself to {workspace} to open its settings."; a member without it, the reason built from `required_roles` [06 §8] |
| Manage access | Tertiary small on a row | Opens I2 at `/org/{organisationId}/memberships?workspace={workspaceId}` | `members.manage` (org) | none | I2 opens, filtered to the workspace | Disabled with its reason when missing |
| Add me as its admin | Secondary small on a row whose `allowed_actions` holds `assign_me_admin` | 6.1 | `members.manage` (org) and `assign_me_admin` | none (approved, P74) | Toast "You're now the admin of {workspace}" with "Open settings"; the row loses "Not a member" and shows today's load | Alert toast "Couldn't make you the admin of {workspace}. The request timed out." with "Retry", the same key. 403: "You don't have access to change who runs {workspace}."; `/v1/me` refreshes. 409: status toast "You're already the admin of {workspace}. The list is up to date."; the row reloads. 429: "Too many requests. Try again in {seconds} seconds." |
| Show more | Tertiary small in the footer | Loads the next 50 with the cursor | as viewing | none | Rows join the end; focus stays on the button | An inline row "Couldn't load more workspaces." with "Retry" |
| Retry | "Retry" in the error state or the partial banner | Reads the list again | as viewing | none | The list fills | The error stays, with its reference |

While "Add me as its admin" runs, its button shows its loading form and the row's other buttons are disabled, so one click sends one request. A disabled action stays focusable (`aria-disabled`) and gives its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the list loads | Title "Workspaces". Line, operator: "Each workspace holds one network or business unit, with its own data, people and reports." MSP: "Each operator you serve has its own workspace, with its own data, people and reports." [B3 §8]. Button "Create a workspace". Caption "Workspaces in {organisation}". Headers "Workspace", "Region", "People", "Today's load", hidden "Actions". Rows: "North region" · "Sample Telecom" · "North" · "3 people" · "Analysed 06:38" · "Open settings", "Manage access"; "South region" with "Not a member" · "Sample Telecom" · "South" · "2 people" · a dash · "Open settings" (disabled), "Manage access", "Add me as its admin" | default |
| Today's load | per `load.state` | success with `circle-check` "Analysed {time}"; neutral with `clock` "Analysing"; critical with `circle-x` "Analysis failed"; critical with `circle-x` "Load failed"; warning with `triangle-alert` "{loaded} of {expected} files"; neutral with `clock` "No data yet today"; warning with `triangle-alert` "Last data {day}" (stale) [D1 §8]. Tooltip on each: "Data for {day} · times in {zone}" | `.analysing`, `.failed`, `.partial`, `.notArrived`, `.stale` |
| Not a member | `load_unavailable` is `not_member` | A dash, with the tooltip and hidden text "Only members see a workspace's load. Add yourself to see it." | default (South) |
| Partial data | at least one row's load could not be read | Warning Banner above the table: "**Today's load is missing for {count, plural, one {# workspace} other {# workspaces}}.** CellScribe couldn't read it; the rest of the list is up to date." with tertiary "Retry". The row's dash has the tooltip "Couldn't read today's load for {workspace}." | partial |
| No workspace admin | a row's `admin_count` is 0 | Warning Pill "No workspace admin" on the row. Warning Banner: "**{count, plural, one {# workspace has} other {# workspaces have}} no workspace admin.** Nobody can change {count, plural, one {its} other {their}} settings. Add yourself, or make someone its admin in Workspace access." | `.noAdmin` |
| Stale | a member workspace's data is older than 26 hours | Its warning Pill "Last data {day}" (above); nothing else on the page ages | stale |
| Loading | first load | The header stays; five 48-high rows in skeleton, in the table's columns; `aria-busy="true"` on the table | slow |
| Empty | the organisation has no workspace | In the table card [02 · P12]: "No workspaces yet" · "Create the first workspace for {organisation}." · small secondary "Create a workspace" | empty |
| Error | the list fails | In the table card: critical icon, "Couldn't load the workspaces" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry". The settings menu keeps working | error |
| Rate limited | 429 on the list | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| No permission | no `workspaces.read` (org), or 403 | Access denied (A8) in place, in its organisation form: "Opening Workspaces needs the Organisation admin role in {organisation}." when `required_roles` arrives, else its fallback [A8 §8] | no permission |
| Plan column off | `plans_and_licence` off for the organisation | The column is not drawn | `meFixtures.orgAdmin` at MVP |
| Success | a write finished | The toasts of section 7 | default, then "Add me as its admin" |
| Not applicable | Not enough data, Waiting for approval, Validation, Offline | I1 shows no analysis, approval or form; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- No overlay opens from I1. The frame's O1 to O4, and O14 at the root [C1]. With no membership, the workspace button opens O1's empty form [C1 §4.5].
- O4's help for this page (proposed): "Each workspace holds one network's data, people and reports. Only members see a workspace's data. Add yourself as its admin to open it."
- No email is sent from I1: B3 creates the workspace, and an admin assignment sends none.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with the content column beside it, 20 apart; every column in view at 1440 (864 wide); at 1280 (724) the Actions cell wraps its buttons onto two lines |
| Laptop, 1024 to 1279 | The icon rail, padding 24 [02 · DS4]; the settings column stays; at 1024 (652) the table scrolls sideways inside its frame, which is then focusable, `role="region"`, named "Workspaces" (as E7, D1-Q3) [05 §6.2] |
| Tablet, 768 to 1023 | The menu sheet; the settings menu becomes the full-width secondary Button "Workspaces" that opens the list in place, first in the order, with the content column under it [C1 §4.4]; the table scrolls in its frame; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. "Create a workspace" sits under the line at full width. Each row becomes a card [board tables]: the name (600) with its Pills, a Mist line "{operator} · {region} · {people}", the load Pill or its dash with the reason as a Mist line, then the actions at full width, "Add me as its admin" first |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

- Page change: the layout's fade with the 8 px rise at `--dur-panel`; reduced motion, the fade alone [C1 §11].
- The settings disclosure (below 1024) opens with a height and fade change over `--dur-menu`; reduced motion, no movement.
- A row that changes after "Add me as its admin" updates in place, without motion. The busy button spins its icon (`animate-spinner`), still under reduced motion. Toasts slide over `--dur-panel`; reduced motion, a fade. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Workspaces"; the document title is "Workspaces · CellScribe". The settings menu is `nav aria-label="Settings"` with `aria-current="page"` on "Workspaces" [C1 §12].
- The table has its caption, `th scope="col"`, and the People column right-aligned and tabular. Truncated names read in full; the tooltip opens on focus too.
- Names keep the visible label first [WCAG 2.5.3]: "Open settings for North region", "Manage access to North region", "Add me as its admin: South region" (the visible label "Add me as its admin" whole, first; corrected in batch 3.6). A disabled button keeps focus and exposes its reason through the tooltip and `aria-describedby`.
- Each Pill is an icon and a word; the load Pill's name carries its zone: "Analysed at 06:38, Asia/Riyadh time". A dash reads its reason, never silence.
- Live region: one polite `role="status"`: "{count} more workspaces loaded" after "Show more". Toasts use `role="status"`, failures `role="alert"`. After "Add me as its admin", focus stays on that row's "Open settings", now enabled.
- Keyboard order: the settings menu, the header button, the banner's "Retry", then each row's actions in order, "Show more". `--focus-ring` on every control; AA in both themes; the table frame turns solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each workspace shows its name, region, people and today's load, with the load time in that workspace's zone | "I1 lists the organisation's workspaces" |
| 2 | A workspace the admin is not a member of shows "Not a member", a dash with its reason in place of the load, and disabled "Open settings" with its reason; no load figure for it reaches the store | "I1 shows no load for a workspace the admin is not a member of" |
| 3 | Each load state shows its Pill, icon and word | "I1 shows a Pill for every load state" |
| 4 | "Add me as its admin" sends one request with an `Idempotency-Key`, refreshes `/v1/me`, and the row turns into a member row | Playwright: "I1 adds the admin to a workspace as its admin" |
| 5 | 403, 409 and 429 on that write give the copy of section 8; the row stays as it was after a failure | "I1 handles a failed admin assignment" |
| 6 | "Create a workspace" opens B3 with `?from=workspaces`; "Manage access" opens I2 filtered to the workspace | Playwright: "I1 opens create workspace and workspace access" |
| 7 | A workspace with no admin shows the warning Pill and the banner | "I1 flags a workspace with no admin" |
| 8 | One failed load shows the partial banner and its row's dash, while the other rows show | "I1 keeps the list when one load fails" |
| 9 | The Plan column shows only with `plans_and_licence` on | "I1 shows the plan column only in V1" |
| 10 | Empty, error, rate-limit and slow scenarios show their copy; without `workspaces.read` (org), A8 | "I1 shows its states" and Playwright "I1 shows Access denied without workspaces.read" |
| 11 | The organisation form of C1 shows, with "Workspaces" current in the settings menu, and the rail holds Settings only for `meFixtures.orgAdminNoMembership` | Playwright: "I1 sits in the organisation frame" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10; rows are cards at 390 | Playwright: "I1 at the test widths" |
| 13 | No serious or critical axe violation in both themes, default and no-admin | Playwright: "I1 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **I1-Q1 · P72:** I1 has no edit form. J6 changes the name, operator and region (workspace admin); the time zone stays the organisation admin's, read only for others.
- **I1-Q2 · P74:** I1 shows the operator's name under each workspace's name.
- **I1-Q3 · P74:** "Add me as its admin" needs no confirmation; it is recorded on both chains.

**Settled by ADR 0010 (20 Nov 2026):**

- **I1-Q4 · ADR 0010:** `members.manage` (org) on an organisation route, `assign_me_admin` per row in `allowed_actions`; self-elevation is audited and notifies the workspace's admins.
- **I1-Q5 · ADR 0010:** the counts come from one aggregate call of I2-Q3's definer function, never a fan-out; page size 50. A failed load still marks only its row, as the spec reads.

**Before the V1 build:**

- **I1-Q6 · The Plan column.** J18 holds one subscription per organisation, while the inventory puts a plan or licence on each workspace. (a) The organisation's plan on every row; (b) a plan per workspace, for MSPs that bill per operator; (c) whether the licence covers the workspace, for self-hosted installs. Recommendation: decide with J18 and J19 when V1 is planned.

**For a later step:**

- **I1-Q7 · Contract** (step 2.5): the list's path and fields, `load` shared with D1's read, the sort order, the admins route and its 409 problem type.

**Built in batch 3.6** (27 Nov 2026): Built in `features/workspaces` (`organisation-workspaces-*`). The assign button is named "Add me as its admin: {workspace}" (§12, label in name). "Add me as its admin" answers the fresh two-step check (P242, ADR 0010). The Plan column (V1) is not drawn.

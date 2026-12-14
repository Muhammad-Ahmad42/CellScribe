# I2 · Workspace access

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | I2 · Workspace access [INV · I2] |
| Route | `/org/[organisationId]/memberships`, route group `(app)`, inside the app frame (C1) in its organisation form: the last workspace's rail with Settings current, and the settings menu with "Workspace access" current (P53) [06b · I2; C1 §4.4, §4.5]. Query: `?workspace=<workspaceId>` shows one workspace (**inferred**: I1's "Manage access" opens it); absent, all workspaces |
| Release | MVP (no flag) [06b · I2] |
| Label | confirmed [INV · I2]. Every endpoint is **inferred** (I2-Q3, I2-Q5). The add form's place on the page is approved, P74 (I2-Q1) |
| Can see it | `members.manage` (org): Organisation admin [07b · 4]. The organisation admin manages members [02 · N13] |
| Can act on it | Add a person, change a role, remove access: `members.manage` (org); per row, `change_role` and `end` in `allowed_actions` decide (**inferred**) [F3]. Membership writes go only through definer functions, never a table write [0009 · C1b; 07b §3]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form, as B6 and J16 do [patterns · E7]: board `reference/extracted/boards/e7-approvals--waiting-for-others.html`, screenshots `reference/screenshots/e7-approvals--midnight--waiting-for-others.png` and `reference/screenshots/e7-approvals--daylight--waiting-for-others.png`. The add form is a Card of fields from the Inputs and Cards boards, as J16's code panel is [board inputs; board cards]. The page header is plain [patterns · Page header]. The settings menu is C1's `SettingsMenu` (C1 §4.4), not redrawn here. Rows become cards on phones [board tables].

## 3. Purpose, entry points and exits

Show who holds which role in which workspace of the organisation, and let the organisation admin add a person already in the organisation, change a role, or remove access after confirming [INV · I2].

- **Memberships.** A person holds one role in each workspace, one of seven values in `core.membership`; the eighth role, organisation admin, sits in `core.org_admin` and shows on J3 and J4, not here [04 §5; DID · Tenancy]. A person can hold different roles in different workspaces [INV · Roles].
- **Removing access** ends the membership (`ended_at`); it never deletes it, so names stay on approvals, the audit log and history, and an ended membership grants nothing [0009 · C5; 07b §2]. Roles are read on every request with no cache, so a change counts from the person's next request [0007 · B9]; their open pages get `membership.changed` and refresh `/v1/me` [06 §6.5; 07 §8].
- **Tenancy.** The admin may not be a member of every workspace listed. They see its people and roles here and nothing of its data [0009 · C4]. Each write is a cross-scope action, recorded on the workspace's chain with a reference from the organisation's [0009 · C7].
- **Emails** show here because this is member administration; every other page shows names only [0009 · C5].
- **New people** are invited from Users (J3) through O12; an invitation becomes a membership when it is accepted [A2; 07b · core.invitation]. Integration keys are not people: they live under Integrations, V1 [INV · Roles].
- **Entry points.** The settings menu's "Organisation" group; I1's "Manage access", with `?workspace=` [06b · I2]; the address typed.
- **Exits.** "Invite them from Users" opens J3; the settings menu.

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the menu first, then a content column holding the header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Workspace access" first.

1. **Settings menu**: the `SettingsMenu` column (240, from 1024) at the start; below 1024 the `disclosure` variant above the content column.
2. **Content column**, `grow min-w-0`, a stack with gap 20 (`gap-page-region`); it takes the rest of main with no narrower cap: 864 wide at 1440 (as I1).
3. **Page header**, plain, first in the content column: the title and a Mist line; the primary "Add a person" at the end.
4. **Add form** (only while open): a Card, padding 18 × 20, gap 14: a banner slot; three Fields stacked 16 apart, as B3's form, each control 40 high: "Person" (a Select with typeahead), "Workspace" (Select), "Role" (Select, its options from the chosen workspace); a Mist line with a link; then a row with the primary "Add to workspace" and the tertiary "Cancel".
5. **Filter row**: the Select "Workspace" ("All workspaces", then each one) at the start, sized to its content (no new value); at the end, the Mist 12/16 hint "Times in {zone} · UTC{offset}", as F7 writes it.
6. **Banner slot**: the changed-since banner (section 8).
7. **Table**, in a card frame with a sticky header and a `VisuallyHidden` caption. Columns: **Person** (the name at 500, truncated with a tooltip, " · you" in Mist on the signed-in admin's own rows; the email under it in Mist 13/20); **Workspace**; **Role** (display text; in edit mode a Select, then primary small "Save role" and tertiary small "Cancel"); **Since** (tabular); **Actions** (`VisuallyHidden` header): tertiary small "Change role", danger-quiet small "Remove access". Rows ordered by workspace, then name (the API's order, proposed). A footer row with "Show more".

## 5. Components

- Kit [components; 05 §10]: `PageHeader`, `SettingsMenu` (C1), `Card`, `Field`, `Select` (with typeahead, as B3), `Table`, `Pill`, `Button` (primary; primary small; tertiary small; danger-quiet small), `Banner` (warning, critical), `Tooltip`, `Toast`, `Link`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate` [06 §6.4, §8]. O13 has its own spec. No new component.
- Code home, feature `workspaces` [06 §2.2]: `components/workspace-access-page.tsx`, `membership-table.tsx`, `membership-row.tsx`, `role-cell.tsx`, `add-member-form.tsx`, `workspace-filter.tsx`; `schemas/add-member-schema.ts`; `services/memberships-service.ts` (`.mock.ts`, `.http.ts`: `list`, `options`, `candidates`, `add`, `changeRole`, `end`); `store/memberships-store.ts` in the organisation layout's registry [06 §6.3]; `hooks/use-memberships.ts`; `lib/memberships-query.ts` (nuqs). Copy namespace `workspaces`.

## 6. Data

Dates show as "18 Nov 2026" in the last workspace's zone, named in the hint (C1 §4.5; as J17-Q6 recommends); with no membership, in UTC, named.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Memberships | page of current memberships | — | rows in the API's order; 50 a page [DID · Conventions] | `GET /v1/organisations/{organisationId}/memberships?workspace=&limit=50&cursor=` → `data[]`, `next_cursor` (**inferred**; I2-Q3) | `features/workspaces/mocks/memberships.fixtures.ts` · `membershipsFixtures.sampleTelecom` (five rows, below); `.long` (60, faker on the fixed seed); `.empty` |
| `id` | uuid | — | the row's key | `data[].id` | every row |
| `user` | `{ id, display_name, email }` | — | name at 500; email in Mist; " · you" when `id` is the signed-in user's (an ID, not a role) | `data[].user` | below |
| `workspace` | `{ id, name }` | — | as given | `data[].workspace` | "North region", "South region" |
| `role` | `{ key, label }` | — | `label` shown as given; `key` sent back on change; never compared [0009 · C13] | `data[].role` | Workspace admin, Manager, Viewer |
| `started_at` | RFC 3339, UTC | — | "18 Nov 2026" | `data[].started_at` (**inferred**) | below |
| `version` | string | — | `If-Match` on a role change [0007 · B8] | `data[].version` (**inferred**; I2-Q5) | "1" |
| `allowed_actions` | array of `change_role`, `end`, each with a reason when absent | — | `ActionButton`'s disabled form | `data[].allowed_actions` [F3] | both on every row except South region's only admin (I2-Q4) |
| Form options | `{ workspaces: [{ id, name, role_options: [{ key, label }] }] }` | — | the Workspace and Role selects; Field engineer only where `field` is on (B6-Q6, settled), so the API filters, since a non-member's workspace flags are not in `/v1/me` [0009 · C6] | `GET /v1/organisations/{organisationId}/memberships/options` (**inferred**) | `membershipOptionsFixtures.sampleTelecom` (both workspaces: Workspace admin, Manager, Reviewer, Engineer, Care agent, Viewer); `.fieldOn` adds Field engineer |
| Candidates | `[{ id, display_name, email }]` | — | the Person select: people in the organisation who are active and hold no current role in the chosen workspace | `GET /v1/organisations/{organisationId}/memberships/candidates?workspace=&q=&limit=20` (**inferred**) | `candidatesFixtures.southRegion` (Layla Haddad, Bilal Ahmed); `.none` |
| Session | user ID; the organisation's capabilities; the last workspace's zone; `users.manage` (org) for the link | — | gates; dates | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdmin` (I1), `.orgAdminNoMembership`, `.twoWorkspaces` (A8) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.contentChanged` (412, E7's), and new `.membershipExists` (409), `.lastWorkspaceAdmin` (409) |

`membershipsFixtures.sampleTelecom`: North region: Bilal Ahmed (`bilal.ahmed@example.com`), Manager, since 18 Nov 2026 (B6's joined invitation); Layla Haddad (`layla.haddad@example.com`), Workspace admin, since 2 Nov 2026, the signed-in admin; Muhammad Aziz (`muhammad.aziz@example.com`), Manager, since 3 Nov 2026. South region: Muhammad Aziz, Viewer, since 10 Nov 2026 [C1 §6]; a person from faker on the fixed seed, Workspace admin, since 9 Nov 2026, its only admin (`.lastAdmin` reasons on both actions).

**6.1 Writes** (all **inferred**; I2-Q5). Each runs `core.change_membership` after the API checks `core.is_org_admin` [07b §3; 07 §5, step 5], writes the event on the workspace's chain with a reference from the organisation's [0009 · C7], and an outbox `membership.changed` on that workspace [07 §8].
- **Add:** `POST /v1/organisations/{organisationId}/memberships` with `{ workspace_id, user_id, role }` and an `Idempotency-Key` made once per click [06 §6.4] → 201 with the membership. The API checks that the person is active in the organisation and the role is one of the workspace's options. 409 `/problems/membership-exists`; 422 with `errors[]` for a role not offered.
- **Change role:** `PATCH …/memberships/{membershipId}` with `{ role }` and `If-Match` [0007 · B8] → 200. 412 when the row changed; 409 `/problems/last-workspace-admin` (I2-Q4).
- **Remove access:** `POST …/memberships/{membershipId}/end` with an `Idempotency-Key` → 200 with `ended_at`. In the same transaction the API revokes the person's phones in this workspace (FA-10). 404 when it had already ended; 409 as above. The last workspace admin answers 409 `/problems/last-workspace-admin`, checked inside the definer function with a lock on the workspace row (ADR 0010 · I2-Q4).
- **Mocks** change the in-memory list, and when the change is the signed-in admin's own row the session mock refreshes `/v1/me` [06 §7]. Scenarios: default; empty; error (503); slow; no permission (403). Partial and stale return the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Add a person | Primary in the header, or the empty state's button | Opens the add form above the list; focus to "Person". With `?workspace=`, "Workspace" starts as that one | `members.manage` (org) | none | The form shows | Disabled with its reason when missing |
| Add to workspace | Primary in the form, or Enter | Zod check, then 6.1 Add | `members.manage` (org) | none | Toast "{name} added to {workspace} as {role}"; the form closes; the row joins the list; focus moves to its name | Section 8: under the fields, or the form's critical banner; the choices are kept |
| Cancel | Tertiary in the form | Closes the form | — | the unsaved-changes guard when a field changed [06 §10] | Focus returns to "Add a person" | — |
| Invite them from Users | The link in the form | Opens J3 | `users.manage` (org) | the same guard | J3 opens | Hidden without `users.manage` |
| Filter by workspace | The "Workspace" select above the table | Sets `?workspace=`, replacing the history entry (as E7's tabs) | as viewing | none | The list narrows; the count is announced | An unknown ID falls back to "All workspaces" |
| Change role | Tertiary small on a row | The Role cell becomes a Select with "Save role" and "Cancel"; focus to the Select | `change_role` | none | — | Disabled with its reason |
| Save role | Primary small in the Role cell | 6.1 Change role | `change_role` | none: nothing is lost, and the role can be changed back | Toast "{name} is now {role} in {workspace}"; the cell returns to text; focus to "Change role" | Section 8 |
| Remove access | Danger-quiet small on a row | O13 (section 9), then 6.1 Remove; the row leaves | `end` | O13, short form | Toast "Access removed · {name} from {workspace}" | Section 8; the row stays |
| Show more | Tertiary small in the footer | The next 50 with the cursor | as viewing | none | Rows join the end; focus stays | Inline row "Couldn't load more people." with "Retry" |
| Retry | An error state's "Retry" | Reads that part again | as viewing | none | The part fills | The error stays, with its reference |

A busy button shows its loading form and the row's or form's other buttons are disabled, so one click sends one request. A disabled action stays focusable (`aria-disabled`) with its reason on hover and focus [06 §8]. One row is in edit mode at a time; opening another cancels the first.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the list loads | Title "Workspace access". Line "Who holds which role in each workspace of {organisation}." Button "Add a person". Filter label "Workspace", first option "All workspaces". Hint "Times in Asia/Riyadh · UTC+03:00". Caption "Roles in {organisation}'s workspaces". Headers "Person", "Workspace", "Role", "Since", hidden "Actions". Row buttons "Change role", "Remove access", "Save role", "Cancel". Own rows: "Layla Haddad · you" | default |
| Filtered | `?workspace=` set | Caption "Roles in {workspace}"; the rest as Default | `?workspace=` South region |
| Add form | the form is open | Labels "Person", "Workspace", "Role"; placeholders "Find a person", "Choose a workspace", "Choose a role". Line "Someone new? Invite them from Users." with "Invite them from Users" as the link. Buttons "Add to workspace", "Cancel" | default, then "Add a person" |
| No one to add | `candidates` is empty | In the Person list: "Everyone in {organisation} already has a role in {workspace}." | `candidatesFixtures.none` |
| Validation | Zod, a 409 or a 422 | Person: "Choose a person." Workspace: "Choose a workspace." Role: "Choose a role." 409 under Person: "{name} already has a role in {workspace}. Change it in the list instead." 422 under Role: "Choose one of the roles listed." Focus moves to the first message; the choices stay [06 §10] | `problemFixtures.membershipExists` |
| Working | a write runs | The button keeps its label and shows its loading form; a status region says "Adding {name}", "Changing the role" or "Removing access" | slow, then a write |
| Loading | first load | The filter row, then five 56-high rows in skeleton (two lines in Person); `aria-busy="true"` on the table | slow |
| Empty | nobody holds a role | In the table card: "No one has access yet" · "Add a person who is already in {organisation}, or invite someone new from Users." · small secondary "Add a person" | empty |
| Empty, filtered | the workspace has nobody | "No one has access to {workspace}" · the same line · small secondary "Add a person" and tertiary "Show all workspaces" | `.empty` with `?workspace=` |
| Error | the list fails | In the table card: critical icon, "Couldn't load workspace access" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" | error |
| Error, form options | the options or candidates fail | In the form's banner slot, critical: "Couldn't load the choices. The request timed out. Nothing was lost." with "Retry" | error for one part |
| Rate limited | 429 | On the list, as Error with "Too many requests. Try again in {seconds} seconds."; on a write, an alert toast with the same line | `problemFixtures.rateLimited` |
| Write failed | 5xx or a time-out on a write | Add: critical banner in the form, "Couldn't add {name}. Your choices are kept. Try again."; the retry reuses the key. Change: alert toast "Couldn't change the role. The request timed out." with "Retry". Remove: "Couldn't remove access. The request timed out." with "Retry". 403: "You don't have access to change workspace roles."; `/v1/me` refreshes | error, then a write |
| Changed since | 412 on a role change | Warning Banner above the table: "**This access changed since you opened the page.** The list shows the latest; check it before you change it." The list reloads | `problemFixtures.contentChanged` |
| Last workspace admin | `allowed_actions` lacks `change_role` or `end` for the only admin, or a 409 (I2-Q4) | The buttons disabled with the API's reason, such as "Every workspace keeps a workspace admin. Make someone else its admin first."; after a 409, an alert toast with that reason | `.lastAdmin`, `problemFixtures.lastWorkspaceAdmin` |
| Already ended | 404 on Remove | Status toast "That access had already ended. The list is up to date."; the list reloads | `problemFixtures.notFound` |
| No permission | no `members.manage` (org), or 403 on the list | Access denied (A8) in place, in its organisation form [A8 §8] | no permission |
| Success | a write finished | The toasts of section 7 | default, then a write |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Offline | No figures, no data age, no approval; offline is the field app's [06 §9] | partial and stale behave as default |

## 9. Overlays and emails

- **O13 Confirm destructive action**, short form, opens from "Remove access" [INV · O13; 06b · O13]. The short form fits: adding the person again gives the access back, so nothing is lost for good, and O13 asks for the typed name only for what cannot be undone [INV · O13] (inferred). Passed:
  - title "Remove {name} from {workspace}?";
  - body "{name} loses access to {workspace} at once: its data, approvals and reports. Their name stays on notes, approvals and the audit log. To give access back, add them again.";
  - on the admin's own row, the body "You lose access to {workspace} at once. As an organisation admin you can add yourself again from Workspaces.";
  - when the person has phones enrolled in this workspace, a paragraph and a list from the API (FA-10): "{count, plural, one {# phone is} other {# phones are}} removed from the field app now. The data on {count, plural, one {it} other {them}} is deleted the next time {count, plural, one {it connects} other {they connect}}." Each phone is a line: "{model} · last synced {date} · {time}", or "{model} · never synced". A role change never removes a phone;
  - buttons "Keep access" and "Remove access".
  On confirm the page sends 6.1 Remove; on cancel, focus returns to "Remove access".
- The frame's O1 to O4, and O14 at the root [C1]. O4's help (proposed): "Each person holds one role in each workspace. Add someone already in your organisation here; invite someone new from Users."
- No email: adding, changing or removing a role sends none. New people get M1 from J3 and O12 [INV · M1].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with the content column beside it, 20 apart; 864 wide at 1440 and 724 at 1280; every column in view |
| Laptop, 1024 to 1279 | The icon rail, padding 24; the settings menu stays at the start; at 1024 (652) the table scrolls sideways in its frame, then focusable, `role="region"`, named "Workspace access" [05 §6.2] |
| Tablet, 768 to 1023 | The menu sheet; the settings menu is the full-width Button "Workspace access", first in the order, with the content column under it [C1 §4.4]; the table scrolls in its frame; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. "Add a person" sits under the line at full width; the filter Select takes the full width; the hint goes under it. Each row becomes a card [board tables]: the name (600) and " · you", the email (wraps anywhere), a Mist line "{role} in {workspace} · since {date}", then "Change role" and "Remove access" at full width. In edit mode the Select, "Save role" and "Cancel" stack |

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

- Page change: the layout's fade with the 8 px rise; reduced motion, the fade alone [C1 §11].
- The add form and the banners open with a height and fade change over `--dur-menu`; reduced motion, no movement. The Select lists fade over `--dur-menu`; reduced motion, instant.
- A new row appears and a removed row leaves at once, without motion. Busy buttons spin their icon, still under reduced motion. O13 uses the dialog preset (scale 0.98 to 1 and a fade over the scrim); reduced motion, a fade. Toasts slide over `--dur-panel`; reduced motion, a fade. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Workspace access"; document title "Workspace access · CellScribe". The settings menu is `nav aria-label="Settings"` with `aria-current="page"`.
- The add form is a `form` labelled "Add a person"; each Select has its visible label, errors through `aria-invalid` and `aria-describedby`. The Person select is a combobox with typeahead; its empty list text is read.
- The table: caption, `th scope="col"`, the Since column tabular. Names keep the visible label first [WCAG 2.5.3]: "Change role for Muhammad Aziz in North region", "Remove access for Muhammad Aziz from North region"; in edit mode the Select is named "Role for Muhammad Aziz in North region".
- After a save, focus returns to "Change role"; after a removal, to the next row's "Change role", else the previous one's, else the table's caption heading; after an add, to the new row's name.
- Live region: one polite `role="status"`: "{count, plural, one {# person} other {# people}} with access" after a filter, and "{count} more people loaded". Toasts use `role="status"`, failures `role="alert"`; the changed-since banner is `role="status"`.
- `--focus-ring` on every control; AA in both themes; the form Card and the table frame turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each current membership shows the person's name and email, the workspace, the role as display text and the date it started | "I2 lists who holds which role in each workspace" |
| 2 | `?workspace=` shows one workspace, from a shared link or I1; an unknown ID shows all | "I2 keeps the workspace filter in the URL" |
| 3 | Add sends one request with an `Idempotency-Key`; the toast shows; the row appears; a 409 puts its message under Person and keeps the choices | Playwright: "I2 adds a person to a workspace" |
| 4 | The Role select offers only the workspace's `role_options`; Field engineer shows only with `.fieldOn` | "I2 offers the roles the API lists" |
| 5 | Save role sends `If-Match`; a 412 shows the changed-since banner and reloads | "I2 changes a role and handles a conflict" |
| 6 | Remove access opens O13's short form and sends nothing until it confirms; on confirm the row leaves; cancel returns focus | Playwright: "I2 removes access after confirming" |
| 7 | The only admin's buttons are disabled with the API's reason; a 409 shows the reason in a toast | "I2 keeps a workspace's last admin" |
| 8 | The admin's own row shows " · you" and the O13 body for yourself; after removing it, `/v1/me` refreshes | "I2 warns before you remove your own access" |
| 9 | Without `members.manage` (org), A8; empty, error and rate-limit states show their copy | "I2 shows its states" and Playwright "I2 shows Access denied without members.manage" |
| 10 | Role text is shown and never compared: an unknown role label shows as given | "I2 shows roles as display text" |
| 11 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10; rows are cards at 390 | Playwright: "I2 at the test widths" |
| 12 | No serious or critical axe violation in both themes, with the form open and with O13 open | Playwright: "I2 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **I2-Q1 · P74:** a form on the page adds people already in the organisation; new people go to J3. No new overlay.
- **I2-Q2 · P74:** the page lists current access only; ended memberships stay in the audit log (J14). Adding a person whose membership in the workspace ended reopens the same membership row with the same `id`, while they are active in the organisation and not deactivated (batch 5.8, decision 2 (b)); the candidates list includes them.

**Settled by ADR 0010 (20 Nov 2026):**

- **I2-Q3 · ADR 0010:** (a) with a counts variant; the function is owned by `cs_definer` with a fixed search path, checks the organisation role first and returns a fixed, minimal shape; a non-admin gets an error, not zero rows.
- **I2-Q4 · ADR 0010:** (a); 409 for the last workspace admin, checked inside the definer function with a lock on the workspace row.

**For a later step:**

- **I2-Q5 · Contract** (step 2.5): the paths and fields above; a `version` on `core.membership` for `If-Match` (07b §2 adds only `ended_at`); the problem types `membership-exists` and `last-workspace-admin`; `membership.changed` reaching the person concerned; and `?workspace=` in 06b's I2 row.

**Built in batch 3.6** (27 Nov 2026): Built in `features/workspaces` (`workspace-access-*`, `memberships-*`). Person is the kit Select with type-to-select. Add, change role and end access answer the fresh two-step check with the shared banner (P242, ADR 0010).

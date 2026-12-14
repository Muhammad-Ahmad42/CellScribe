# J3 · Users

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J3 · Users [INV · J3] |
| Route | `/org/[organisationId]/users`, route group `(app)`, inside the app frame (C1) in its organisation form: the last workspace's rail with Settings current, and the settings menu with "Users" current (P53) [06b · J3; C1 §4.4, §4.5]. Query: `?tab=invitations` (absent: People), approved, P74 (J3-Q1) |
| Release | MVP (no flag) [06b · J3] |
| Label | confirmed [INV · J3]. Every endpoint is **inferred** (J3-Q6, J3-Q7). The two tabs, withdrawing an invitation and turning an account back on are approved, P74 (J3-Q1, J3-Q3, J3-Q4). Organisation admins are added by the CellScribe team in the MVP and in J3 from V1: approved, P75 (J3-Q2) |
| Can see it | `users.manage` (org): Organisation admin [07b · 4; 06b · J3]. The organisation admin manages members [02 · N13] |
| Can act on it | Invite (O12), resend, withdraw, deactivate, reactivate: `users.manage` (org) [07b · 4]. Per item, `allowed_actions` decides: `resend` and `withdraw` on an invitation, `deactivate` or `reactivate` on a person (**inferred**) [F3]; the API refuses your own account and, in the MVP, an organisation admin's (J3-Q2). The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals": the tabs with counts, then a table in each panel, as E7's "Waiting for others" and "Decided today" draw them, and as B6 does [patterns · E7]. Boards `reference/extracted/boards/e7-approvals--waiting-for-others.html` and `e7-approvals--decided-today.html`; screenshots `reference/screenshots/e7-approvals--midnight--waiting-for-others.png`, `e7-approvals--daylight--waiting-for-others.png`, `e7-approvals--midnight--decided-today.png` and `e7-approvals--daylight--decided-today.png`. The invitation pills are B6's [B6 §8]. The settings menu is C1's `SettingsMenu` (C1 §4.4), not redrawn here. Rows become cards on phones [board tables].

## 3. Purpose, entry points and exits

Show everyone in the organisation, the workspaces they work in with their role in each, and every invitation's state, so the organisation admin can invite people, resend an invitation and deactivate an account [INV · J3].

- **Who is listed.** People with a current membership in one of the organisation's workspaces, its organisation admins, people deactivated here, and people with no current membership, shown with no workspaces (**inferred** from 0007 · B3, where a user is visible to admins of an organisation they share; J3-Q6, J3-Q6a settled in batch 5.8). Deactivating a workspace's last admin answers 409 `/problems/last-workspace-admin` (P280).
- **Invitations.** One per workspace, as `core.invitation` holds: workspace, email, role, who invited, the time sent (`created_at`), expiry, acceptance and withdrawal [07b §1; A2-Q5, B6-Q5, settled]. An invitation lasts 7 days (P45). M1 carries its link to A2, where accepting creates the membership [INV · M1, A2; 0009 · C4]. O12 offers the seven workspace roles, Field engineer only with `field` on; never organisation admin, since an invitation names a workspace role (B6-Q6, settled).
- **Organisation admins.** The first is invited by the CellScribe team when the organisation is provisioned, and a second is added the same way, through `cs_operator`, in the MVP (P30, P51). J3 shows them and offers no way to add, remove or deactivate one (J3-Q2; backlog B27).
- **Deactivation.** The person loses access to every workspace of the organisation. When they belong to no other organisation they can no longer sign in: after the right password, A1 sends them to A7, "This account is disabled" (P45; A7 §8), as J3-Q5 (c) recommends. Memberships are ended, never deleted, so their name stays on approvals, notes and the audit log through C5's names of current and past members [0009 · C5].
- **Emails** show here and on I2 only, as member administration; every other page shows names only [0009 · C5].
- Integration keys are not people: they live under Integrations, V1 [INV · Roles].
- **Entry points.** The settings menu's "Organisation" group; B6's "Open users" [B6 §7]; I2's "Invite them from Users"; the address typed.
- **Exits.** O12 over the page; the settings menu.

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the menu first, then a content column holding the header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Users" first.

1. **Settings menu**: the `SettingsMenu` column (240, from 1024) at the start; below 1024 the `disclosure` variant above the content column.
2. **Content column**, `grow min-w-0`, a stack with gap 20 (`gap-page-region`); it takes the rest of main with no narrower cap: 864 wide at 1440 (as I1).
3. **Page header**, plain, first in the content column: the title and a Mist line; the primary "Invite people" at the end.
4. **Tabs**, 40 high on a hairline: "People · {n}" and "Invitations · {n}" [patterns · E7]. Under them, the Mist 12/16 hint "Times in {zone} · UTC{offset}", as F7 writes it.
5. **People panel**: a table in a card frame, sticky header, `VisuallyHidden` caption. Columns: **Person** (the name at 500, truncated with a tooltip, " · you" in Mist on the signed-in admin's row; the email under it in Mist 13/20); **Workspaces and roles** (a neutral small Pill "Organisation admin" first where it applies, then one line per membership, "{workspace} · {role}", or "No workspace" in Mist); **State** (the Pill; under "Deactivated", a Mist line with who and when); **Actions** (`VisuallyHidden` header): danger-quiet small "Deactivate" on an active person, tertiary small "Reactivate" on a deactivated one. Rows by name (the API's order, proposed).
6. **Invitations panel**: the same frame. Columns: **Email** (500, truncated with a tooltip); **Workspace**; **Role**; **Invited by**; **State** (B6's Pills); **Date** (tabular); **Actions**: tertiary small "Resend" and "Withdraw". Newest first (the API's order, proposed).
7. Each panel ends in a footer row with "Show more" while `next_cursor` holds.

## 5. Components

- Kit [components; 05 §10]: `PageHeader`, `SettingsMenu` (C1), `Tabs`, `Card`, `Table`, `Pill` (success, neutral, warning, outline; `sm`), `Button` (primary; tertiary small; danger-quiet small), `Tooltip`, `Toast`, `Banner`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate` [06 §6.4, §8]. O12 and O13 have their own specs. No new component.
- Code home, feature `admin`, beside B6 and O12 [06 §2.2]: `components/users-page.tsx`, `users-tabs.tsx`, `people-table.tsx`, `person-memberships-cell.tsx`, `organisation-invitations-table.tsx`; `invitation-state-pill.tsx`, which B6's table uses too (one feature, so no move is needed); `services/users-service.ts` (`.mock.ts`, `.http.ts`: `list`, `deactivate`) and B6's `services/invitations-service.ts`, which gains `listForOrganisation` and `resend`; `store/users-store.ts` and `store/organisation-invitations-store.ts` in the organisation layout's registry [06 §6.3]; `hooks/use-users.ts`, `use-organisation-invitations.ts`; `lib/users-query.ts` (nuqs). Copy namespace `admin`.

## 6. Data

Dates show as "18 Nov 2026" in the last workspace's zone, named in the hint (C1 §4.5; as J17-Q6 recommends); with no membership, in UTC, named.

**6.1 People**

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| People | page of people | — | rows in the API's order; 50 a page [DID · Conventions] | `GET /v1/organisations/{organisationId}/users?limit=50&cursor=` → `data[]`, `next_cursor`, `total` (**inferred**: 04 names `GET /members` under a workspace path, which a non-member admin cannot call [04 §4; 07 §5, step 4]) | `features/admin/mocks/users.fixtures.ts` · `usersFixtures.sampleTelecom` (four, below); `.allStates`; `.long` (60, faker on the fixed seed [06 §7]) |
| `id`, `display_name`, `email` | uuid; strings | — | name at 500; email in Mist; " · you" when `id` is the signed-in user's (an ID, not a role) | `data[]` [04b · core.app_user] | below |
| `is_org_admin` | boolean | — | the "Organisation admin" Pill: a flag from the API, as `/v1/me`'s `is_admin`, never a role comparison | `data[].is_org_admin` (**inferred**; `core.org_admin` [04b]) | Layla Haddad |
| `memberships` | array `{ workspace_id, workspace_name, role }`, current only | — | "{workspace} · {role}", the role as display text [0009 · C13] | `data[].memberships` (**inferred**; I2-Q3) | below |
| `state` | `active`, `deactivated` | — | the Pill | `data[].state` (**inferred**) | `active`; `.allStates` adds one `deactivated` |
| `deactivated_at`, `deactivated_by` | RFC 3339; `{ id, display_name }` | — | "Deactivated 19 Nov 2026 by Layla Haddad" | `data[]` (**inferred**) | `.allStates` |
| `allowed_actions` | array of `deactivate` or `reactivate`, with a reason when absent | — | `ActionButton`'s disabled form | `data[].allowed_actions` [F3] | `deactivate` absent on Layla Haddad's own row and on organisation admins (J3-Q2); `reactivate` on the deactivated person of `.allStates` |

`usersFixtures.sampleTelecom`, by name: Bilal Ahmed (`bilal.ahmed@example.com`), North region · Manager; Layla Haddad (`layla.haddad@example.com`), the signed-in admin, Organisation admin and North region · Workspace admin; Muhammad Aziz (`muhammad.aziz@example.com`), North region · Manager and South region · Viewer [C1 §6]; South region's Workspace admin from faker on the fixed seed (I2's). `.allStates` adds a deactivated person and a person with no workspace, both from faker.

**6.2 Invitations**

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Invitations | page of invitations | — | newest first; 50 a page | `GET /v1/organisations/{organisationId}/invitations?limit=50&cursor=` → `data[]`, `next_cursor`, `total` (**inferred**; B6 reads one workspace's) | `features/admin/mocks/invitations.fixtures.ts` · `invitationsOrganisation` (four, below); B6's `invitationsAllStates`; `.long` (60) |
| `email` | string | — | 500, truncated with a tooltip; wraps anywhere on phones | `data[].email` [07b §1] | below |
| `workspace_name`, `role` | strings | — | as given; the role never compared | `data[]` | below |
| `invited_by` | `{ id, display_name }` | — | the name | `data[].invited_by` [07b §1: `invited_by`] | "Layla Haddad" |
| `state` | `waiting`, `joined`, `expired`, `withdrawn`, computed by the API from the dates [07b §1] | — | B6's Pills | `data[].state` | below |
| `created_at`, `expires_at`, `accepted_at`, `revoked_at` | RFC 3339, UTC | — | "Sent 18 Nov · expires 25 Nov"; "Expired 15 Nov"; "Joined 18 Nov 2026 · 11:20"; "Withdrawn 18 Nov 2026" | `data[]` [07b §1; P45] | below |
| `allowed_actions` | array of `resend` and `withdraw` (approved, P74), each with a reason when absent | — | shows "Resend" on waiting and expired invitations, "Withdraw" on waiting ones | `data[].allowed_actions` (**inferred**) [F3] | `resend` and `withdraw` on the two waiting rows |

`invitationsOrganisation`, newest first, all sent by Layla Haddad: `sara.nasser@example.com`, North region, Engineer, waiting, sent 18 Nov, expires 25 Nov (A2's and B6's); `omer.farooq@example.com`, North region, Reviewer, waiting, the same dates (B6's); `bilal.ahmed@example.com`, North region, Manager, joined 18 Nov 2026 · 11:20 (B6's); `muhammad.aziz@example.com`, South region, Viewer, joined 10 Nov 2026 (A2's existing account).

**6.3 Session, errors and writes**

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Session | user ID; the organisation's name and capabilities; the last workspace's zone | — | gates; " · you"; the hint | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdmin` (I1), `.orgAdminNoMembership`, `.twoWorkspaces` (A8) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, and new `.invitationNotOpen` (409), `.alreadyDeactivated` (409), `.alreadyActive` (409) |

Writes (all **inferred**; J3-Q7). Each carries an `Idempotency-Key` made once per click [06 §6.4]:
- **Resend:** `POST /v1/organisations/{organisationId}/invitations/{invitationId}/resend` → 200 with the invitation, its new expiry 7 days on (P45). The API keeps only a token's hash [07b §1; A2 §6], so a resend makes a new token and the earlier link stops working; M1 goes again. The event goes on the workspace's chain with a reference from the organisation's [0009 · C7]. 409 `/problems/invitation-not-open` for a joined or withdrawn one. Resends count against the rate limits, so nobody can flood an inbox [07 §5].
- **Deactivate:** `POST /v1/organisations/{organisationId}/users/{userId}/deactivate` → 200 with the person, now `deactivated`. Its effects are J3-Q5's, answer (c) (ADR 0010): the database mark per user and organisation is the authority; the Keycloak switch is a retried job; the mark records whether it turned the account off. In the same transaction the API revokes the person's phones in the organisation (FA-10). 409 `/problems/already-deactivated`.
- **Reactivate** (approved, P74): `POST /v1/organisations/{organisationId}/users/{userId}/reactivate` → 200 with the person, now `active`. The ended memberships do not come back, and nor do the revoked phones (they enrol again); access is given again on I2. "Reactivate" restores only what deactivation turned off in Keycloak; another organisation's invitation turns the account back on (ADR 0010 · J3-Q5). The event goes on the organisation's chain [0009 · C7]. 409 `/problems/already-active`.
- **Withdraw** (approved, P74): `POST /v1/organisations/{organisationId}/invitations/{invitationId}/withdraw` → 200 with the invitation, now `withdrawn` (`revoked_at`). 409 `/problems/invitation-not-open`.
- **Invite:** O12 sends one invitation for each workspace chosen [O12; A2-Q5].
- **Mocks** change the in-memory lists: a resend moves the dates, a deactivation sets the state and drops the person's memberships from I2's list too, and O12's sends join the Invitations list first [06 §7]. Scenarios: default; empty (`invitationsEmpty` on Invitations); error (503); slow; no permission (403). Partial and stale return the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Switch tab | A tab; arrow keys move between tabs | Shows the panel; sets `?tab=`, replacing the history entry (as E7) | `users.manage` (org) | none | The panel shows | Its own error state |
| Invite people | Primary in the header, or the empty state's button | Opens O12 with one empty row and no workspace chosen (inferred: an organisation page has no current workspace) [06b · O12]. After O12 sends, the Invitations tab opens and reloads, the new rows first | `users.manage` (org) | none: O12 is the form, and an invitation is not an external send | O12's toast (B6 §7) | O12's own messages |
| Resend | Tertiary small on a waiting or expired invitation | Section 6.3 | `resend` | none | Toast "Invitation sent again · {email}"; the row shows its new dates and "Waiting to join" | Alert toast "Couldn't resend the invitation. The request timed out." with "Retry", the same key. 409: status toast "This invitation is no longer open. The list is up to date."; the list reloads. 429: "Too many requests. Try again in {seconds} seconds." 403: "You don't have access to manage users."; `/v1/me` refreshes |
| Withdraw (approved, P74) | Tertiary small on a waiting invitation | O13, short form; then section 6.3 Withdraw; the link stops working | `withdraw` | O13, short form | Toast "Invitation withdrawn · {email}" | As Resend, with "withdraw" |
| Deactivate | Danger-quiet small on a person | O13, short form (section 9); then section 6.3 | `deactivate` | O13, short form: Reactivate undoes it (P74) | Toast "Account deactivated · {name}"; the row shows "Deactivated" and the line under it | Alert toast "Couldn't deactivate {name}. The request timed out." with "Retry", the same key. 409: status toast "{name} is already deactivated. The list is up to date." 403 as Resend. The row stays |
| Reactivate (approved, P74) | Tertiary small on a deactivated person | Section 6.3 Reactivate; the row turns active, with no workspace until I2 gives access | `reactivate` | none: nothing is lost, and the person can be deactivated again | Toast "Account turned on · {name}. Give them access in Workspace access." with the link "Open Workspace access" | Alert toast "Couldn't turn on {name}'s account. The request timed out." with "Retry", the same key. 409: status toast "{name} is already active. The list is up to date." 403 as Resend. The row stays |
| Show more | Tertiary small in a panel's footer | The next 50 with the cursor | as viewing | none | Rows join the end; focus stays | Inline row "Couldn't load more people." or "Couldn't load more invitations." with "Retry" |
| Retry | An error state's "Retry" | Reads that panel again | as viewing | none | The panel fills | The error stays, with its reference |

A busy button shows its loading form and its row's other buttons are disabled, so one click sends one request. A disabled action stays focusable (`aria-disabled`) with the API's reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, People | the list loads | Title "Users". Line "Everyone in {organisation}, the workspaces they work in and their role in each." Button "Invite people". Tabs "People · 4", "Invitations · 4". Hint "Times in Asia/Riyadh · UTC+03:00". Caption "People in {organisation}". Headers "Person", "Workspaces and roles", "State", hidden "Actions". Pills: neutral small "Organisation admin"; success with `circle-check` "Active"; neutral with `ban` "Deactivated" (icon proposed, mapped at step 2.2). Lines "No workspace"; "Deactivated {date} by {name}". Buttons "Deactivate" and, on a deactivated person, "Reactivate". Own row "Layla Haddad · you" | default |
| Default, Invitations | `?tab=invitations` | Caption "Invitations in {organisation}". Headers "Email", "Workspace", "Role", "Invited by", "State", "Date", hidden "Actions". Pills as B6: neutral with `clock` "Waiting to join"; success with a check "Joined"; warning with a triangle "Expired"; outline "Withdrawn" [B6 §8]. Dates as section 6.2. Buttons "Resend" and "Withdraw" | default |
| Action not allowed | `deactivate` or `resend` absent | The button disabled with the API's reason, such as "You can't deactivate your own account." and "The CellScribe team manages organisation admins." (J3-Q2) | default (Layla Haddad's row) |
| Loading | first load | The tab labels with a 16-wide Skeleton for each count; five 56-high rows in skeleton (two lines in the first column); `aria-busy="true"` on the panel | slow |
| Empty, Invitations | no invitation yet | In the table card [02 · P12]: "No invitations yet" · "Invite the people who will use your workspaces. Each one gets an email with a link to join." · small secondary "Invite people" | empty |
| Error | a panel's list fails | In the panel: critical icon, "Couldn't load the people" or "Couldn't load the invitations" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry". The other tab keeps working | error |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| No permission | no `users.manage` (org), or 403 on a list | Access denied (A8) in place, in its organisation form [A8 §8] | no permission |
| Success | a write finished | The toasts of section 7 | default, then a write |
| Not applicable | Empty People (the admin is always listed), Partial data, Not enough data, Stale, Waiting for approval, Validation, Offline | Rows hold no figures or data age; "Waiting to join" is an invitation's state, not an approval; O12 and O13 hold the forms; offline is the field app's [06 §9] | partial and stale behave as default |

## 9. Overlays and emails

- **O12 Invite people** [INV · O12; 06b · O12]: "Invite people" opens it with one empty row; its spec holds the rows, the checks per address and the copy. Focus returns to "Invite people" when it closes.
- **O13 Confirm destructive action**, short form, opens from "Deactivate" [INV · O13]. The short form fits because "Reactivate" turns the account back on (approved, P74), so nothing is lost for good. Passed:
  - title "Deactivate {name}?";
  - body "{name} loses access to every workspace in {organisation} at once. Invitations waiting for {email} are withdrawn. Their name stays on notes, approvals and the audit log. You can turn the account back on later, but their access must be given again.";
  - when the person is named as an approver, a second paragraph from the API: "{name} approves {item types} in {workspace}. Until a workspace admin names someone else, those items wait for the fallback approver." (J3-Q5);
  - when the person has enrolled phones, a paragraph and a list from the API (FA-10): "{count, plural, one {# phone is} other {# phones are}} removed from the field app now. The data on {count, plural, one {it} other {them}} is deleted the next time {count, plural, one {it connects} other {they connect}}." Each phone is a line: "{model} · last synced {date} · {time}", or "{model} · never synced";
  - buttons "Keep the account" and "Deactivate account".
  On confirm the page sends the write; on cancel, focus returns to "Deactivate". The body holds under every answer to J3-Q5: it never says whether the person keeps an account elsewhere.
- **Withdraw** (approved, P74): O13, short form: title "Withdraw the invitation for {email}?"; body "The link in their email stops working. You can invite them again later."; buttons "Keep the invitation" and "Withdraw invitation".
- **M1 Invitation** goes for each invitation O12 creates, and again for each resend [INV · M1; 06b · Emails]. Deactivation sends no email. Sending needs the outbound mail provider (backlog B15).
- The frame's O1 to O4, and O14 at the root [C1]. O4's help (proposed): "Everyone in your organisation, with their workspaces and roles. Invite people, resend an invitation, or deactivate an account here. Roles in each workspace are changed in Workspace access."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with the content column beside it, 20 apart (864 at 1440, 724 at 1280); the People table in full; the Invitations table at 724 wraps its Date cell onto two lines |
| Laptop, 1024 to 1279 | The icon rail, padding 24; the settings menu stays at the start; at 1024 (652) the tables scroll sideways in their frames, then focusable, `role="region"`, named by their tab [05 §6.2] |
| Tablet, 768 to 1023 | The menu sheet; the settings menu is the full-width Button "Users", first in the order, with the content column under it [C1 §4.4]; tables scroll in their frames; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. "Invite people" sits under the line at full width; the tab list scrolls sideways and keeps the selected tab in view, as E7's. A person becomes a card [board tables]: the name (600) and " · you", the email (wraps anywhere), the Pills, one line per workspace, then "Deactivate" or "Reactivate" at full width. An invitation: the email (500, wraps anywhere), a Mist line "{role} · {workspace} · invited by {name}", the Pill and the date, then "Resend" and "Withdraw" at full width |

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

- Page change: the layout's fade with the 8 px rise; reduced motion, the fade alone [C1 §11]. Tabs change colour at `--dur-fast`; the underline moves at once.
- A row that changes updates in place without motion; new invitations join the top without motion. Busy buttons spin their icon, still under reduced motion.
- O12 and O13 use the dialog preset (scale 0.98 to 1 and a fade over the scrim); reduced motion, a fade. Toasts slide over `--dur-panel`; reduced motion, a fade. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Users"; document title "Users · CellScribe". The settings menu is `nav aria-label="Settings"` with `aria-current="page"`.
- Tabs (Radix): a `tablist` named "Users", `aria-selected`, `aria-controls`; arrows move and select; the "·" is `aria-hidden`, so a tab reads "People, 4".
- Tables: captions, `th scope="col"`. The workspaces cell is a list, read as "North region, Manager; South region, Viewer". Truncation is visual only; tooltips open on focus too. Pills are icon and word [MP 6.11].
- Names keep the visible label first [WCAG 2.5.3]: "Deactivate Muhammad Aziz", "Resend the invitation to sara.nasser@example.com".
- After a resend, focus stays on the row's "Resend"; after a deactivation, on the row's state cell, made focusable for the moment (`tabindex="-1"`). Focus returns to the opener when O12 or O13 closes.
- Live region: one polite `role="status"`: "{count} more people loaded" or "{count} more invitations loaded". Toasts use `role="status"`, failures `role="alert"`.
- `--focus-ring` on every control; AA in both themes; the table frames turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | People shows each person's name, email, workspaces with their roles as display text, the "Organisation admin" Pill and the state | "J3 lists everyone in the organisation with their roles" |
| 2 | Invitations shows email, workspace, role, who invited, the state Pill and the dates in the named zone | "J3 lists the organisation's invitations with their state" |
| 3 | `?tab=invitations` restores the tab from a shared link; an unknown value falls back to People | "J3 keeps its tab in the URL" |
| 4 | "Invite people" opens O12 with one empty row; after it sends, the Invitations tab shows the new rows first | Playwright: "J3 invites people and shows the new invitations" |
| 5 | Resend sends one request with an `Idempotency-Key`; the row's dates change; 409 and 429 give their copy | "J3 resends an invitation" |
| 6 | Deactivate opens O13's short form and sends nothing until it confirms; on confirm the row shows "Deactivated"; cancel returns focus | Playwright: "J3 deactivates an account after confirming" |
| 6a | Reactivate sends one request with no confirmation, turns the row active with no workspace, and the toast links to Workspace access; Withdraw opens O13's short form and the invitation shows "Withdrawn" | "J3 reactivates an account and withdraws an invitation" |
| 7 | Your own row and an organisation admin's row show "Deactivate" disabled with the API's reason | "J3 explains why an account can't be deactivated" |
| 8 | A deactivated person in no other organisation reaches A7 "This account is disabled" in the mock session; the O13 body never mentions other organisations | Playwright: "J3 deactivated account reaches A7 disabled" |
| 9 | No email shows outside J3 and I2: the same person on E7 or J14 shows a name only | "J3 keeps emails behind member administration" |
| 10 | Without `users.manage` (org), A8; empty, error and rate-limit states show their copy, each tab failing alone | "J3 shows its states" and Playwright "J3 shows Access denied without users.manage" |
| 11 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10; rows are cards at 390 | Playwright: "J3 at the test widths" |
| 12 | No serious or critical axe violation in both themes, on both tabs and with O13 open | Playwright: "J3 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J3-Q1 · P74:** J3 has People and Invitations tabs.
- **J3-Q2 · P75:** in the MVP the CellScribe team adds organisation admins (P51), and J3 offers no add, remove or deactivate for them. From V1 an organisation admin makes someone already in the organisation an organisation admin, or removes one, in J3: O13, a fresh MFA check, the organisation's chain; never yourself, never the last one (backlog B27).
- **J3-Q3 · P74:** "Withdraw" ends a waiting invitation after O13's short form.
- **J3-Q4 · P74:** "Reactivate" turns an account back on with no confirmation; access is given again on I2. "Deactivate" confirms with O13's short form.

**Settled by ADR 0010 (20 Nov 2026):**

- **J3-Q5 · ADR 0010:** (c); the database mark is the authority; Reactivate restores only what deactivation turned off. The mark counts from the next request; deactivation, or an ended membership, revokes the person's phones in the same transaction and the confirmation lists them with their last sync (FA-10).
- **J3-Q6 · ADR 0010:** `core.shares_org_with` counts current members and organisation admins only. J4 (b): an organisation-level "is in organisation" check, no new capability; the settings menu shows what the caller's capabilities allow. The workspaces column reads I2-Q3's function.

**Open after ADR 0010:** **J3-Q6a** · whether a person with only ended memberships, or already deactivated, still lists in People with "No workspace". The answer to J3-Q6 counts current members and organisation admins only; the spec keeps the listing until this is decided.

**For a later step:**

- **J3-Q7 · Contract** (step 2.5): the two list paths and `total`; resend on the same row (a new token hash and `expires_at`; `created_at` then reads as the latest send, and each send is on the audit chain), recommended over a new row, which would leave a withdrawn duplicate in B6; the problem types; the rate limits on resend, set with the pilot [07 §5]; whether `/users` and I2's candidates share one read under P39.

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`users-*`). Deactivating your own account or an organisation admin has its own 409 (security review S5). J3-Q6a stays open; built as this spec says.

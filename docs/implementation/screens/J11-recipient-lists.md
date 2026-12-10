# J11 · Recipient lists

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J11 · Recipient lists [INV · J11] |
| Route | `/w/[workspaceId]/settings/recipient-lists`, route group `(app)`, inside the app frame (C1) with Settings current; the settings menu's "Workspace" group with this entry current [06b · J11; C1 §4.4]. Query: `?change=<changeId>` opens a waiting change in its list [06b · J11]; `?list=<listId>` opens a list (**proposed**, J11-Q6); `?from=approvals` from E7's Review [E7 §4.2] |
| Release | MVP (no flag). External lists wait for `external_sends` (V1): approved, P80 (J11-Q1) |
| Label | confirmed [INV · J11]. Another admin approves each change [INV · J11; ARCH · Security, Roles]; the approval type is N12's; no author approves their own list change [02 · P33]. No source endpoint exists [04 §9.3]: the endpoints and most fields are **inferred**; the drawer and `?list=` are **proposed** |
| Can see it | `recipient_lists.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. A care agent or a field engineer gets A8 |
| Can act on it | Create a list and propose a change: `recipient_lists.manage` (WA) [07b · 4; ARCH · Security, Roles]. Approve or reject a change: `approvals.decide.recipient_list_change` (WA, never the author), through the change's `allowed_actions` [07b · 4; 02 · P33; 07 §11]. Withdraw a change: its author (approved, P80). Open a schedule or an alert rule: `schedules.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" [patterns · E7]:
- The plain header, a head row with the count, and E7's item cards [E7 §4.2], as F7 and F8 use them.
- The selected list opens in the kit Drawer at every width, as F7's detail does below 1280 and J9's row editor does. Beside the settings menu the content column is 864 at 1440, narrower than E7's two columns (600 + 340 + 20, worked out).
- In the drawer, the waiting change shows who must approve and since when (`WaitingForApproval` [INV · States]) with E7's Approve and Reject; the members are E7's table form, compact.
- Boards: `reference/extracted/boards/e7-approvals.html`, `e7-approvals--waiting-for-others.html`, `dialogs-and-feedback.html`, `inputs.html`, `cards.html`. Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `e7-approvals--daylight.png`, `dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`, `inputs--midnight.png`.

## 3. Purpose, entry points and exits

Keep the lists CellScribe sends to, and change one only after another workspace admin agrees [INV · J11].

- **Why a second admin.** No tool sends outside approved recipient lists; recipients are list IDs, never addresses; a workspace admin cannot approve their own changes to lists [ARCH · Email threats; Agent design; Security, Roles].
- **How a change travels.**
  1. The author proposes it: a `delivery.recipient_list_change` row, pending, with the list's version and a content hash [07b · 1].
  2. The `recipient_list_change` approval waits, and each other workspace admin gets M8 (inferred: each holds the capability) [07 §11].
  3. One of them decides here or on E7. The `recipient_change_decision` job applies an approved change and the list's version rises [07 §7].
  4. Until then the list sends to its approved members (inferred).
- **What uses a list.** M4 from schedules and M5 from alert rules (J12), the daily reply (J10's approved internal list, inferred), and O10's reports [INV · M4, M5, O10].
- **Entry points.** The settings menu; M8 with `?change=` [06b · Emails]; E7's Review with `?change=` and `?from=approvals` [E7 §4.2]; O10 [06b · J11]; J12's "Sends to"; J10's "Open recipient lists"; the address typed.
- **Exits.** "Used by" links to J12 (`?tab=schedules` or `?tab=alert-rules`) and J10; "Back to approvals" to E7.

## 4. Layout

Inside C1: main at most 1180, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Recipient lists" first.

1. **Settings menu**: the `SettingsMenu` column (240) from 1024; below, the `disclosure` variant above the content column.
2. **Content column**, taking the rest of main with no narrower cap: 864 at 1440, 724 at 1280, 652 at 1024. A stack, gap 20 (`gap-page-region`), holding items 3 to 5.
3. **Page header**, plain, first in the content column: with `from=approvals`, a small tertiary "Back to approvals" with `chevron-left` above the title, as E4 places "Back to setup" [E4 §4]; the title and a Mist line; at the end, primary "Create a list". The row is 50 high.
4. **Banner slot and list**: the banner slot (view only; the changes waiting for this person); the head row, the `h2` "Lists · {total}" (600 16/24) with the Mist 12/16 hint "Times in Asia/Riyadh · UTC+03:00" at its end; the cards; a small tertiary "Show more lists" while `next_cursor` holds.
5. **The list card**, E7's item card: a Card that wraps, centred, gap 14 × 20, padding 16 × 18 [E7 §4.2].
   - IconTile 40 with `users`, E7's list-change icon.
   - Text block: the label row: "Internal list" in `text-label` Mist; in V1 "External list" with F5's warning Pill `sm` "Outside your company" (`globe`); and the neutral Pill `sm` "Change waiting" (`clock`) when one waits. Then the name, a link that opens the list, 600 14/20. Then the meta line, Mist 13/20, tabular.
   - "Last change", in E7's "Why it waits" place: the label in `text-label` Mist, then its line.
   - Actions: secondary small "Open"; primary small "Review the change" when the change's `allowed_actions` hold `approve`.
6. **The drawer**: the kit Drawer (`w-drawer`, 480, `glass`, from the inline end, full height, its own scroll). Head: the list's name (`h2`, 600 16/24), its kind label under it, the small close IconButton (`x`). Body, a stack, gap 16:
   - **Waiting change**, when one: the neutral Pill with `clock` and the waiting line; a `dl` of what changes: "Name" (old, then new) when renamed, "Added" (each address with its name), "Removed" (each address); then primary "Approve the change" and tertiary "Reject", and "Withdraw the change" for its author (approved, P80).
   - **Members**: the `h3` "Members · {n}", then a compact Table (Name, Address, Added) with a sticky head, and "Show more members" while another page exists. A member who turned off report emails in J2 shows a neutral Pill `sm` "Opted out" beside the name, with a tooltip "Turned off report emails. Not sent this list's reports." (P125).
   - **Used by**: the `h3` and one link per schedule, alert rule or the daily reply, each with its kind in Mist.
   - **Last change**: one Mist line.
   - Foot: secondary "Edit the list".
7. **The form**, in the same Drawer, to create a list or edit one:
   - The head "Create a list" or "Edit {name}".
   - Field "Name". In V1 only, when creating: the fieldset "Kind", with radio rows Internal and External (approved, P80).
   - "Members": one row per address. A new row holds the Inputs "Address" and "Name" and the small `x` IconButton. An existing member's row shows its address and name as text with a tertiary small "Remove"; once marked, the row reads "Will be removed", with "Keep".
   - A tertiary small "Add an address" (`plus`); the Mist summary line; the help line.
   - Foot: primary "Send for approval", tertiary "Cancel".

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `SettingsMenu` (C1), `Card`, `IconTile`, `Pill` (neutral, warning, success; `sm`), `Button` (primary, secondary, tertiary; small), `IconButton` (small), `Drawer`, `Field`, `Input`, `Checkbox` in its radio form (V1, as B2 uses it), `Table` (compact), `Banner` (info compact, success compact, warning, critical), `WaitingForApproval`, `ViewOnlyBanner`, `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. O7 has its own spec. No new component.
- Icons, proposed and mapped at step 2.2 [05 §9]: `users`, `globe`, `clock`, `chevron-left`, `x`, `plus`.
- Code home, feature `reports`, which holds J11 and J12 [06 §2.2]:
  - `components/`: `recipient-lists.tsx`, `recipient-list-card.tsx`, `recipient-list-drawer.tsx`, `list-change-panel.tsx`, `list-members-table.tsx`, `list-used-by.tsx`, `recipient-list-form.tsx`, `member-row.tsx`.
  - `schemas/recipient-list-change-schema.ts`.
  - `services/recipient-lists-service.ts` with `.mock.ts` and `.http.ts` (`list`, `get`, `getChange`, `create`, `proposeChange`, `withdraw`, `decide`). Features never import each other (P39), so the decision call sits here; where O7's service lives is 06 Q20.
  - `store/recipient-lists-store.ts` in the workspace's registry, which J12's list choices read too [06 §6.3]; `hooks/`; `lib/recipient-lists-query.ts` (nuqs: `list`, `change`, `from`). Copy namespace `reports`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Lists | page of lists | — | cards: those with a change waiting for this person first, then by name (inferred) | `GET /v1/workspaces/{ws}/recipient-lists?limit=50&cursor=` (**inferred**; `delivery.recipient_list` with `kind` and `version` [07b · 2]) | `features/reports/mocks/recipient-lists.fixtures.ts` · `recipientListsFixtures.northRegion` (three, below); `.v1` (adds "Regulator desk", external); `.ownChangeWaiting`; `.noOtherAdmin`; `.empty` |
| `total` | integer | lists | "Lists · 3" | `total` (inferred) | 3 |
| `id`, `name` | uuid; string | — | the card's title and the drawer's head; truncated with a tooltip [MP 7] | `data[].id`, `.name` | "Optimisation team" [05 §11], "RAN optimisation", "Transport team" |
| `kind` | enum `internal`; `external` (V1) | — | the label row | `data[].kind` [07b · 2] | internal; `.v1` external |
| `member_count` | integer | members | "{n, plural, one {1 member} other {# members}}" | `data[].member_count` (inferred) | 4, 3, 2 |
| `used_by` | `{ kind, id, label }[]`; `kind` `schedule`, `alert_rule`, `daily_reply` | — | "used by {first}", then " and {k} more"; none: "not used yet" | `data[].used_by` (**inferred**: "the schedules that use them" [INV · J11]; `recipient_list_id` on schedules and alert rules [07b · 1]) | Optimisation team: Daily, Weekly and Monthly KPI report, the South cluster alert, the daily reply; RAN optimisation: North cluster weekly and the North cluster alert; Transport team: the Central alert (J12's fixtures) |
| `pending_change` | `{ id, approval_id, proposed_by { id, name }, requested_at, allowed_actions }`, or null | — | the Pill; the card's block | `data[].pending_change` (**inferred**; `delivery.recipient_list_change` [07b · 1]) | RAN optimisation: "Ali Example", 05:12 UTC (08:12) |
| `last_change` | `{ applied_at, proposed_by, approved_by }`, or null | — | "Approved by {name} on {date}"; "you" for the signed-in user's ID | `data[].last_change` (**inferred**: every approval records who edited and who approved [02 · P33]) | Optimisation team: 12 Nov 2026, proposed by "Ali Example", approved by you |
| `version` | integer | — | `If-Match` on a change | `data[].version` [07b · 2; 0007 · B8] | 4 |
| Members | page of `{ address, name, added_at, opted_out }` | — | the compact table; the address in `bdi`; a missing name is "—" with "No name given"; `opted_out` (**inferred** from P125: the address belongs to a workspace member whose Reports preference in J2 is off) shows the Pill "Opted out" | `GET …/recipient-lists/{listId}` → `members`, 50 a page (**inferred**; `delivery.recipient_list_member` [07b · 1]) | below |
| Change | `{ id, list_id, state, base_version, rename { from, to } or null, adds { address, name }[], removes string[], proposed_by, requested_at, content_hash, approval { id, status, allowed_actions, decided_by, decided_at, reason_label, approver_count } }`; `state` `pending`, `applied`, `rejected`, `expired` (07b), and `withdrawn` (approved, P80; 07b's `delivery.recipient_list_change` now has the state `withdrawn`) | — | 4, item 5; the decided forms of section 8 | `GET …/recipient-list-changes/{changeId}` for `?change=` (**inferred**), and inside the list read | RAN optimisation adds "Hina Example" `hina.example@example.com` and removes `bilal.ahmed@example.com`; `.ownChangeWaiting`: Optimisation team adds "Field team" `field.team@example.com`, proposed by you at 08:20 |
| Waiting time | from `requested_at` | — | "waiting 28 min", E7's formatter [E7 §6]; the time in the zone | the same | 28 min at the fixture clock |
| Session | user ID, zone, capabilities, flags | — | "you"; gates; the hint | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` (decides Ali Example's change), new `meFixtures.secondWorkspaceAdmin` ("Ali Example", its author), `.twoWorkspaces` (Manager: view only), `.viewer`, `.careAgent` (A8), `.managerV1` |
| Error | `AppError`; `errors[]` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.contentChanged` (412), `.approvalAlreadyDecided` (409, E7's), and new `.listChangeWaiting` (409), `.listNameTaken` (409) |

Members, all fake, against `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh):
- Optimisation team: "Muhammad Aziz" `muhammad.aziz@example.com`; "Sara Nasser" `sara.nasser@example.com`; "Omer Farooq" `omer.farooq@example.com`; "NOC shift lead" `noc.shift@operator.example` [F2 §6].
- RAN optimisation: "RAN optimisation" `ran.optimisation@operator.example`; "Bilal Ahmed" `bilal.ahmed@example.com`; "Zara Example" `zara.example@example.com`.
- Transport team: "Transport NOC" `transport.noc@operator.example`; "Transport lead" `transport.lead@operator.example`.
- V1 "Regulator desk": "Service quality desk" `quality.desk@regulator.example` [F5 §6].

**Field rules** (Zod; server `errors[]` land on the same fields; input kept) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Name | required; 2 to 80 characters (**proposed**) | "Enter a name for the list" · "Use 2 to 80 characters" |
| | 409 from the API | "A list with that name already exists." |
| Address | required on a new row | "Enter an email address, or remove this row" |
| | an email address, 254 characters at most | "Enter a full address, like name@example.com" (the Inputs board's words; 1C, overlays) · "Use 254 characters or fewer" |
| | not already on the list or in the form | "That address is already on the list." |
| Name of a member | 80 characters at most (**proposed**) | "Use 80 characters or fewer" |
| The whole change | at least one address remains (**proposed**) | Under "Members": "A list needs at least one address." |
| | something changes | "Send for approval" stays disabled, with the reason "Add, remove or rename something first." |

**6.1 Writes** (all **inferred**)
- **Create:** `POST …/recipient-lists` with `{ name, kind, members[] }` and an `Idempotency-Key` made once per click [06 §6.4] → 201 with the list, empty for now, and its first change, pending (J11-Q4).
- **Propose a change:** `POST …/recipient-lists/{listId}/changes` with `{ rename, adds[], removes[] }`, `If-Match` with the list's version (kept as `base_version`) and an `Idempotency-Key` → 201 with the change and its approval. 409 `/problems/list-change-waiting` when one already waits; 412 when the list moved.
- **Approve:** `POST …/approvals/{approvalId}/decision` with `{ "decision": "approved", "content_hash" }` and an `Idempotency-Key` [07 §11; E7 §6] → 200; the decision job applies it. 409 `/problems/approval-already-decided`; the author gets 403 with the reason.
- **Reject:** O7 posts the same decision with `rejected`, a reason and a note (section 9).
- **Withdraw** (approved, P80): `POST …/recipient-list-changes/{changeId}/withdraw` with an `Idempotency-Key` → 200.
- Each write is audited: actor, list, the change's adds, removes and rename, and the decision [ARCH · Audit trail].
- **Mocks** change the in-memory copy: a proposal raises `approval.requested`; an approval applies the change at once and raises `approval.decided`, so C1's count, D1 and E7 agree [06 §7].
- **Live updates:** the store follows `approval.requested`, `approval.decided` and `reset` [07 §8; 06 §6.5]; no event marks the change as applied (J11-Q6).
- **Scenarios:** default; empty; error (503); slow; no permission (403). Partial and stale return the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a list | The card's name, or "Open" | Sets `?list=`, pushing a history entry, so Back closes it (inferred, as F7); the drawer opens | `recipient_lists.read` | none | Focus on the drawer's heading | The drawer's error or not-found state |
| Review the change | Primary small on a card; the banner's link | As Open, with the change in view | the change's `approve` | none | Focus on the change's Pill | as above |
| Close | The close button, Escape, the scrim, Back | Clears `?list=` and `?change=` | `recipient_lists.read` | the unsaved-changes guard while the form has changes [06 §10] | Focus returns to the card's name | — |
| Create a list | Primary "Create a list"; the empty state's button | Opens the form in the drawer, one empty address row | `recipient_lists.manage` | none | Focus on "Name" | Disabled with its reason |
| Edit the list | Secondary "Edit the list" | The form replaces the drawer's body | `recipient_lists.manage`; no change waiting | none | Focus on "Name" | Disabled, reason "A change to this list is waiting for approval." |
| Add an address | Tertiary small "Add an address" | A new row; focus on its "Address" | as the form | none | The row shows | — |
| Remove, Keep | On a member's row; the new row's `x` | Marks the member "Will be removed", or undoes it; drops a new row | as the form | none | The summary line follows | — |
| Send for approval | Primary in the form | 6.1; the drawer shows the waiting change | `recipient_lists.manage` | none: nothing is sent to anyone, and another admin decides | Toast "Change sent for approval · {list}", or "List sent for approval · {list}" on create | Section 8; input kept |
| Cancel | Tertiary in the form | Back to the list's view | — | the guard when changed | The view shows | — |
| Approve the change | Primary in the waiting change | 6.1; the change applies | the change's `approve` | none: a list change sends nothing | Toast "Change approved · {list}"; the success line | Section 8 |
| Reject | Tertiary in the waiting change | Opens O7 (section 9) | the change's `reject` | O7 is the form | O7's; then the rejected line | O7's |
| Withdraw the change (approved, P80) | Tertiary, for its author | 6.1 | the change's `withdraw` | none | Toast "Change withdrawn · {list}" | Section 8 |
| Open a schedule, a rule or the daily reply | A "Used by" link | Opens J12 on its tab, or J10 | `schedules.read`; `agent_settings.read` | the guard | The page opens | Plain text without the capability |
| Back to approvals | Tertiary small above the title | Opens E7 | `approvals.read` | the guard | E7 opens | — |
| Show more | "Show more lists", "Show more members" | The next 50 join the end | `recipient_lists.read` | none | Focus stays; announced | Alert toast "Couldn't load more lists" or "Couldn't load more members" with "Retry" |
| Retry | An error state's "Retry" | Loads that part again | as the part | none | The part fills | The error stays, with its reference |

- A busy button shows its loading form and the others wait, so one click sends one request [06 §8]. A disabled action stays focusable with its reason on hover and focus; the author's reason comes from `allowed_actions`, as P33 has it [0009 · C13].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the list loads | Title "Recipient lists". Line "Who CellScribe sends reports, alerts and the daily reply to. Another workspace admin approves every change." Button "Create a list". Head "Lists · 3", hint "Times in Asia/Riyadh · UTC+03:00". Card: "Internal list", "Optimisation team", "4 members · used by Daily KPI report and 4 more", "Last change", "Approved by you on 12 Nov 2026", "Open" | default |
| Waiting, for a decider | a change waits and this person may approve it | Info Banner, compact: "**{count, plural, one {# change waits for you} other {# changes wait for you}}.** Ali Example proposed a change to RAN optimisation." with "Review the change". Card: Pill "Change waiting"; block "Waiting" · "Proposed by Ali Example · waiting 28 min"; "Review the change". Drawer: Pill "Waiting for another admin"; line "Proposed by Ali Example at 08:12 · waiting 28 min. Until it's approved, CellScribe sends to the members below."; "Added" · "Hina Example · hina.example@example.com"; "Removed" · "bilal.ahmed@example.com"; "Approve the change", "Reject" | default |
| Waiting, for its author | the signed-in person proposed it | The same, with "Approve the change" and "Reject" disabled, reason "You proposed this change, so another workspace admin approves it." [02 · P33]; "Withdraw the change" (approved, P80) | `.ownChangeWaiting` |
| No one else can approve | `approver_count` is 0 | Warning Banner in the drawer: "**No other workspace admin can approve this yet.** Ask your organisation admin to add one." (approved, P80) | `.noOtherAdmin` |
| Drawer | a list is open | Head "Optimisation team", "Internal list". "Members · 4"; headers "Name", "Address", "Added". "Used by": "Daily KPI report · Schedule", "Weekly KPI report · Schedule", "Monthly KPI report · Schedule", "South cluster · Call drop rate above 2% · Alert rule", "Daily reply · Email agent settings"; none: "Nothing sends to this list yet." Line "Last changed 12 Nov 2026 · proposed by Ali Example, approved by you". Button "Edit the list" | default, `?list=` |
| Form | creating or editing | Head "Create a list", or "Edit {name}". Field "Name", help "Shown wherever the list is chosen, such as in schedules." V1 "Kind": "Internal" · "People inside your company."; "External" · "Addresses outside your company, such as a regulator." "Members"; labels "Address" (placeholder "name@example.com") and "Name" (placeholder "Optional"); "Remove", "Will be removed", "Keep", "Add an address". Summary "{adds} to add · {removes} to remove", and " · renamed" when renamed. Help "Another workspace admin approves the change before CellScribe sends to these addresses." Buttons "Send for approval", "Cancel" | default |
| Approved | the change is applied | Compact success Banner: "Approved by {name} at {time}." The members show the change | default, then Approve |
| Rejected | `rejected` | Line in the drawer: "Rejected by {name} at {time}: {reason}. The list is unchanged." | `?change=` a rejected change |
| Expired | `expired` | "This change expired on {date} before anyone decided. The list is unchanged." | `?change=` an expired change |
| Withdrawn | `withdrawn` (approved, P80) | "Withdrawn by {name} at {time}. The list is unchanged." | — |
| Loading | first load | Three cards in skeleton, as E7's (a 40 tile, 12, 20 and 12-high lines, a 32 button); the drawer's head, a 24 pill, three 14 lines and five 32-high rows; `aria-busy="true"` | slow |
| Empty | no list | In the list, the Cards board's form: "No recipient lists yet" · "Create a list, such as your optimisation team, so reports and alerts have somewhere to go." · small secondary "Create a list", disabled with its reason without `recipient_lists.manage` | empty |
| Error | the lists fail | ErrorState "Couldn't load the recipient lists" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry" | error |
| Error, drawer | the list or the change fails | In the drawer: "Couldn't load this list" · the same lines · "Retry"; the cards keep working | error for one part |
| Not found | `?list=` or `?change=` unknown (404) | In the drawer: "List not found" · "The link may be wrong." Or "Change not found" · "It may have been withdrawn, or the link is wrong." · "Show lists" | `problemFixtures.notFound` |
| Rate limited | 429 | On a read, as Error with "Too many requests. Try again in {seconds} seconds."; on a write, an alert toast with the same line | `problemFixtures.rateLimited` |
| Validation | Zod, or a 409 or 422 with `errors[]` | The messages of section 6 under their fields; focus on the first invalid field | `.listNameTaken` |
| Sending | a write runs | The button's loading form; a status region says "Sending the change for approval" or "Approving the change" | slow |
| Error on send | 5xx or a time-out | Critical Banner in the drawer: "Couldn't send the change. Your input is kept. Try again." Time-out: "The request timed out. Try again; the change won't be sent twice." | error, then Send |
| Changed | 412 | Warning Banner in the form: "**This list changed since you opened it.** Your edits are kept. Check the members, then send again." | `problemFixtures.contentChanged` |
| A change already waits | 409 `list-change-waiting` | Warning Banner in the form: "**A change to this list is already waiting for approval.** Your edits are kept. Send them once that change is decided." | `.listChangeWaiting` |
| Already decided | 409 on a decision | Status toast "Already decided: the change to {list}. The page is up to date."; the list reloads | `.approvalAlreadyDecided` |
| Decision failed | a decision fails | Alert toast "Couldn't approve the change. The request timed out." with "Retry", the same key. 403: "You don't have access to decide this change." and `/v1/me` refreshes | error, then Approve |
| View only | no `recipient_lists.manage` | `ViewOnlyBanner`: "**View only.** Ask your admin for a role that can change recipient lists." Actions disabled with their reasons | `meFixtures.twoWorkspaces`, `.viewer` |
| No permission | no `recipient_lists.read`, or 403 on the list | A8 in place [06 §3.3] | no permission |
| Success | a write is done | The toasts of section 7 | default, then an action |
| Not applicable | Partial data, Not enough data, Stale, Offline | J11 shows no KPI figures and no data age; offline is the field app's [06 §9] | partial and stale behave as default |

## 9. Overlays and emails

- **O7 Reject with reason** [INV · O7]: "Reject" opens it over the drawer, passed the approval ID, the subject type `recipient_list_change` and the list's name, from which it titles itself "Reject the change to {list}". Its reasons and copy are O7's spec. On success the drawer shows the rejected line and focus returns to the drawer's heading; on cancel, to "Reject". 06b's O7 row does not list J11 yet (J11-Q6).
- No O13: nothing here is destructive, since every change waits for approval and a removed address can be added again. No O6: a list change sends nothing.
- The frame's O1 to O4, and O14 at the root; the form's input is kept as a draft under P35.
- O4's help (proposed): "Lists of who CellScribe sends reports, alerts and the daily reply to. Every change waits for another workspace admin."
- **Emails.** A proposed change sends M8 to each other workspace admin, and its link opens `?change=` here [INV · M8; 06b · Emails]. Lists receive M4 and M5, set in J12 [INV · M4, M5]. A decision sends nothing.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the menu first, with cards in the content column beside it, 20 apart (864, or 724 at 1280); the drawer over the page from the inline end, with the scrim |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]; content 652 at 1024; a card's actions take their own row when they don't fit |
| Tablet, 768 to 1023 | Menu sheet, padding 24; the settings menu as the full-width secondary Button "Recipient lists", first in the order, with the content column under it; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. A card: the tile and the text on the first row, then "Last change", then the actions at full width. The drawer takes the full width and height; member rows become cards (name 500, the address wrapping anywhere, "Added {date}") [board tables]; the form's rows stack, the buttons at full width, the primary first |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise [C1] | Fade |
| Drawer | open and close | Slides from the inline end at `--dur-panel`, `ease-enter`, and out with `ease-exit`, as P55 sets for sheets; the scrim fades with it | Fade |
| View to form | inside the drawer | Swaps at once; focus moves | The same |
| Rows | added, marked, dropped | At once | The same |
| Busy button, toasts, O7 | a write | The icon spins; toasts slide in and out; O7 the dialog preset | Still icon; fade; fade |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- `h1` "Recipient lists"; document title "Recipient lists · CellScribe". The settings menu is `nav aria-label="Settings"` with `aria-current="page"`.
- Cards are a list of `article`s labelled by the list's name. Names keep the visible label first [WCAG 2.5.3]: "Open Optimisation team", "Review the change to RAN optimisation". Pills read as words.
- The drawer is `role="dialog"` with `aria-modal="true"`, named by its heading; focus moves to the heading, is trapped inside, Escape closes, and focus returns to the card's name.
- The change is a `dl`; "Added" and "Removed" read as words, never colour. Addresses are React text in `bdi`. The member table has a caption, "Members of {list}", and `scope="col"` headers.
- In the form, each row's fields are named "Address {n}" and "Name {n}"; "Remove {address}" and "Keep {address}" name the buttons; the summary line is a polite `role="status"`.
- Toasts `role="status"`, failures `role="alert"`. C1 announces the approvals count, so J11 announces nothing more.
- Keyboard order: the settings menu, "Back to approvals", "Create a list", the banner's link, each card's name then its buttons, "Show more lists"; then the drawer. `--focus-ring` on each; AA in both themes; the drawer and cards solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each list shows its kind, name, member count, what uses it and its last change | "J11 lists recipient lists with what uses them" |
| 2 | `?list=` and `?change=` open the drawer from a link or M8; Back closes it | Playwright: "J11 opens a list and a waiting change from their links" |
| 3 | Sending a change posts one request with `If-Match` and an idempotency key; the list shows "Change waiting" and E7's Waiting for others gains the item | Playwright: "J11 sends a list change for approval" |
| 4 | The author sees Approve and Reject disabled with P33's reason | "J11 stops an author approving their own change" |
| 5 | Another admin approves with the content hash; the members follow and the toast shows | Playwright: "J11 approves another admin's change" |
| 6 | Reject opens O7 for the change; the rejected line follows | Playwright: "J11 rejects a change with a reason" |
| 7 | Each rule of section 6 shows its message; a duplicate address and the last address removed are refused | "J11 checks the list form" |
| 8 | 412, the two 409s and 403 give section 8's copy and keep the input | "J11 handles a failed change or decision" |
| 9 | Edit is disabled while a change waits | "J11 allows one waiting change per list" |
| 10 | With no other admin, the warning shows | "J11 says when no one else can approve" |
| 11 | At MVP no External kind shows; with `external_sends` on, the kind and its Pill show | "J11 shows external lists from V1" |
| 12 | Without `recipient_lists.manage`, view only; without `recipient_lists.read`, A8 | "J11 shows view only and Access denied" |
| 13 | Loading, empty, error, drawer error and not found show their copy | "J11 shows its empty and error states" |
| 14 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10; the drawer traps focus | Playwright: "J11 at the test widths" |
| 15 | No serious or critical axe violation in both themes, with the drawer, the form and O7 open | Playwright: "J11 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**
- **J11-Q1 · P80:** the External kind waits for `external_sends` (V1), since nothing in the MVP sends outside the company (N2).
- **J11-Q2 · P80:** the author may withdraw a waiting change; `withdrawn` joins its states.
- **J11-Q3 · P80:** in a workspace with one admin, a list change waits for a second workspace admin. J11 says so, and B5's "Invite the team" step suggests one. Until then a schedule cannot use a new list.

**Settled by ADR 0010 (20 Nov 2026):**
- **J11-Q4 · ADR 0010:** (a); the list row is written at once, empty and marked waiting; one waiting change per list, refused with 409.
- **J11-Q5 · ADR 0010:** (a); members' addresses show to Readers. Related: M6-Q8 (c) makes the domain list of J10 the inside-or-outside test, and internal lists hold inside addresses only.
- **P125 · ADR 0010:** a member's opt-out of report emails drops them from a list's send, and J11 shows "opted out".

**Settled with ADR 0010 (main thread, 20 Nov 2026):** **J11-Q8** · rule 26 makes J10's domain list the inside-or-outside test, so an internal list holds inside addresses only: checked when a change is proposed, with "Use an address on your company's domain, or add the list as external (V1)." under the address, and again on send.

**For a later step:**
- **J11-Q6 · Contract and route map** (step 2.5):
  - the endpoints of 6.1, and `?list=` and `?from=approvals` in 06b's J11 row;
  - an event when a change is applied (07 §8 names none), so J11, J12 and J10 refetch;
  - the 409 types;
  - J11 as an opener in 06b's O7 row, and O7's reasons for a list change (overlays group).
- **J11-Q7 · Step 2.2:** the icons `users`, `globe`, `clock`, `chevron-left`, `x`, `plus`.

**Built in batch 3.6** (27 Nov 2026): Built in `features/reports` (`recipient-list-*`). Withdraw acts at once (no O13, §9). External lists show only with `external_sends` (P80).

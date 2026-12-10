# O12 · Invite people

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O12 · Invite people [INV · O12] |
| Opened from | J3's primary "Invite people" and the empty Invitations tab's button: one empty row, no workspace chosen [J3 §7]. B6's primary "Invite people" and its empty state's button: one row whose workspace starts as this one [B6 §7; 06b · B6]. Both pass the organisation; B6 also passes its workspace |
| URL state | None [06b · O12]. What the person typed is kept as a draft (approved, P35) [06 §5]: from B6 keyed by user, workspace and form; from J3, an organisation page, as 06 Q25 settles (O12-Q4) |
| Release | MVP, no flag [06b · O12]. Field engineer is offered only where `field` (V1) is on (settled, B6-Q6) |
| Label | confirmed [INV · O12: "Email addresses, with a role and workspaces for each person"; INV · B6: "checked per address"]. One invitation per workspace (settled, A2-Q5; P74); 7 days (approved, P45). The endpoints, the row checks and the batch rule are **inferred** (O12-Q3) |
| Can see it | `users.manage` (org): the organisation admin [07b · 4; 02 · N13] |
| Can act on it | Send invitations: `users.manage` (org). Resending and withdrawing are J3's, never O12's (approved, P74) [J3 §7]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. O12 follows the Dialogs board's form dialog [board dialogs-and-feedback] with the Inputs board's "Invite by email" field and its error line, the Select, and the checkboxes [board inputs · Text fields, Select and menu, Choices]. Its repeating rows follow J11's members form: one row per address, a remove button on each, and an "Add an address" button under them [J11 §4, item 7].

- Boards: `reference/extracted/boards/dialogs-and-feedback.html`; `inputs.html`.
- Screenshots: `reference/screenshots/dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`; `inputs--midnight.png`, `inputs--daylight.png`.
- Width: 460, the form dialog width [02 · DS2].

## 3. Purpose, entry points and exits

Invite new people to the organisation's workspaces: each person's work email, one role, and the workspaces they join with it. Every pair of person and workspace becomes one invitation and one M1 [INV · O12, M1].

- **One invitation per workspace.** `core.invitation` names one workspace and one workspace role [07b · 1]; a person invited to two workspaces gets two invitations and two emails (settled, A2-Q5). Each lasts 7 days (approved, P45). M1's link opens A2, where accepting creates the membership [INV · M1, A2; 0009 · C4].
- **Roles.** The seven workspace roles: Workspace admin, Manager, Reviewer, Engineer, Field engineer, Care agent and Viewer [INV · Roles; I2 §3]. Field engineer only in a workspace where `field` is on; never organisation admin, since an invitation names a workspace role (settled, B6-Q6). The API lists each workspace's roles, since a non-member's flags are not in `/v1/me` [I2 §6; 0009 · C6].
- **Checked per address** [INV · B6]: the same address twice for one workspace, someone already in the workspace, and an invitation already waiting are each refused on their row (section 6). Someone already in the organisation but not in the workspace: invited like anyone else (approved, P105).
- **Not O12.** Resend and Withdraw are J3's (P74). Adding someone already in the organisation straight away is I2's form (P74). Integration keys are not people: J15, V1 [INV · Roles].
- **Entry points.** J3 and B6, as above: B6 lists the workspace's invitations and O12 sends them (settled, 02 §12). **Exits.** Back to the opener, whose list reloads with the new invitations first [B6 §7; J3 §7].

## 4. Layout

**Kind and size.** A modal Dialog on glass, centred over the plain scrim [05 §7; 02 · P41; 02 · DS2]: `glass rounded-lg p-6 gap-4 w-full max-w-dialog-form max-h-full flex flex-col` (460), in the layer `fixed inset-0 grid place-items-center p-dialog-viewport z-(--z-dialog)`, as O5 and O8 place theirs [05b]. At most the viewport's height less its padding; the rows scroll between the head and the actions (inferred).

1. **Head.** The title block (gap 4): `h2` "Invite people" in `text-dialog-title`, a Mist 13/20 line under it; the small close IconButton (`x`), pulled into the corner with `-mt-1 -me-2` [board dialogs-and-feedback].
2. **People.** A list of rows, each `py-3` with a hairline above all but the first:
   - line 1: the Field "Work email" with its Input (`type="email"`), taking the row; at its end the small IconButton "Remove" (`x`), once there are two rows or more;
   - line 2, a row that wraps, gap 12: the Field "Role" with its Select, and the `fieldset` "Workspaces", one native checkbox per workspace of the organisation, wrapping, gap 12; each takes half the row.
3. **Add a person.** Tertiary sm with `plus`, under the last row.
4. **Summary and help.** Mist 12/16: the count line, then the help line.
5. **Banner slot.** One Banner for a failed read or send.
6. **Actions.** `justify-end gap-2`: secondary "Cancel"; primary "Send {count} invitations" with the leading `send` icon, the Dialogs board's send icon.

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10]: `Dialog`, `Scrim`, `Field`, `Input`, `Select`, `Checkbox` (native, P44), `Button` (primary, secondary, tertiary sm), `IconButton` (sm), `Banner` (critical, warning), `Toast`, `Tooltip`, `Skeleton`, `VisuallyHidden`. No new component: the workspaces are checkboxes, since the kit has no multi-select and an organisation's workspaces are few in the fixtures (inferred; O12-Q9).
- Icons, proposed for step 2.2 [05 §9]: `x`, `plus`, `send`, `octagon-alert`, `triangle-alert`, `circle-alert` (the field error).
- Code home: feature `admin`, beside B6 and J3 [06 §2.2; B6 §5; J3 §5]. `components/invite-people-dialog.tsx`, `invite-person-row.tsx`, `invite-workspaces-field.tsx`, `invite-summary.tsx`; `schemas/invite-people-schema.ts`, the rows a React Hook Form field array (inferred); B6's `services/invitations-service.ts` gains `options` and `send` (`.mock.ts`, `.http.ts`); `store/invite-people-store.ts`, created per mount under the layout that opens it, the workspace's for B6 and the organisation's for J3 [06 §6.3]; `hooks/use-invite-people.ts`. After a send, the opener reloads its own invitations store [B6 §7; J3 §7]. Copy namespace `admin`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Organisation | `{ id, name }` | — | in the path | `GET /v1/me` → `organisations[]` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdmin` (J3), `.setupAdmin` (B6), `.orgAdminNoMembership` |
| Options | `{ workspaces: [{ id, name, role_options: [{ key, label }] }] }` | — | the checkboxes by name; the roles in the API's order, as display text | `GET /v1/organisations/{organisationId}/memberships/options` (**inferred**: I2's read, which drops Field engineer where `field` is off [I2 §6]) | new `features/admin/mocks/invitation-options.fixtures.ts` · `invitationOptionsFixtures.sampleTelecom` (North region, South region; Workspace admin, Manager, Reviewer, Engineer, Care agent, Viewer: I2's values), `.fieldOn` (adds Field engineer in North region), `.oneWorkspace` |
| Send | request `{ invitations: [{ email, role, workspace_ids }] }`; 201 `{ data }`, one invitation per workspace: `{ id, workspace_id, workspace_name, email, role, state, created_at, expires_at }` | invitations | the toast's count | `POST /v1/organisations/{organisationId}/invitations` with an `Idempotency-Key` (**inferred**; J3 lists the organisation's invitations on this path [J3 §6]) | new in `features/admin/mocks/invitations.fixtures.ts` · `invitationsSendRequest`, `invitationsSent` |
| Row errors | 422 `errors[]` on `invitations[{n}].email`, `.role` or `.workspace_ids`, codes `already_member`, `invitation_waiting`, `role_not_offered` | — | under the row's fields | the same (**inferred**) | new `invitationsRowErrors` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

**Fixtures** (all fake, against `clockFixtures.referenceMorning`, 18 Nov 2026 · 08:40 Asia/Riyadh): `invitationsSendRequest` holds `hina.example@example.com` · Engineer · North region, and `zara.example@example.com` · Viewer · North region and South region, so `invitationsSent` holds three invitations, invited by Layla Haddad, sent 18 Nov 2026 · 08:40, expiring 25 Nov 2026 (P45). `invitationsRowErrors` refuses `sara.nasser@example.com` for North region (`invitation_waiting`: B6's and J3's waiting invitation [J3 §6]) and `bilal.ahmed@example.com` for North region (`already_member`: Manager since 18 Nov [I2 §6]).

**Field rules** (Zod; the API checks the same and its `errors[]` land on the same rows; input kept) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Work email | required on every row; trimmed; an email address, 254 characters at most | "Enter an email address, or remove this person" · "Enter a full address, like name@example.com" [board inputs] · "Use 254 characters or fewer" |
| | the same address and workspace twice in the form, compared without case (inferred) | Under the later row: "This address is already in the form for {workspace}." |
| | 422 `already_member` | "This person already works in {workspace}. Change their role in Workspace access." |
| | 422 `invitation_waiting` | "An invitation to {workspace} is already waiting for this address. Resend it from Users." (P74) |
| Role | required; offered in every chosen workspace | "Choose a role" · "Field engineer isn't available in {workspace}. Choose another role or workspace." |
| | 422 `role_not_offered` | "Choose one of the roles listed." [I2 §8] |
| Workspaces | at least one | "Choose at least one workspace" |
| Rows | at most 20 (approved, P105) | "Add a person" disabled with "Invite up to 20 people at a time." |

**Defaults.** One row; from B6 its workspace is checked, from J3 none is (inferred: an organisation page has no current workspace [J3 §7]); no role chosen; a kept draft replaces them. A new row starts with B6's workspace when opened from B6 (inferred).

**Batch rule** (**inferred**, O12-Q3): the API checks every row first; if any fails, nothing is created and every row's message comes back, so a retry never sends anyone twice.

**Mocks** [06 §7]: a send joins B6's `invitationsSetup` and J3's `invitationsOrganisation` first; no event names invitations, so the openers reload themselves (inferred). Scenarios: default; slow; error (503 on the send, or on the options through a per-feature override); partial (the options fail alone); no permission (403 on the send). Empty and stale return the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Fill a row | The row's fields | The summary and the primary's count follow the rows and their workspaces; the draft updates | `users.manage` (org) | none | — | The messages of section 6 |
| Add a person | Tertiary sm "Add a person" | Adds an empty row under the last; focus moves to its "Work email" | `users.manage` (org) | none | The status says "Person {n} added" | Disabled at 20 rows, with its reason |
| Remove a person | IconButton sm "Remove" on a row | Takes the row off; focus moves to the next row's "Work email", else to "Add a person" | — | none: nothing has been sent | The status says "{email} removed", or "Person {n} removed" | — |
| Send | The primary | Zod; one `POST` with an `Idempotency-Key` made once per click and reused on its retries [06 §6.4]; on 201 the dialog closes and the draft is cleared; B6's table reloads with the new rows first; J3 opens its Invitations tab and reloads, the new rows first [B6 §7; J3 §7] | `users.manage` (org) | none: an invitation is not an external send, and O6 is for the agent's external replies [B6 §7] | Toast "{count, plural, one {Invitation sent} other {# invitations sent}}" [B6 §7] | Section 8; input kept |
| Cancel, Close | Secondary "Cancel", the close button, Escape, the scrim | Closes the dialog; the draft is kept | — | none: nothing is lost | Focus returns to "Invite people" [B6 §12; J3 §12] | — |
| Retry the options | Tertiary sm "Retry" in the banner | Reads the workspaces and roles again | `users.manage` (org) | none | The fields fill | The banner stays |

A busy primary shows its loading form and the rows wait, so one click sends one request [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, from J3 | the options load | Title "Invite people". Line "Each person gets an email with a link to join." Row: "Work email", placeholder "name@example.com"; "Role", placeholder "Choose a role"; legend "Workspaces", "North region", "South region". "Add a person". Summary "{people, plural, one {# person} other {# people}} · {count, plural, one {# invitation} other {# invitations}}", here "1 person · 0 invitations"; help "An invitation is for one workspace and lasts 7 days, so a person invited to two workspaces gets two emails." Buttons "Cancel", "Send invitations" | `meFixtures.orgAdmin` |
| From B6 | B6 opened it | The row's "North region" checked; "1 person · 1 invitation"; primary "Send 1 invitation" | `meFixtures.setupAdmin` |
| Field engineer | `field` on in a workspace | "Field engineer" among the roles while only such workspaces are chosen | `invitationOptionsFixtures.fieldOn` |
| One workspace | the organisation has one | "Workspaces" holds it, checked (inferred) | `.oneWorkspace` |
| Loading the options | first open | The Role Select (a 40-high block) and the Workspaces (two 24-high rows) in skeleton, `aria-busy="true"`; "Work email" works at once | slow |
| Options failed | the options read fails | Critical Banner: "Couldn't load the workspaces and roles. The request timed out. Nothing was lost." with "Retry" [I2 §8]; the primary disabled with the same line | partial |
| Validation | Zod, or the API's `errors[]` | The messages of section 6 under their rows; focus on the first invalid field; nothing typed is lost | `invitationsRowErrors` |
| Sending | the write runs | The primary in its loading form; the status says "Sending the invitations" | slow |
| Error on send | time-out, network or 5xx | Critical Banner: "Couldn't send the invitations. Nothing was sent, and your list is kept. Try again." Time-out: "The request timed out. Try again; nobody gets the email twice." | error, then Send |
| Rate limited | 429 | Warning Banner: "Too many requests. Try again in {seconds} seconds."; the primary waits [07 §5] | `problemFixtures.rateLimited` |
| Write refused | 403 | Critical Banner: "You don't have access to invite people. Your list is kept."; the primary disabled; `/v1/me` refreshes [06 §6.2] | `problemFixtures.forbidden` on the send |
| Session ended | 401 | A6 replaces the page; the draft returns after signing in (P35; O12-Q4) | the toolbar's "end the session" |
| Success | 201 | The toast of section 7; the opener's new rows first | default, then Send |
| Not applicable | Empty, Partial data, Not enough data, Stale, Waiting for approval, Offline | O12 is a form: it starts with a row; nothing in it holds figures or data age; "Waiting to join" is an invitation's state on B6 and J3, not an approval; offline is the field app's [06 §9] | stale behaves as default |

## 9. Overlays and emails

- No overlay of its own. O14 can open over it at the root; the draft is kept (P35). While O12 is open, the glass top bar keeps its fill without its blur (approved, P56).
- **M1 Invitation** goes to each invitation O12 creates, one per workspace; its link opens A2 [INV · M1; A2-Q5; 06b · Emails]. Sending needs the outbound mail provider (backlog B15).

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 460, centred over J3 or B6; "Role" and "Workspaces" side by side |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; inputs, checkboxes and buttons get 44-high hit areas on coarse pointers [02 · DS5] |
| Phone, under 768 | The full width less 20 a side (350 at 390), up to the viewport's height, the rows scrolling. "Role" and "Workspaces" stack; "Remove" stays beside "Work email". The actions each take the full width in DOM order, "Cancel" first and the primary last (**proposed**: the rule O6, O7 and O13 propose for dialogs) |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Dialog and scrim | Open, close | Scale 0.98 to 1 with a fade at `--dur-panel` [B6 §11; J3 §11] | Fade |
| Rows | Added, removed | Appear and go at once | The same |
| Controls | Hover, press, check | Colour at `--dur-fast` | The same |
| Busy primary, toast | Sending; sent | The icon spins; the toast slides at `--dur-panel` | Still icon; fade |

## 12. Accessibility

- `role="dialog"` with `aria-modal="true"`, named by the `h2` and described by its line. On open, focus moves to the first row's "Work email"; Radix traps focus, Escape closes, and focus returns to "Invite people".
- Each row is a `fieldset` with a visually hidden legend "Person {n}", so its fields read in context (inferred); "Workspaces" is a `fieldset` inside it with its own legend.
- "Work email" has `type="email"`, `autocomplete="off"` and `spellcheck="false"`, so the browser does not offer the admin's own address (inferred). "Remove" is named with its row: "Remove sara.nasser@example.com", or "Remove person 2" while empty.
- Errors use `aria-invalid` and `aria-describedby`, the board's icon and message in `critical`; the first invalid field takes focus, the API's included.
- One polite `role="status"`: "Person {n} added", "{email} removed", "Sending the invitations". The summary line is not live; the primary's label carries the count. Failures are `role="alert"`, the toast `role="status"`.
- Keyboard order: the close button; for each row, "Work email", "Remove", "Role", the workspaces; "Add a person"; "Cancel"; the primary. `focus-visible:focus-ring` on each.
- AA in both themes; the dialog turns solid under reduced transparency or solid surfaces (P43). Emails wrap anywhere, so nothing scrolls sideways at 320.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | From J3, O12 opens with one empty row and no workspace; from B6, with B6's workspace checked | Playwright: "O12 opens from Users and from Invite your team" |
| 2 | The roles come from the options read: six in the MVP, Field engineer only where `field` is on, never organisation admin | "O12 offers the workspace roles only" |
| 3 | The count line and the primary count one invitation per chosen workspace per row | "O12 counts one invitation per workspace" |
| 4 | Each rule of section 6 shows its message under its row, focus moves to the first, and the input is kept | "O12 checks each address" |
| 5 | The same address twice for one workspace is refused in the form; for two workspaces it is allowed | "O12 refuses an address twice for one workspace" |
| 6 | The API's `already_member` and `invitation_waiting` show their lines on their rows, and nothing is sent | "O12 shows the API's checks per row" |
| 7 | "Add a person" adds a row and moves focus; it is disabled at 20 rows with its reason; "Remove" moves focus on | "O12 adds and removes people" |
| 8 | Send makes one request with an `Idempotency-Key`; a retry reuses it; on 201 the dialog closes with the toast | "O12 sends the invitations once" |
| 9 | After a send, B6 shows the new rows first, and J3 opens its Invitations tab with them first | Playwright: "O12 sends and the opener shows the new invitations" |
| 10 | Closing keeps the draft; reopening restores it; a send clears it | "O12 keeps its draft" |
| 11 | Failed options, 5xx, 429 and 403 show their banners | "O12 shows its failures" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10; at 390 the actions stack in DOM order, the primary last; focus is trapped while open | Playwright: "O12 at the test widths" |
| 13 | No serious or critical axe violation in both themes, with one row, three rows and row errors | Playwright: "O12 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O12-Q1 · P105:** someone already in the organisation but not in the chosen workspace is invited like anyone else; A2's existing-account form lets them join. I2 still adds them directly (P74).
- **O12-Q2 · P105:** at most 20 people per send; M1's rate limits are set with the pilot [07 §5].

**For the architect, at the start of Phase 2 (02b §5):**

**Settled by ADR 0010 (20 Nov 2026):**

- **O12-Q3 · ADR 0010:** (a); 422 with per-row errors, nothing created; "already invited" and "already a member" are row errors.
- **O12-Q4 · ADR 0010 (06 Q25):** the draft key is user, scope (workspace, organisation or none) and form; cleared on send; typed addresses may stay; passwords, tokens and mailbox credentials never.
- **O12-Q5 · ADR 0010:** one endpoint; a service and a store in each feature.
- **O12-Q6 · A deactivated person's address** (joins J3-Q5). Whatever deactivation is, the API answers on the row; the copy follows J3-Q5's answer.

**Settled in the group review (main thread, 20 Nov 2026):**

- The email-format message is the Inputs board's: "Enter a full address, like name@example.com". J11 adopts it.
- On phones, stacked dialog buttons put the main one last.

**For a later step:**

- **O12-Q7 · Contract (step 2.5):** the send's path, body and 201 with one invitation per workspace; the row error codes; the rate limits on invitations, set with the pilot [07 §5].
- **O12-Q8 · M1's spec:** one email per workspace (A2-Q5), naming the workspace, the role and the 7 days.
- **O12-Q9 · When an organisation has many workspaces:** a multi-select for "Workspaces" would join the kit as a proposal then.

**Built in batch 3.2** (25 Nov 2026):

- Built in 3.2 (P176). While it sends, nothing closes it, so a failure is always seen. It waits for its options before it can send.
- A chosen workspace the options no longer list is taken out. The roles are those every chosen workspace offers; a chosen role stays visible if a later workspace lacks it (P186).
- A draft is dropped when the form is as it began.

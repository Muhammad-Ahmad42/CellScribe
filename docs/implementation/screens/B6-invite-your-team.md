# B6 · Invite your team

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | B6 · Invite your team |
| Route | `/w/[workspaceId]/setup/invitations`, route group `(app)`, inside the app frame (C1) [06b · B6] |
| Release | MVP (no flag) |
| Label | inferred [INV · B6]. How the page and O12 share the work is settled (Q1); the list endpoint is **inferred** (Q5) |
| Can see it | `users.manage` (org): Organisation admin [07b · 4]. The organisation admin manages members [02 · N13] |
| Can act on it | Invite people (O12): `users.manage` (org). Open users (J3): `users.manage` (org). Back to setup (B5): `settings.manage`, Workspace admin. Show more: anyone who can see it |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form, the "Waiting for others" tab [patterns · E7]: board `reference/extracted/boards/e7-approvals--waiting-for-others.html`, screenshots `reference/screenshots/e7-approvals--midnight--waiting-for-others.png` and `reference/screenshots/e7-approvals--daylight--waiting-for-others.png`. The header with breadcrumbs follows E6, D4 and F5 [patterns · Page header]; rows become cards on phones as the Tables board draws them [board tables].

## 3. Purpose, entry points and exits

Invite the people who will use this workspace, each with a role, and see each invitation's state [INV · B6].

- Each invitation is a `core.invitation` row: workspace, email, role, who invited, expiry, acceptance, withdrawal [07b §1]. The person invited gets the Invitation email (M1), whose link opens Accept invitation (A2) [INV · M1, A2]. Integration keys are never invited: they are managed under Integrations [INV · Roles].
- **Entry points.** B5's "Invite the team" step [06b · B6]; the address typed.
- **Exits.** "Invite people" opens O12 over the page and closes back to it [INV · O12]. "Back to setup" opens B5. "Open users" opens Users (J3), where invitations are resent [INV · J3].

## 4. Layout

Inside the app frame (C1); main as the shell gives it, 20 at the top under breadcrumbs [patterns · shell].

1. **Page header with breadcrumbs:** the crumbs, 8 below them the title row, a Mist meta line; "Back to setup" (secondary) then "Invite people" (primary) at the end [patterns · Page header].
2. **Body:** a row that wraps, gap 20, aligned to the top [patterns · E7].
   - **Invitations**, `flex: 2 1 600px`: a table in a card frame (`overflow-hidden`), as E7's other tabs draw it; columns Email, Role, Workspace, State, Date; a sticky header; a footer row with "Show more" when another page exists. Column widths follow the table's own layout; Email takes what is left and truncates with a tooltip [MP 7].
   - **Side card** `aside`, `flex: 1 1 300px`, padding 18 × 20, gap 10: the title "How joining works", three Mist lines (`text-secondary`), a tertiary small "Open users" with its chevron.

## 5. Components

- Kit: PageHeader, Breadcrumbs, Card, Table (with VisuallyHidden for its caption), Pill (neutral, success, warning, outline), Tooltip, Button (primary; secondary; tertiary small), Toast, Skeleton, LoadingState, EmptyState, ErrorState, `ActionButton` [06 §8]. O12 is its own overlay. No new component.
- Code home: feature `admin`, which also holds O12 and J3 [06 §2.2]: `components/invitation-table.tsx`, `components/joining-steps-card.tsx`, `services/invitations-service.ts` (`.mock.ts`, `.http.ts`), `store/invitations-store.ts` in the workspace's store registry, `hooks/use-workspace-invitations.ts`. Copy in `setup` [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspace name | string | — | in the meta line and the Workspace column | `GET /v1/me` → `workspaces[].name` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.setupAdmin` (B5) |
| Email | string | — | 500; truncated with a tooltip in the table, wrapping anywhere on phones | `GET /v1/workspaces/{workspaceId}/invitations` → `data[].email` (**inferred**; Q5) | `features/admin/mocks/invitations.fixtures.ts` · `invitationsSetup` (`sara.nasser@example.com`, A2's invited engineer; `omer.farooq@example.com`; `bilal.ahmed@example.com`) |
| Role | string, display text | — | as the API gives it; never compared [0009 · C13] | the same, `data[].role` | `invitationsSetup` (Engineer, Reviewer, Manager) |
| State | enum `waiting`, `joined`, `expired`, `withdrawn` | — | the pill (section 8); computed by the API from the dates [07b §1] | the same, `data[].state` | `invitationsSetup` (two waiting, one joined); `invitationsAllStates` |
| Expires at | RFC 3339, UTC | — | "Expires 25 Nov 2026", in the workspace zone | the same, `data[].expires_at` (lifetime 7 days, approved, P45) | `invitationsSetup` |
| Joined at | RFC 3339, UTC | — | "Joined 18 Nov 2026 · 11:20" | the same, `data[].accepted_at` | `invitationsSetup` |
| Withdrawn at | RFC 3339, UTC | — | "Withdrawn 18 Nov 2026" | the same, `data[].revoked_at` | `invitationsAllStates` |
| Next cursor | string or null | — | shows "Show more" | the same, `next_cursor`; 50 a page [DID · Conventions] | `invitationsLong` (60 rows from faker on a fixed seed) |

Times are in the workspace time zone from `/v1/me`; the side card names it ("Times in {zone}"). Scenarios: default `invitationsSetup`, empty `invitationsEmpty`, slow, error (503), no permission (403). Partial does not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Invite people (the inventory's "Send invitations") | Primary "Invite people", or the empty state's button | Opens O12 with one row whose workspace starts as this one [06b · B6; INV · O12]. O12 checks each address, sends, and closes; the table reloads and the new rows come first | `users.manage` (org) | none: O12 is the form, and an invitation is not an external send (O6 is for the agent's external replies) | O12's toast (proposed for its spec): "{count, plural, one {Invitation sent} other {# invitations sent}}" | O12's own messages; B6 keeps its rows |
| Back to setup | Secondary "Back to setup" | Opens B5 | `settings.manage` | none | B5 opens | Disabled with its reason when missing [06 §8] |
| Open users | Tertiary "Open users" in the side card | Opens J3 | `users.manage` (org) | none | J3 opens | — |
| Show more | Tertiary small "Show more" in the table footer | Loads the next page with the cursor | as viewing | none | Rows added below; focus stays on the button | An inline row: "Couldn't load more invitations." with "Retry" |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | invitations loaded (default scenario) | Crumbs "Setup checklist › Invite your team". Title "Invite your team". Meta line "People you invite join {workspaceName} with the role you choose." Buttons "Back to setup", "Invite people". Caption, for screen readers: "Invitations for {workspaceName}". Headers "Email", "Role", "Workspace", "State", "Date". Pills: neutral with a clock "Waiting to join"; success with a check "Joined"; warning with a triangle "Expired"; outline "Withdrawn". Side card "How joining works": "Each person gets an email from CellScribe with a link to join." · "They choose a name and password, then join with the role you picked." · "Resend an invitation from Users." · "Times in {zone}." Button "Open users" |
| Loading | first load (slow scenario) | The meta line and five table rows in skeleton, 48 high; the side card's text stays; `aria-busy="true"` on the table |
| Empty | no invitation yet (empty scenario) | In the table card, the Cards board's form [02 · P12]: "No one invited yet" · "Invite the engineers, reviewers and managers who will use {workspaceName}." · small secondary "Invite people" |
| Error | the list fails (error scenario) | In the table card: critical icon and "Couldn't load the invitations" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry"; the side card keeps working |
| No permission | no `users.manage` (org), or 403 on the list (no-permission scenario) | Access denied (A8) in place. On B5 this step's button is disabled with its reason (B5 spec) |
| Success | O12 sent invitations | O12's toast, then the new rows first in the table |
| Rate limited | 429 on the list | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Partial data, Not enough data, Stale, Waiting for approval, Offline and Validation do not apply here: the rows hold no figures or data age, and the form with its checks is O12's.

## 9. Overlays and emails

- **O12 Invite people** opens here; each row's workspace starts as this one [INV · O12; 06b · B6, Overlays]. O12's spec holds its rows, its checks per address and its copy.
- O14 Session ending at the root; the frame's O1 to O4 (C1). O4's help for this page: "Invitations go out by email. Each person joins with the role you give them; you can resend from Users."
- **M1 Invitation** goes to each person O12 invites from here; its link opens A2 [INV · M1; 06b · Emails]. Sending needs the outbound mail provider (backlog B15).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The table and the side card side by side; Email truncates with its tooltip |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the side card wraps under the table |
| Tablet, 768 to 1023 | The menu sheet; the table scrolls inside its frame [05 §6.2]; the side card under it; padding 24 [02 · DS4]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16. Each row becomes a card: the email (500, wraps anywhere), a Mist line "{role} · {workspace}", then the pill and the date. The header buttons sit under the meta line at full width, "Invite people" first |

## 11. Motion

- The page-change preset from the workspace layout's template; reduced motion: fade.
- O12 opens with the dialog preset (scale 0.98 to 1 and a fade over the plain scrim) [05 §8; 02 · P41]; its spec owns it.
- Toasts slide in and out; reduced motion: fade. New rows appear without motion; no list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Invite your team"; the breadcrumbs are a `nav` labelled "Breadcrumb" with `aria-current="page"` on the last crumb.
- The table has a caption through VisuallyHidden, `th` with `scope="col"` and a sticky header. Truncation is visual only, so screen readers read the full address; the tooltip also opens on focus. Each state is a pill with an icon and a word [MP 6.11]. No row selection: the page has no bulk action.
- On phones each card is a list item labelled by its email.
- "Invite people" returns focus to itself when O12 closes. "Show more" keeps focus and announces "{count} more invitations loaded" in a polite live region.
- `--focus-ring` on every control; AA in both themes; the table frame and the side card turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each invitation shows email, role, workspace, state pill and date, in the workspace time zone | "B6 lists this workspace's invitations with their state" |
| 2 | Each state shows its own pill, icon and word | "B6 shows a pill for every invitation state" |
| 3 | "Invite people" opens O12 with one row set to this workspace | Playwright: "B6 opens Invite people with this workspace on the row" |
| 4 | After O12 sends, the table reloads and the new rows come first | Playwright: "B6 shows new invitations first after sending" |
| 5 | With no invitation, the empty copy and its button show | "B6 shows the empty state with Invite people" |
| 6 | A failed list shows the error copy; Retry reloads it | "B6 shows the error state and retries" |
| 7 | Without `users.manage` (org), A8 renders in place | Playwright: "B6 shows Access denied without users.manage" |
| 8 | "Show more" appends the next page and keeps focus | "B6 loads the next page of invitations" |
| 9 | Rows become cards under 768 | Playwright: "B6 shows invitations as cards on a phone" |
| 10 | No serious or critical axe violation in both themes at 1440, 768 and 390 | Playwright: "B6 passes accessibility checks in both themes" |

**Open questions**

Approved by the user on 19 Nov 2026 (02 §12):

- Q2 · A second organisation admin (P51): added the way the first is, by the CellScribe team through `cs_operator`, in the MVP. A way inside the product is decided with the J3 spec (backlog B27).
- Q3 · Invitation lifetime (P45): 7 days (with A2-Q1).

Settled in the group review (main thread, 19 Nov 2026):

- Q1: B6 lists this workspace's invitations and opens O12 to send, so J3 and B6 share one form [INV · B6, O12].
- Q6, roles (was a second "Q2"; renumbered in 1C, overlays): O12 offers the seven workspace roles, Field engineer only with `field`; no organisation admin, since an invitation names a workspace role [07b · 1].
- Q4: this workspace's invitations only; J3 lists the organisation's.
- Q5: `core.invitation` gets `created_at`, the time it was sent (07b §1); the endpoint is fixed with the contract at step 2.5.

**Built in batch 3.2** (25 Nov 2026):

- Expired invitations read "Expired {date}" (copy proposed, P186). Dates wrap instead of being cut. A list that answers 404 shows A9; a 429, and a reload that fails over rows already read, show an alert toast.
- After a send, focus goes to the header's "Invite people"; after the last page of "Show more", to the list.

# D14 · Change proposal

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02. The V2 sources say little: this spec keeps to what they say and puts every other question in section 13.

## 1. Identity

| | |
| --- | --- |
| ID and name | D14 · Change proposal |
| Route | `/w/[workspaceId]/change-proposals/[proposalId]`, route group `(app)`, inside the app frame (C1) [06b · D14] |
| Release | V2, flag `change_proposals` [06b · Flags]. With the flag off the route is Page not found (A9) |
| Label | confirmed [INV · D14; PLAN · Functionality map]. The layout, the fields beyond "a drafted parameter change and its rollback" and the endpoints are **inferred** |
| Can see it | `change_proposals.read`: Readers [07b · 4] |
| Can act on it | Approve or reject: `approvals.decide.change_draft`, Reviewer by default [07b · 4; ARCH · Security, Roles]; whether the author may approve their own proposal arrives in `allowed_actions`, never worked out in the web [06 §8; 02 · P33] |

## 2. Reference

Not designed. It follows "Review and compose · F5 Reply review" [patterns · F5]: board `reference/extracted/boards/f5-reply-review.html`, screenshots `reference/screenshots/f5-reply-review--midnight.png` and `--daylight.png`: a main column of content to review, and a side card that decides. The conditions table follows D4's compact table [board D4]; the waiting-for-approval pill and the approver line follow E7 [patterns · E7]. The header with breadcrumbs follows E6, D4 and F5 [patterns · Page header].

## 3. Purpose, entry points and exits

Show a drafted parameter change and its rollback, and let a reviewer approve or reject it. Nothing is pushed to the network [INV · D14; PLAN · Functionality map].

- The agent tool `draft_parameter_change` drafts a change and its rollback; it is draft only and always needs approval [ARCH · Agent tools]. The draft is a typed, versioned `change_draft` and its approval is a `workflow.approval` of that subject type [07b · 1].
- **Entry points.** D13's "Send for approval" [06b · D14]; a change draft in E7 [INV · E7]; the approval request email M8 [INV · M8; 06b · M8].
- **Exits.** Approve or reject returns to where the person came from: E7 when they came from E7 or M8, D13 otherwise (`?from=`; Q2). "Reject" asks for a reason in O7 [INV · O7]. The cell opens D5 (V1) only when that flag is on.

## 4. Layout

Inside the app frame (C1); main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header with breadcrumbs:** the crumbs ("Energy-saving advisor › Change proposal" from D13, "Approvals › Change proposal" from E7), 8 below them the title row, a Mist meta line; the status pill at the end [patterns · Page header].
2. **Body:** a row that wraps, gap 20, aligned to the top.
   - **Main column**, `flex: 2 1 600px`, gap 16: three cards.
     - **The change**: the summary, the cells, the window, and a compact table "Parameter" · "Now" · "Proposed".
     - **The rollback**: a compact table "Parameter" · "Back to", and a Mist line saying when to use it.
     - **KPIs that must hold**: D4's compact table "KPI" · "Limit" · "Now" (the guardrails, when the proposal came from D13).
   - **Decision card** `aside`, `flex: 1 1 340px`, padding 18 × 20, gap 14, with a primary-tinted border while it waits for the person [board D4 Note card]: title "Your decision" and a pill; a "Written by CellScribe" label row with the written-at time; who must approve and why, and since when; a plain info Banner "Nothing is changed on the network."; "Approve" (primary) and "Reject" (secondary).

## 5. Components

- Kit: PageHeader, Breadcrumbs, Card, Table (compact), Pill (primary "Waiting for you", neutral, success, warning, outline), Banner (info, warning), Button (primary, secondary), Toast, Skeleton, LoadingState, ErrorState, `WaitingForApproval`, `NotEnoughData`, `ActionButton`, `Gate` [06 §8; components].
- Overlay O7 for the rejection reason. No new component.
- Code home: feature `changes` [06b · D14]: `components/change-proposal-view.tsx`, `components/parameter-change-table.tsx`, `components/proposal-decision-card.tsx`, `services/change-proposals-service.ts` (`.mock.ts`, `.http.ts`), `store/change-proposals-store.ts` in the workspace's store registry, `hooks/use-change-proposal.ts`. The decision calls the approvals service of the `approvals` feature through the store, not directly [06 §2.2]. The `changes` feature calls the approvals store (where that call lives is 06 Q20). Copy in `changes`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Summary | string | — | the title, such as "Sleep mode on NR_0412_2, 01:00 to 05:00 {zone}" | `GET /v1/workspaces/{workspaceId}/change-proposals/{proposalId}` → `summary` (**inferred**) | `features/changes/mocks/change-proposals.fixtures.ts` · `proposalWaiting` |
| Cells | array: cell name, site name | — | "NR_0412_2 · site name"; more than three fold into "and {n} more" with a tooltip | the same, `cells` (**inferred**) | `proposalWaiting` |
| Parameter changes | array of `{ parameter, current, proposed, rollback_value }` | the parameter's own unit | "Now" and "Proposed" as the API gives them; the rollback table reads `rollback_value`. Parameter names are vendor terms and are not translated (Q3) | the same, `parameters` (**inferred**; from the draft's `body jsonb` [07b]) | `proposalWaiting` |
| Guardrails | array of `{ kpi_name, limit, now }` | KPI's own unit | as D13 | the same, `guardrails` | `proposalWaiting` |
| Written by, written at | string; RFC 3339, UTC | — | "Written by CellScribe", "17 Nov 2026 · 23:10 {zone}" | the same, `written_by`, `created_at` [07b `agent.draft`] | `proposalWaiting` |
| Status | enum `pending`, `approved`, `rejected`, `expired` | — | the pill (section 8) | the same, `status` (from the approval: pending, decided, expired; decision approved or rejected [07b]) | `proposalWaiting`, `proposalApproved`, `proposalRejected`, `proposalExpired` |
| Must approve | display text, and a reason | — | "Reviewers approve change drafts." Display text from the API; the web never compares roles [0009 · C13] | the same, `approval.required_roles`, `approval.why` (the reason the item waits) | `proposalWaiting` |
| Requested at, expires at | RFC 3339, UTC | — | "Waiting since 17 Nov 2026 · 23:10", "Expires 24 Nov 2026" | the same, `approval.requested_at`, `approval.expires_at` [07b] | `proposalWaiting` |
| Decision | enum `approved`, `rejected`; decided by, decided at, reason | — | "Approved by {name} on 18 Nov 2026 · 09:05" | the same, `approval.decision`, `.decided_by`, `.decided_at`, `.reason_label` (the rejection reason, apart from `why`) | `proposalApproved`, `proposalRejected` |
| Allowed actions | string[]: `approve`, `reject` | — | enables the buttons [F3] | the same, `allowed_actions` | `proposalWaiting`; `proposalOwnAuthor` (none) |
| Version, content hash | integer; string | — | sent with the decision so a changed proposal is not approved | the same, `version`, `approval.content_hash` [07b] | every fixture |
| Workspace time zone | IANA zone | — | named wherever a time shows | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.reviewer` |

Writes: `POST /v1/workspaces/{workspaceId}/approvals/{approvalId}/decision` [04 §4] with `{ decision, reason, content_hash }` and an `Idempotency-Key` (the endpoint is named in [DID · Endpoints, "POST /approvals/{id}/decision"]; its body is **inferred**). Scenarios: default `proposalWaiting`, empty (does not apply), partial `proposalPartial`, slow, error (503), no permission (403), not found (404).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Approve | Primary "Approve" | `POST …/decision` with `approved`; the status becomes Approved; nothing is sent to the network | `approvals.decide.change_draft`, and `approve` in `allowed_actions` | none: it is an internal sign-off and changes nothing on the network (Q4) | Toast "Approved · {summary}"; the decision card shows who and when | Alert toast "Couldn't record the approval" with "Retry"; 409 or 412: banner "This proposal changed since you opened it. It now shows the latest version." and the store reloads |
| Reject | Secondary "Reject" | Opens O7; on confirm, `POST …/decision` with `rejected` and the reason | the same, and `reject` in `allowed_actions` | O7 (a reason is required) [INV · O7] | Toast "Rejected · {summary}" | O7 keeps the reason; alert toast "Couldn't record the rejection" with "Retry" |
| Go back | Breadcrumb or the browser | Returns to D13 or E7 per `?from=` | anyone who can see it | none (a decision is a single click, so no unsaved input exists) | — | — |
| Open the cell | Cell name | Opens D5 | `cells.read`, only with the V1 flag | none | D5 opens | Plain text when the flag is off |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus: "You wrote this proposal, so someone else must decide it." is shown only when the API's `allowed_actions` omits the action and gives that reason; the web never decides it [06 §8; 02 · P33].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default, waiting | `status` pending (default scenario) | Crumbs "Energy-saving advisor › Change proposal". Title "{summary}". Meta line "Written by CellScribe on {day} · {time} {zone}". Pill (primary, clock) "Waiting for you". Card titles "The change", "The rollback", "KPIs that must hold". Table headers "Parameter", "Now", "Proposed", "Back to". Decision card: "Your decision", "Waiting since {day} · {time} {zone}", "{requiredRoles} approve this. {why}". Banner "**Nothing is changed on the network.** Approving records the sign-off only." Buttons "Approve", "Reject" |
| Waiting, not for this person | pending, no decision action | Pill (neutral, clock) "Waiting for approval". Decision card title "Waiting for approval", line "{requiredRoles} must approve this since {day}." Buttons hidden |
| Approved | `status` approved | Pill (success, check) "Approved". Banner (success) "**Approved by {name}** on {day} · {time} {zone}. Nothing was changed on the network." |
| Rejected | `status` rejected | Pill (neutral, `circle-x`) "Rejected", as E7's board draws decisions (05 §11 keeps the outline pill for Not enough data). Banner "**Rejected by {name}** on {day} · {time} {zone}." with the reason as a Mist line "Reason: {reason_label}" |
| Expired | `status` expired | Pill (warning, triangle) "Expired". Banner (warning) "**This proposal expired** on {day}. Ask CellScribe for a new one from the advisor." |
| Own proposal | `allowed_actions` omits both | Buttons disabled with the reason of section 7 |
| Loading | first load (slow scenario) | Three cards and the decision card in skeleton (a 20 title line, three 40-high rows each); `aria-busy="true"` |
| Error | the read fails | Critical icon and "Couldn't load the proposal" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry" |
| Partial data | `partial` names a part (partial scenario) | Warning banner above the cards: "**Some KPI values are missing.** They show a dash; the rest is current." The guardrail cell shows "—" with "Not measured". Approve stays enabled |
| Not enough data | the proposal has no guardrails | `NotEnoughData`, outlined pill: "Not enough data" · "No KPI guardrails were set for this change. Check them before you approve." |
| Not found | 404 | Page not found (A9) in place |
| No permission | no `change_proposals.read`, or 403 | Access denied (A8) in place. A reader without the decision capability sees the page with the buttons disabled and their reason |
| Conflict | 409 or 412 | The warning banner of section 7; the store reloads |
| Success | decision recorded | The toast and the status banner |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Empty, Stale, Offline and Validation do not apply: a proposal exists or is not found; the only input, the reason, is O7's.

## 9. Overlays and emails

- **O7 Reject with reason**: a short list of reasons and a note; the reason is stored [INV · O7]. Whether the reasons for a change differ from a reply's is Q5.
- O14 Session ending at the root; the frame's O1 to O4 (C1) [06 §4]. O4's help for this page: "A drafted change and the steps to undo it. Approving records the decision only. CellScribe does not change the network."
- Email: M8 Approval request is sent to the person who must approve when the proposal is created [INV · M8]; its link opens this page [06b · M8]. No other email.
- Live updates: the store reloads on mount; the status refreshes when the events store reports a decision [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The cards and the decision card side by side (they need 960) |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the decision card wraps above the cards, so the decision stays in view |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the decision card above the cards; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Tables scroll inside their cards, minimum 480 wide, or become label-and-value cards, as the Tables board draws them. "Approve" and "Reject" are full width, stacked, in a bar fixed above the bottom bar |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout [06 §4]; reduced motion: fade.
- When a decision is recorded, the status pill and banner swap without motion. O7 opens with the dialog preset and the scrim fades (`--dur-panel`); reduced motion: fade only. Toasts slide over `--dur-panel`; reduced motion: fade. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` with the summary. Each card is a `section` labelled by its title (`h2`); the tables have captions ("Parameter changes", "Rollback", "KPIs that must hold"). The decision card is an `aside` named "Your decision".
- Keyboard order: breadcrumbs, the cards' tables, then "Approve" and "Reject". O7 traps focus, closes on Escape, and returns focus to "Reject". A disabled button stays focusable and exposes its reason through the tooltip and `aria-describedby`.
- A decision is announced in a `role="status"` region ("Approved", "Rejected"); a failure is `role="alert"`. Status is icon plus word [MP 6.11]. `--focus-ring` on every control; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `change_proposals` off the route is A9 | "D14 is not found with the flag off" |
| 2 | The change, its rollback and its guardrails show in three cards with the headers of section 8 | "D14 shows the change and its rollback" |
| 3 | The banner "Nothing is changed on the network." shows in every status | "D14 states that nothing is pushed to the network" |
| 4 | Approve posts the decision with the content hash and an idempotency key, then shows Approved | "D14 approves a proposal" |
| 5 | Reject opens O7, needs a reason and posts it | Playwright: "D14 rejects a proposal with a reason" |
| 6 | With no decision action in `allowed_actions`, both buttons are disabled, focusable, with a reason | "D14 explains the disabled decision buttons" |
| 7 | A 409 or 412 shows the conflict banner and reloads | "D14 reloads after a conflict" |
| 8 | Approved, rejected, expired, error, not-found and no-permission states show their copy | "D14 shows its states" |
| 9 | The decision card moves above the cards at 1024 and below | Playwright: "D14 reorders the decision card on small widths" |
| 10 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "D14 passes accessibility checks in both themes" |

**When V2 is planned:**

- **Q1 · Edit.** The inventory says "Approve or reject". E7 lists "approve, edit, reject" for other items. Options: (a) approve or reject only; (b) add an edit of the proposed values. Recommendation: (a); an edit needs a form and the sources give no fields.
- **Q2 · Return target.** Where a decision returns to is not in the sources. Options: (a) E7 or D13, per `?from=`; (b) always E7. Recommendation: (a).
- **Q3 · The parameters.** Parameter names, units and value shapes are vendor terms that no source lists (backlog B14). The fixture uses a sleep-mode switch and its window, flagged **proposed**. Recommendation: agree the first parameters with a senior RF engineer.
- **Q4 · Confirmation.** Approving a change is a consequential decision, but it pushes nothing. Options: (a) no confirmation, as other approvals; (b) a confirm step naming the cells. Recommendation: (a).
- **Q5 · Reasons for O7.** Whether a change draft has its own list of rejection reasons is not in the sources. Recommendation: the shared list, plus a note.
- **Q6 · After approval.** The sources say nothing is pushed automatically. What happens next (the engineer applies the change elsewhere, then registers it in D9 for verification in V1) is not stated. Recommendation: show the status only, until a source says more.
- **Q7 (architect) · Data and endpoints.** No endpoint reads a proposal [04 · 9.3]. The path above is **inferred**. Whether a proposal is an `agent.draft` of kind `change_draft` with a linked approval [07b · 1], and the shape of `parameters`, are fixed with the contract at step 2.5.
- **Q9 · Cell page.** The link to D5 is live only with the V1 flag; the D5 spec fixes the route.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q8 · Own proposal.** The API decides in `allowed_actions` whether the author may approve (P33).

**Built in batch 3.9** (7 Dec 2026), on mock data behind its flag: the three cards, the decision card, the phone action bar, `?from=` and the reject dialog (O7 now knows `change_draft`). Section 13's recommendations are followed, and the parameters are placeholders until Q3 is agreed. Built differently: after a decision the page stays and shows the result (section 7 and criterion 4) instead of returning as section 3 says (P271). Not tested: criterion 9 (the order at 1024 and below), criterion 10 (accessibility scans), the live API.

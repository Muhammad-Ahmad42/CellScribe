# B5 · Setup checklist

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | B5 · Setup checklist |
| Route | `/w/[workspaceId]/setup`, route group `(app)`, inside the app frame (C1) [06b · B5] |
| Release | MVP (no flag). The "Import sites and cells" step shows only with `sites_and_cells` (V1) [INV · B; 06b · Flags] |
| Label | inferred [INV · B5]. Which steps are required, how a step's state is known and the endpoints are approved (P49) or **inferred** (Q1 to Q3) |
| Can see it | `settings.manage`: Workspace admin [07b · 4]. The creator of a workspace is its admin member [0009 · C4] |
| Can act on it | Start, Resume or Open a step: the view capability of the step's page (section 7). Skip and Undo skip: `settings.manage` and the step's `allowed_actions` [F3]. Finish setup: `settings.manage`. Copy the address: anyone who can see it |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" [patterns · E7]: board `reference/extracted/boards/e7-approvals.html`, screenshots `reference/screenshots/e7-approvals--midnight.png` and `--daylight.png`. Each step is an E7 item card; the side card takes the place of "Who approves what", with RuleRow and IconTile [05 §10.1]. Pills and the empty, error and loading forms follow the Cards board [board cards; 02 · P12].

## 3. Purpose, entry points and exits

Show each setup step with its state, so the admin can resume a step, skip an optional one and finish setup [INV · B5].

- Setup reuses screens instead of copying them: data sources (J7), upload (E3) with file mapping (J8), data health (E4); schedules (J12) and the action library (J13) are their own pages; Site and cell import (J9) joins in V1 [INV · B, B5].
- **Entry points.** B3, after it creates the workspace, with `?created=1`; the empty state of Home (D1) [06b · B5; INV · B]; a step's page through "Back to setup" (Q6); the address typed.
- **Exits.** Each step's page (J7, E3 or J8, E4, J12, J13, B6; J9 in V1); "Finish setup" opens Setup complete (B7) once the required steps are done [06b · B7]; any page through the frame's navigation.

## 4. Layout

Inside the app frame (C1); main as the shell gives it: at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Ready banner** (only after B3): a success Banner across the main width [components · Banner].
2. **Page header**, plain (as E7): the title and a Mist line; "Finish setup" (primary) at the end [patterns · Page header].
3. **Body**: a row that wraps, gap 20, aligned to the top [patterns · E7].
   - **Step list**, `flex: 2 1 600px`: an ordered list of step cards, 12 apart. Each card is E7's item card: wraps, centred, gap 14 × 20, padding 16 × 18. In it: an IconTile (40); a text block (`flex: 1 1 300px`): a label row ("Step 1 · Required", `text-label` Mist), the title (600 14/20), a description (`text-secondary` Mist); a state block (`flex: 0 1 240px`): the Mist label "State", a pill, one Mist line; the actions at the end (`ms-auto`, gap 8): a secondary small button, then a tertiary small one.
   - **Side card** `aside`, `flex: 1 1 300px`, padding 18 × 20, gap 10: the title "Workspace mailbox" and a Mist 12/16 line; the address (500, wraps anywhere) with a small IconButton to copy it; a RuleRow for the time zone; a compact info Banner; a tertiary small button to J10.

Step icons (lucide, proposed; mapped at step 2.2): `mail` connect data, `upload` first file, `activity` data health, `calendar-clock` schedule, `book-open-check` action library, `user-plus` invite, `map-pin` sites and cells.

## 5. Components

- Kit: PageHeader, Card, IconTile and RuleRow (approved, P14), Pill (success, neutral, outline), Button (primary; secondary and tertiary, small), IconButton (small), Tooltip, Banner (success, info, warning), Toast, Skeleton, LoadingState, ErrorState, `ActionButton` for the disabled form with its reason and `Gate` [06 §8]. No new component.
- Code home: feature `workspaces`: `components/setup-checklist.tsx`, `components/setup-step-card.tsx`, `components/workspace-mailbox-card.tsx`, `services/setup-service.ts` (`.mock.ts`, `.http.ts`), `store/setup-store.ts` in the workspace's store registry [06 §6.3], `hooks/use-setup-steps.ts`. Step copy and targets live in one table in `lib/` of the feature, keyed by step. Copy in `setup`.

## 6. Data

One read serves B5 and B7, composed by one router from the owning modules' services, so the `workspaces` feature imports no other feature [07 §3, rule 3; 06 §2.2; 02 · P39].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspace name | string | — | in the line and the ready banner | `GET /v1/me` → `workspaces[].name` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.setupAdmin` (**proposed**: an organisation admin who created North region and is its admin member); `meFixtures.workspaceAdminOnly` (no `users.manage`) |
| Workspace time zone | string, IANA zone | — | "Asia/Riyadh · UTC+03:00" [board inputs]; every time on the page is in this zone, which the side card names | `GET /v1/me` → `workspaces[].time_zone` | `meFixtures.setupAdmin` ("Asia/Riyadh") |
| Steps: key | enum `connect_data`, `first_file`, `data_health`, `schedule`, `action_library`, `invite_team`, `sites_and_cells` (V1) | — | picks the copy, icon and page (section 7) | `GET /v1/workspaces/{workspaceId}/setup` → `steps[].key` (**inferred**) | `features/workspaces/mocks/setup.fixtures.ts` · `setupHalfway` |
| Steps: required | boolean | — | "Required" or "Optional" in the label row | the same, `steps[].required` (approved values, P49) | `setupHalfway` |
| Steps: state | enum `to_do`, `waiting`, `done`, `skipped`, `unknown` | — | the pill (section 8) | the same, `steps[].state`, computed by the API (approved rules, P49) | `setupNew`, `setupHalfway`, `setupRequiredDone`, `setupAllDone`, `setupPartial` |
| Steps: done at | RFC 3339, UTC | — | "18 Nov 2026 · 09:40" in the workspace zone [05 §4.3] | the same, `steps[].done_at` | `setupHalfway` |
| Steps: skipped by, skipped at | display name; RFC 3339 | — | "Skipped by {name} on 18 Nov 2026" | the same, `steps[].skipped_by`, `steps[].skipped_at` | `setupHalfway` (action library skipped) |
| Steps: target | a navigation ID and its params | — | the page the step opens; `data_health` carries `loadId`; `first_file` names J8 when the mapping needs work | the same, `steps[].target` (**proposed** shape) | `setupHalfway` (load `019a8c3e…`) |
| Steps: allowed actions | string[]: `skip`, `unskip` | — | shows Skip or Undo skip [F3] | the same, `steps[].allowed_actions` | `setupHalfway` |
| Progress | integers `done`, `total` | steps | "{done} of {total} steps done", ICU plural | the same, `progress` | `setupHalfway` (2 of 6) |
| Required done | boolean | — | wakes "Finish setup" | the same, `required_done` | `setupRequiredDone` (true) |
| Mailbox address | string | — | 500, wraps anywhere | the same, `running.mailbox.address` | `setupHalfway` ("kpi-reports@mail.cellscribe.example") |
| Parts not read | string[] | — | the partial banner | the same, `partial` | `setupPartial` (`invite_team`) |
| Version | integer | — | `If-Match` on a skip | the same, `version` | every fixture |

Writes: `PATCH /v1/workspaces/{workspaceId}/setup/steps/{stepKey}` with `{ "skipped": true }` or `false` and `If-Match` (**inferred**; Q3). Scenarios: default `setupHalfway`, empty `setupNew` (nothing done; a checklist always has its steps), partial `setupPartial`, slow, error (503), no permission (403).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Start, Resume or Open a step (the inventory's "Resume a step") | Secondary "Start" (to do), "Resume" (skipped), tertiary "Open" (done or unknown) | Opens the step's page with `?from=setup` (Q6): `connect_data` J7; `first_file` E3, or J8 when the target says so; `data_health` E4 for `loadId`; `schedule` J12; `action_library` J13; `invite_team` B6; `sites_and_cells` J9 (V1) [06b · B5] | The target's view capability: J7 `sources.read`, E3 `files.upload`, J8 `sources.read`, E4 `loads.read`, J12 `schedules.read`, J13 `library_actions.read`, B6 `users.manage` (org), J9 `cells.read` [06b; 07b · 4] | none | The page opens | Disabled with its reason when the capability is missing; "Upload a first file first" while `data_health` waits |
| Skip an optional step | Tertiary "Skip" | `PATCH … { skipped: true }`; the step shows Skipped; audited as an admin action [INV · J14] (inferred) | `settings.manage`, and `skip` in `allowed_actions` | none: it can be undone | Toast "Step skipped · {stepTitle}" with "Undo" | Alert toast "Couldn't skip the step" with "Retry"; 412: the conflict banner |
| Undo skip | Tertiary "Undo skip" on the card, or "Undo" in the toast | `PATCH … { skipped: false }`; the step returns to its state | `settings.manage`, and `unskip` | none | Toast "Step back on the checklist · {stepTitle}" | Alert toast "Couldn't undo the skip" with "Retry" |
| Finish setup | Primary "Finish setup" | Opens B7 | `settings.manage`; wakes when `required_done` is true | none | B7 opens | Disabled until then, reason "Finish the required steps first" |
| Copy the address | IconButton "Copy the address" | Writes the address to the clipboard | anyone who can see it | none | Toast "Address copied" | Alert toast "Couldn't copy. Select the address and copy it." |
| Open email agent settings | Tertiary "Open email agent settings" | Opens J10 | `agent_settings.read` | none | J10 opens | Disabled with its reason when missing [06 §8] |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus; a missing capability's reason is built from `required_roles`, display text from the API, whose place is fixed at step 2.5 [06 §8; 07 §5].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | steps loaded (default scenario) | Title "Setup checklist". Line "{workspaceName} · {done} of {total} steps done". Button "Finish setup". Steps, each title then description: "Connect data" · "Send the daily OSS reports to the workspace mailbox, then test it."; "Upload a first file" · "Upload a recent KPI export and map its columns to the KPI model."; "Check data health" · "See what the file holds: missing values, outages and missing cell-days."; "Set the schedule" · "Choose when the daily report goes out and who receives it."; "Review the action library" · "Check the actions suggested for each cause, with your senior engineer."; "Invite the team" · "Invite the people who will review notes, approve replies and read reports."; V1 "Import sites and cells" · "Import each cell with its site, cluster, region, coordinates and band." Label row "Step {n} · Required" or "Step {n} · Optional" |
| Step pills | per step | Done: success pill with a check, "Done", line "{date} · {time}". To do: neutral pill with a circle, "To do". Waiting: neutral pill with a clock, "Waiting", line "Needs a first file". Skipped: outline pill, "Skipped", line "Skipped by {name} on {date}" |
| Side card | always | Title "Workspace mailbox"; line "CellScribe reads the reports sent here." [board inputs]; the address; RuleRow "Time zone" · "{zone} · UTC{offset}"; Mist line "Local days and report times follow this zone."; info banner "**Allowlist.** Mail from senders not on the allowlist is held in quarantine." [INV · F7, J10]; tertiary "Open email agent settings" |
| Loading | first load (slow scenario) | The header line, six step cards and the side card in skeleton (a 40 tile, 12, 24 and 12 lines, a pill block); `aria-busy="true"` |
| Error | the read fails (error scenario) | In the list column: critical icon and "Couldn't load the checklist" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry"; the side card shows "Couldn't load the mailbox", and the one Retry reloads both |
| Partial data | `partial` names steps (partial scenario) | Warning banner above the list: "**Some steps couldn't be checked.** They show a dash; the rest is current." The step shows "—" and "Couldn't check this step"; its "Open" still works |
| No permission | no `settings.manage` (no-permission scenario) | Access denied (A8) in place. A step whose page the person cannot open: its button disabled with the reason, such as "Organisation admins can do this step" from `required_roles` |
| Success | `created=1` after B3 | Success banner: "**{workspaceName} is ready.** Start with the required steps." The parameter leaves the address after the first render, so a reload does not repeat it |
| Conflict | 412 on a skip | Warning banner: "This checklist changed since you opened it. It now shows the latest state." The store reloads |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Empty does not apply (the empty scenario returns `setupNew`). Not enough data, Stale, Waiting for approval, Offline and Validation do not apply: no figures, data age, approval or form.

## 9. Overlays and emails

- O14 Session ending at the root; the frame's O1 to O4 (C1) [06 §4].
- O4's help for this page: "Each step opens the page where you do it. Finish the required steps to complete setup; the optional ones can wait."
- No overlay of its own. No email.
- Live updates: the store reloads on mount, keeping the old data on screen, and when the events store reports a change to a resource behind a step; the event names are fixed with the contract [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The list and the side card side by side (they need 920); in each card the state block and the actions sit on the text's row or wrap under it, as E7's cards do |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the side card wraps under the list; cards as on desktop |
| Tablet, 768 to 1023 | The menu sheet; the side card under the list; page padding 24 [02 · DS4]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Each card stacks: tile and text, then the state block, then the actions on a full-width row. The header's "Finish setup" sits under the line at full width. The side card follows the list |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout's template [06 §4]; reduced motion: fade.
- Toasts slide in and out (`--dur-panel`); reduced motion: fade. Tooltips fade over `--dur-menu`.
- A pill that changes after a reload swaps without motion. Cards do not lift: they are not clickable as a whole. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Setup checklist". The steps are an `ol` named "Setup steps"; each card is an `article` labelled by its title (`h2`), which reads with its label row, pill word and line, so state never rests on colour [MP 6.11].
- Keyboard order: the ready banner, "Finish setup", each step's buttons in order, the side card's copy button, the J10 button. Disabled buttons stay focusable and expose the reason through the tooltip and `aria-describedby`.
- The copy button is labelled "Copy the address"; the result toast uses `role="status"` (failure `role="alert"`). The ready banner is `role="status"`.
- `--focus-ring` on every control; AA in Midnight and Daylight; cards and the side card turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The six MVP steps show in the inventory's order with the label, title, description and pill of section 8 | "B5 lists the six setup steps in order with their state" |
| 2 | The J9 step shows only when `sites_and_cells` is on | "B5 shows Import sites and cells only with the V1 flag" |
| 3 | Each step's button opens its page with `?from=setup`; Check data health opens E4 for the load in its target | Playwright: "B5 opens each step's page" |
| 4 | Skip shows only on optional steps the API allows; a skip sends `PATCH` with `If-Match` and shows the toast with Undo | "B5 skips an optional step and offers Undo" |
| 5 | "Finish setup" stays disabled with its reason until `required_done`, then opens B7 | "B5 disables Finish setup until the required steps are done" |
| 6 | A step the person may not open shows its button disabled, focusable, with the reason | "B5 explains a step the role cannot open" |
| 7 | After B3, the ready banner shows once and `created` leaves the address | "B5 shows the ready banner once after creating the workspace" |
| 8 | Copy writes the address and shows "Address copied" | "B5 copies the mailbox address" |
| 9 | The partial scenario shows the warning banner and a dash on the named step | "B5 marks steps it could not check" |
| 10 | A failed read shows the error copy and Retry; a 412 on skip shows the conflict banner and reloads | "B5 shows the error state and retries" and "B5 reloads after a conflict" |
| 11 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "B5 passes accessibility checks in both themes" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "B5 at the test widths" |

**Open questions**

Approved by the user on 19 Nov 2026 (02 §12):

- Q1 · Required and optional steps (P49): Connect data, Upload a first file, Check data health and Set the schedule are required; Review the action library, Invite the team and, in V1, Import sites and cells are optional.
- Q2 · Step-state rules (P49), computed by the API, with no "Mark as done" button: Connect data is done when a source has passed its test in J7 or delivered a file; Upload a first file, when a first load exists (J8 is the target while the columns do not map); Check data health waits until a load exists and is done once a run starts from E4's Continue; Set the schedule, when an active schedule exists; Review the action library, when it holds an action that is not retired; Invite the team, when this workspace has an invitation.

For a later step:

- **Q3:** the endpoints, and where a skip is kept, are fixed with the contract at step 2.5.

Settled in the group review (main thread, 19 Nov 2026):

- Q4: adding the OSS sender to the allowlist is part of Connect data, and J7 links to J10's allowlist (inferred: the first report would otherwise be held in quarantine); the J7 and J10 specs follow.
- Q5: the MVP site and group upload (P27) sits inside Connect data; J9 becomes its own step in V1.
- Q6: steps open with `?from=setup`, and their pages show "Back to setup"; those specs follow.
- Q7: B5 to B7 mark Settings as the current area.

**Built in batch 3.2** (25 Nov 2026):

- After a 412 the checklist is read again first; the banner shows only if that worked, else the alert toast (section 7).
- The mock keeps a created workspace over B3's full load, in mock builds only (ADR 0018). The end-to-end flow is `e2e/b5-end-to-end.spec.ts`.

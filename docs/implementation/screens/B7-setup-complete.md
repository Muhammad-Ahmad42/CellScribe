# B7 · Setup complete

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | B7 · Setup complete |
| Route | `/w/[workspaceId]/setup/complete`, route group `(app)`, inside the app frame (C1) [06b · B7] |
| Release | MVP (no flag) |
| Label | inferred [INV · B7]. What "the first report" means and the mailbox states are **proposed** (Q1, Q2); the endpoint is B5's **inferred** read |
| Can see it | `settings.manage`: Workspace admin [07b · 4] |
| Can act on it | Go to Home: any of `loads.read`, `reports.read`, `approvals.read`, `issues.read`, Home's view [06b · Rail areas]. Back to the checklist: `settings.manage`. Open data sources: `sources.read`. Open schedules: `schedules.read` [07b · 4] |

## 2. Reference

Not designed. It follows "Result summary · E6 Analysis results" [patterns · E6]: board `reference/extracted/boards/e6-analysis-results.html`, screenshots `reference/screenshots/e6-analysis-results--midnight.png` and `--daylight.png`, for the header with breadcrumbs and the stat cards (one tinted). The schedule's wording follows D1's "Latest report" card: "Next: tomorrow 07:00", "Sent 07:00 to the Optimisation team" [board d1-home]. The disconnected mailbox copy is the Dialogs and feedback board's [board dialogs-and-feedback].

## 3. Purpose, entry points and exits

Show what now runs in the workspace (mailbox and schedule) and when the first report arrives, then hand over to Home [INV · B7].

- **Entry points.** B5 "Finish setup", once its required steps are done [06b · B7]; the address typed, which shows the "not finished" state until then.
- **Exits.** "Go to Home" opens D1 [INV · B7]. "Back to the checklist" opens B5 while an optional step is open. "Open data sources" (J7) when the mailbox is disconnected. "Open schedules" (J12) when more schedules exist than the card lists.

## 4. Layout

Inside the app frame (C1); main as the shell gives it, 20 at the top under breadcrumbs [patterns · shell].

1. **Page header with breadcrumbs:** the crumbs, the title row, a Mist meta line that names the time zone; "Back to the checklist" (secondary, only while an optional step is open) then "Go to Home" (primary) at the end [patterns · Page header].
2. **Info banner** across the main width, only while an optional step is open.
3. **Three stat cards** in a grid `repeat(auto-fit, minmax(min(240px, 100%), 1fr))`, gap 16; each card padding 16 × 18, gap 6: a Mist label (`text-label`), the value, then one or two lines (`text-secondary`) [patterns · E6].
   - **Mailbox:** the address as the value (500 14/20, wraps anywhere), a pill, a line.
   - **Schedule:** the first schedule's name (600 14/20), its cadence and recipients, its formats; with more schedules, "and {count} more" and a tertiary "Open schedules".
   - **First report**, the tinted card: the date and time (`text-head-count`, tabular), a line.

## 5. Components

- Kit: PageHeader, Breadcrumbs, Card (default and tint), Pill (success, critical), Banner (info), Button (primary; secondary; tertiary small), Skeleton, LoadingState, EmptyState (the full-page form with an icon in a tinted circle, P12), ErrorState. No new component.
- Code home: feature `workspaces`: `components/setup-complete-summary.tsx`, `components/running-mailbox-card.tsx`, `components/running-schedule-card.tsx`, `components/first-report-card.tsx`; the setup store and service of B5. Cadence, format and time wording in `lib/format`. Copy in `setup`.

## 6. Data

All from B5's read, `GET /v1/workspaces/{workspaceId}/setup` (**inferred**), part `running`, composed from the owning modules [07 §3, rule 3]. Times are RFC 3339 in UTC, shown in the workspace zone [DID · Conventions; 06 §12].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspace name, time zone | string; IANA zone | — | meta line "Here is what now runs in {workspaceName}. Times are in {zone}." | `GET /v1/me` → `workspaces[].name`, `time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.setupAdmin` (B5): "North region", "Asia/Riyadh" |
| Required done | boolean | — | the "not finished" state when false | `…/setup` → `required_done` | `features/workspaces/mocks/setup.fixtures.ts` · `setupRequiredDone` (true), `setupHalfway` (false) |
| Optional steps open | step keys, from `steps[]` with `required` false and state not `done` | — | the banner and "Back to the checklist" | `…/setup` → `steps[]` | `setupRequiredDone` (action library skipped, invite to do) |
| Mailbox address | string | — | the Mailbox value | `…/setup` → `running.mailbox.address` | `setupRequiredDone` ("kpi-reports@mail.cellscribe.example") |
| Mailbox state | enum `connected`, `disconnected` | — | pill (**proposed**, Q2) | `…/setup` → `running.mailbox.state` | `setupRequiredDone` (connected); `setupMailboxDisconnected` |
| Last email | RFC 3339 or null | — | "Last email 18 Nov 2026 · 08:38", or "No email yet" | `…/setup` → `running.mailbox.last_received_at` | `setupRequiredDone` (05:38Z) |
| Disconnected at | RFC 3339 or null | — | "Disconnected at {time}" | `…/setup` → `running.mailbox.disconnected_at` | `setupMailboxDisconnected` |
| Schedule name | string | — | the Schedule value | `…/setup` → `running.schedules[].name`, from `delivery.schedule` [07b §1] | `setupRequiredDone` ("Daily KPI report") |
| Cadence and time | enum `daily`, `weekly`, `monthly`; local time `HH:mm`; weekday; day of month | — | "Every day at 07:00" · "Every Monday at 07:00" · "On day 1 of each month at 07:00" | `…/setup` → `cadence`, `at_local`, `weekday`, `month_day` | `setupRequiredDone` (daily, 07:00) |
| Recipient list | string | — | "to {listName}" | `…/setup` → `running.schedules[].recipient_list_name` | `setupRequiredDone` ("Optimisation team") |
| Formats | string[]: `xlsx`, `pdf` | — | "Excel and PDF", "Excel", "PDF" [02 · S9] | `…/setup` → `running.schedules[].formats` | `setupRequiredDone` (both) |
| More schedules | integer | schedules | "and {count} more" | count of `running.schedules` beyond the first | `setupTwoSchedules` |
| First report | RFC 3339 or null | — | "Thu 19 Nov 2026 · 07:00" | `…/setup` → `running.first_report_at`, computed by the API (Q1) | `setupRequiredDone` (`2026-11-19T04:00:00Z`) |
| Parts not read | string[] | — | a dash with its reason on that card | `…/setup` → `partial` | `setupCompletePartial` (`schedules`) |

Scenarios: default `setupRequiredDone`, empty `setupHalfway` (not finished), partial `setupCompletePartial`, slow, error (503), no permission (403).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Go to Home | Primary "Go to Home" [INV · B7] | Opens D1, `/w/{workspaceId}` (client navigation in the same workspace) | any of Home's view capabilities | none | D1 opens | — (navigation only) |
| Back to the checklist | Secondary "Back to the checklist", while an optional step is open | Opens B5 | `settings.manage` | none | B5 opens | — |
| Open data sources | Tertiary on the Mailbox card, when disconnected | Opens J7 | `sources.read` | none | J7 opens | Disabled with its reason when missing [06 §8] |
| Open schedules | Tertiary on the Schedule card, with more schedules, or with none | Opens J12 | `schedules.read` | none | J12 opens | Disabled with its reason when missing |
| Open the checklist | The "not finished" state's button | Opens B5 | `settings.manage` | none | B5 opens | — |

B7 writes nothing: setup counts as finished while the required steps stay done (Q3).

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | required steps done (default scenario) | Crumbs "Setup checklist › Setup complete". Title "Setup complete". Meta line "Here is what now runs in {workspaceName}. Times are in {zone}." Mailbox card: label "Mailbox", the address, success pill with a check "Connected", line "Last email {date} · {time}" or "No email yet". Schedule card: label "Schedule", "{scheduleName}", line "{cadence} · to {listName}", line "{formats}". First report card (tinted): label "First report", "{weekday} {date} · {time}", line "Goes out once that day's KPI file arrives." Button "Go to Home" |
| Optional steps open | an optional step is not done | Info banner: "**{count, plural, one {# optional step is open} other {# optional steps are open}}.** You can finish {count, plural, one {it} other {them}} from the checklist at any time." Secondary "Back to the checklist" in the header |
| Mailbox disconnected | `running.mailbox.state` is `disconnected` | Critical pill with its icon "Disconnected"; line "Disconnected at {time}. A workspace admin must reconnect it." [board dialogs-and-feedback]; tertiary "Open data sources" |
| No schedule | `running.schedules` is empty | Schedule card: "No schedule yet" and tertiary "Open schedules"; First report card: "—" and the Mist reason "No schedule yet" |
| Loading | first load (slow scenario) | The meta line and the three cards in skeleton (a 12 label, a 24 value, a 12 line each); `aria-busy="true"` |
| Empty: not finished | `required_done` is false (empty scenario) | The full-page empty form: a `list-checks` icon in a tinted circle, "Setup isn't finished" · "Some required steps are still open." · "Open the checklist" |
| Error | the read fails (error scenario) | Critical icon and "Couldn't load what's running" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry" |
| Partial data | `partial` names a part (partial scenario) | On that card: "—" and "Couldn't read this part. Try again in a moment." with "Retry"; the other cards stay |
| No permission | no `settings.manage`, or 403 (no-permission scenario) | Access denied (A8) in place |

Not enough data, Stale, Waiting for approval, Offline, Validation and Success do not apply: the page shows settings, not figures or data age, holds no form, and is itself the end of setup.

## 9. Overlays and emails

- O14 Session ending at the root; the frame's O1 to O4 (C1). O4's help for this page: "This page shows what now runs in the workspace. Times are in the workspace time zone."
- No overlay of its own. B7 sends no email. The schedule it shows sends the Scheduled report (M4) at its times [INV · M4]; a daily report 30 minutes late raises the Service alert (M10) to the workspace admin [INV · M10].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Three cards in a row |
| Laptop, 1024 to 1279 | The icon rail; three cards in a row (each at least 240) |
| Tablet, 768 to 1023 | The menu sheet; two cards in a row and the third below; padding 24 [02 · DS4]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16; one card per row; the header buttons sit under the meta line at full width, "Go to Home" first |

## 11. Motion

- The page-change preset from the workspace layout's template; reduced motion: fade.
- No celebration and nothing that loops [MP 8.1]. Skeletons pulse, still under reduced motion. Cards do not lift: they are not clickable as a whole.

## 12. Accessibility

- `main` holds an `h1` "Setup complete"; the breadcrumbs are a labelled `nav`. Each card is a `section` labelled by its label, as an `h2`.
- Every time reads with its zone: the meta line names it, and the first report's time carries it for screen readers (VisuallyHidden " Asia/Riyadh time").
- Pills carry an icon and a word; the disconnected line says what to do [MP 6.11].
- Keyboard order: the crumbs, "Back to the checklist", "Go to Home", the banner, then each card's button. `--focus-ring` on each. AA in both themes; the tinted card keeps its fill and the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The Mailbox card shows the address, its state and the last email time | "B7 shows the mailbox with its state" |
| 2 | The Schedule card shows name, cadence, time, recipients and formats | "B7 shows the schedule in plain words" |
| 3 | The First report card shows the time in the workspace zone, and the meta line names the zone | "B7 names the workspace time zone beside the first report time" |
| 4 | "Go to Home" opens D1 | Playwright: "B7 opens Home from Go to Home" |
| 5 | With an optional step open, the banner and "Back to the checklist" show; with none, both are gone | "B7 shows the open optional steps" |
| 6 | Before the required steps are done, the "not finished" state shows and opens B5 | Playwright: "B7 sends an unfinished setup back to the checklist" |
| 7 | A disconnected mailbox shows the critical pill, its line and "Open data sources" | "B7 explains a disconnected mailbox" |
| 8 | A part named in `partial` shows a dash with its reason; the rest stays | "B7 marks a part it could not read" |
| 9 | A failed read shows the error copy; Retry reloads it | "B7 shows the error state and retries" |
| 10 | Without `settings.manage`, A8 renders in place | Playwright: "B7 shows Access denied without settings.manage" |
| 11 | No serious or critical axe violation in both themes at 1440, 768 and 390 | Playwright: "B7 passes accessibility checks in both themes" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "B7 at the test widths" |

**Open questions**

Settled in the group review (main thread, 19 Nov 2026), as proposed:

- Q1: "the first report" is the earliest next run of an active schedule, computed by the API as `first_report_at` from `delivery.schedule.next_due_at` [07b §1], sent as M4 [INV · M4]; the line "Goes out once that day's KPI file arrives" is inferred from [DID · Other flows] and [INV · M10].
- Q2: a hosted mailbox is `connected` or `disconnected`, with the last email time; "setting up" is added only if B3's Q7 needs it.
- Q3: finishing writes nothing; setup counts as finished while the required steps stay done.

**Built in batch 3.2** (25 Nov 2026):

- A step that could not be checked counts as open, as section 8 words it (backlog B72).

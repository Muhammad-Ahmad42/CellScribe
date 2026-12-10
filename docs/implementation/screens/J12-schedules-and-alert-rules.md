# J12 · Schedules and alert rules

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J12 · Schedules and alert rules [INV · J12] |
| Route | `/w/[workspaceId]/settings/schedules`, route group `(app)`, inside the app frame (C1) with Settings current; the settings menu's "Workspace" group with this entry current [06b · J12; C1 §4.4]. Query: `?tab=alert-rules`; absent or `schedules`, the Schedules tab [06b · J12]; `?from=setup` from B5's step [B5 · Q6] |
| Release | MVP (no flag) |
| Label | confirmed [INV · J12; PLAN · Functionality map, "Schedules and alert rules"]. The tables `delivery.schedule` and `delivery.alert_rule` are **inferred** [07b · 1]; no source endpoint exists [04 §9.3], so the endpoints are **inferred**; what each kind of report covers is approved, P81 (J12-Q1) |
| Can see it | `schedules.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. A care agent or a field engineer gets A8 |
| Can act on it | Create, edit, pause and resume schedules and alert rules: `schedules.manage` (WA) [07b · 4]. Open the last report (G2): `reports.read`. Open recipient lists (J11): `recipient_lists.read`. Back to setup (B5): `settings.manage`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" [patterns · E7]:
- E7's Tabs with counts, and its item cards [E7 §4.2], one card per schedule or rule: they are few, and each carries a sentence of when, what and to whom.
- The form opens in the kit Drawer, as J9's row editor and F7's detail below 1280 do [board dialogs-and-feedback].
- The fields follow the Inputs board, whose "Daily report" group draws "Every day at 07:00" [board inputs]. The time is the browser's own time input, as E1's day filter uses the browser's date input [02b §1].
- Boards: `reference/extracted/boards/e7-approvals.html`, `inputs.html`, `dialogs-and-feedback.html`, `cards.html`. Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `e7-approvals--daylight.png`, `inputs--midnight.png`, `inputs--daylight.png`, `dialogs-and-feedback--midnight.png`.

## 3. Purpose, entry points and exits

Send reports on their own at set times, and email a list when a group's KPI crosses a limit [INV · J12; PLAN · Functionality map].

| Kind | When | What goes out | Source |
| --- | --- | --- | --- |
| Daily schedule | Every day at a local time; 07:00 in the export | M4, with the Excel or the PDF, to the schedule's list | [INV · J12, M4; board inputs; G1 §6] |
| Weekly schedule | A weekday at a local time | M4 | [INV · J12] |
| Monthly schedule | A day of the month at a local time | M4 | [INV · J12] |
| On demand | Not here: O10 builds it once; its optional schedule then lists here | — | [02 · N16; INV · O10] |
| Alert rule | A group's daily figure crosses the rule's limit | M5 to the rule's list | [INV · J12, M5; 02 · DM2, DM6] |

- Reports go out in Excel and PDF [02 · S9], and a PDF is light unless asked for dark [02 · I10].
- The scheduler only enqueues: `schedule_due`, then `report` and `send`; `alert_check` runs once the day's files load (inferred: the MVP holds daily facts only [02 · DM2]) [07 §7; ARCH · Runtime services].
- B5's "Set the schedule" is done while an active schedule exists (approved, P49); pausing the last one puts the step back to To do.
- **Entry points.** The settings menu; B5's "Set the schedule", with `?from=setup` [B5 §7]; G1's "Open schedules" [G1 §7]; D1's and B7's "Open schedules" [D1 §8; B7 §7]; the address typed.
- **Exits.** "Last sent" opens G2; "Open recipient lists" opens J11; "Back to setup" opens B5.

## 4. Layout

Inside C1: main at most 1180, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Schedules and alert rules" first. The drawer opens at every width, since the content column leaves no room for a side card.

1. **Settings menu**: the `SettingsMenu` column (240) from 1024; below, the `disclosure` variant above the content column.
2. **Content column**, taking the rest of main with no narrower cap: 864 at 1440, 724 at 1280, 652 at 1024. A stack, gap 20 (`gap-page-region`), holding items 3 and 4.
3. **Page header**, plain, first in the content column: with `from=setup`, a small tertiary "Back to setup" with `chevron-left` above the title, as E4 places it [E4 §4]; the title and a Mist line; at the end the open tab's primary, "Create a schedule" or "Create an alert rule". The row is 50 high.
4. **Banner slot, tabs and panel**: the banner slot (view only); the Tabs, "Schedules · {n}" and "Alert rules · {n}", 40 high on a hairline; the panel, a stack, gap 12: a head row with the Mist 12/16 hint "Times in Asia/Riyadh · UTC+03:00" at its end, then the cards. Active cards come first, by their next time; paused ones follow (inferred).
5. **The schedule card**, E7's item card: a Card that wraps, centred, gap 14 × 20, padding 16 × 18 [E7 §4.2].
   - IconTile 40 with `calendar-clock`, B5's schedule icon.
   - Text block: the label row ("Daily report", "Weekly report" or "Monthly report" in `text-label` Mist, then the state Pill `sm`); the name, a button that opens the drawer, 600 14/20; the meta line, Mist 13/20, tabular: when, what it covers, to which list, which formats.
   - "Next", in E7's "Why it waits" place: the label, the next time or who paused it, then "Last sent {time}" as a `Link` to G2.
   - Actions: secondary small "Edit"; tertiary small "Pause", or secondary small "Resume".
6. **The alert rule card**: the same, with IconTile `bell-ring`; the title "{group} · {KPI} below {limit}" or "above {limit}"; the meta "Checked each day · to {list}"; the block "Last sent", then the time or "Not sent yet".
7. **The schedule form**, in the kit Drawer (`w-drawer`, 480, `glass`, from the inline end, full height, its own scroll): the head ("Create a schedule" or "Edit {name}") and the small close IconButton; the fields, 16 apart, in order:
   - "Name".
   - "How often": radio rows Every day, Every week and Every month, each with its Mist line.
   - "Day", a Select, for a weekly schedule; "Day of the month", a Select, for a monthly one.
   - "Time": an Input with `type="time"`.
   - "Covers": radio rows "All cells" and "Chosen groups"; with the second, the groups as Checkboxes under it, by kind.
   - "KPIs": "All KPIs" and "Chosen KPIs", the same way.
   - "Sends to": a Select, with a tertiary small "Open recipient lists" under it.
   - "Formats": Checkboxes "Excel" and "PDF"; with PDF, the SegmentedControl "PDF look".
   - "Wait for files": Checkboxes of the sources that expect a file every day, and an Input `type="number"` "Wait up to (minutes)", 0 to 360, 90 by default (ADR 0010 · E4-Q3). Help: "If a file is late, the report waits up to this long, then goes out marked partial."
   - The foot: primary "Create the schedule" or "Save changes", tertiary "Cancel".
8. **The alert rule form**, in the same Drawer:
   - "Group", a Select; "KPI", a Select.
   - "Alert when it", a SegmentedControl.
   - "Limit", an Input with `type="number"` and `inputmode="decimal"`, the KPI's unit in its label.
   - "Sends to"; the foot.

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `SettingsMenu` (C1), `Tabs`, `Card`, `IconTile`, `Pill` (success, neutral; `sm`), `Button` (primary, secondary, tertiary; small), `IconButton` (small), `Link`, `Drawer`, `Field`, `Input` (with the browser's own time control), `Select`, `Checkbox` and its radio form (as B2 uses it), `SegmentedControl`, `Banner` (warning, critical), `ViewOnlyBanner`, `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. No new component.
- Icons, proposed and mapped at step 2.2 [05 §9]: `calendar-clock`, `bell-ring`, `circle-check`, `circle-pause` (F1's paused), `chevron-left`, `x`.
- Code home, feature `reports` [06 §2.2]:
  - `components/`: `schedules-tabs.tsx`, `schedule-card.tsx`, `alert-rule-card.tsx`, `schedule-drawer.tsx`, `schedule-form.tsx`, `alert-rule-form.tsx`, `cadence-fields.tsx`, `scope-fields.tsx`, `formats-fields.tsx`.
  - `schemas/`: `schedule-schema.ts`, `alert-rule-schema.ts`.
  - `services/`: `schedules-service.ts` and `alert-rules-service.ts`, each with `.mock.ts` and `.http.ts`. The groups and KPIs come through the shared service E2-Q5 settles; until then `mocks/groups.fixtures.ts` and `mocks/kpis.fixtures.ts` hold E2's values. The list choices read J11's store, in the same feature.
  - `store/`: one per service, in the workspace's registry [06 §6.3]; `hooks/`.
  - `lib/`: `report-labels.ts`, G1's, for the cadence and scope text; `schedules-query.ts` (nuqs: `tab`, `from`). Copy namespace `reports`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Schedules | page of schedules | — | cards, as section 4 orders them | `GET /v1/workspaces/{ws}/schedules` (**inferred**; `delivery.schedule` [07b · 1]) | `features/reports/mocks/schedules.fixtures.ts` · `schedulesFixtures.northRegion` (four, below); `.empty`; `.allPaused` |
| `id`, `name` | uuid; string | — | the card's title; truncated with a tooltip [MP 7] | `data[].id`, `.name` | below |
| `cadence` | enum `daily`, `weekly`, `monthly` | — | the label row; the "when" text | `cadence` [07b · 1] | below |
| `at_local` | `HH:MM`, in the workspace zone | — | "07:00", 24-hour, tabular | `at_local` [07b · 1] | 07:00 [board inputs; G1 §6] |
| `weekday` | integer 1 to 7, Monday first (inferred) | — | "Every Monday at 07:00" | `weekday` [07b · 1] | 1; 7 |
| `month_day` | integer 1 to 28 (approved, P81) | — | "On the 1st of each month at 07:00" | `month_day` [07b · 1] | 1 |
| `scope` | `{ groups: "all" or { id, name }[], kpis: "all" or { slot, name }[] }` | — | "All cells"; group names joined with ", ", from three on "{first} and {n} more" (G1's); KPIs show in the drawer only | `scope` [07b · 1: groups, KPI slots] | all; "North cluster" |
| `recipient_list` | `{ id, name, kind }` | — | "to Optimisation team" | `recipient_list_id`, with the name (**inferred**) | below |
| `formats`, `pdf_theme` | `xlsx`, `pdf`; `light` or `dark` | — | "Excel and PDF", "Excel", "PDF"; "PDF, dark" when dark | `formats` [07b · 1; 02 · S9]; `pdf_theme` (**inferred**: I10 makes light the default, and a schedule must say which; 07b has no column) | below |
| `wait_sources`, `wait_minutes` | `{ id, name }[]` of sources that expect a daily file; integer 0 to 360, default 90 | minutes | "Waits up to 90 min for Daily OSS file" | `wait_sources`, `wait_minutes` (**inferred**; the schedule names the sources it waits for and the wait, ADR 0010 · E4-Q3; the columns are fixed with the contract) | `schedulesFixtures.northRegion`: 90 and the daily OSS source |
| `next_due_at` | RFC 3339, UTC; null while paused | — | "19 Nov · 07:00"; the year when not this year | `next_due_at` [07b · 1] | below |
| `paused_at`, `paused_by` | RFC 3339; `{ id, name }` | — | "Paused by {name} on {date}" | `paused_at` [07b · 1]; `paused_by` (**inferred**) | 10 Nov, "Ali Example" |
| `last_report` | `{ id, sent_at }`, or null | — | "Last sent 18 Nov · 07:00", a link to G2; null: "Not sent yet" | (**inferred**, from `delivery.report`) | below |
| `version` | integer | — | `If-Match` | `version` [07b · 1] | 3 |
| Alert rules | page of rules | — | cards | `GET /v1/workspaces/{ws}/alert-rules` (**inferred**; `delivery.alert_rule` [07b · 1]) | `features/reports/mocks/alert-rules.fixtures.ts` · `alertRulesFixtures.northRegion` (three, below); `.empty` |
| `group`, `kpi` | `{ id, name }`; `{ slot, name, unit }` | — | the title | `group_id`, `slot` [07b · 1], with their names (**inferred**) | below |
| `operator`, `threshold` | enum `below`, `above`; decimal, at most two places | the KPI's unit | "below 70%", "above 2%", "below 50 Mbps"; tabular | `operator`, `threshold` [07b · 1] | below |
| `last_fired_at` | RFC 3339, or null | — | "18 Nov · 06:45"; null: "Not sent yet" | `last_fired_at` [07b · 1] | below |
| Groups | `{ id, kind, name, cell_count }[]` | cells | "North cluster · 214 cells", under "Regions", "Clusters", "Vendors", "Custom" [E2 §6] | `GET …/groups` (**inferred**, as E2; E2-Q6) | `features/reports/mocks/groups.fixtures.ts` · `groupsFixtures.list` (E2's: "North cluster", "South cluster", "Central"); `.none` |
| KPI catalogue | `{ slot, code, name, unit }[]` | — | "PSCell change success · %" | `GET …/kpis` [DID · Endpoints] | `features/reports/mocks/kpis.fixtures.ts` · `kpisFixtures.catalogue` (the seven of the mock-api skill) |
| List choices | J11's lists: internal and approved | — | the Select | J11's read, in the same feature | `recipientListsFixtures.northRegion` |
| Session | zone, capabilities, flags | — | the hint; gates | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` (acts), `.setupAdmin` (B5's, from setup), `.twoWorkspaces` (Manager: view only), `.viewer`, `.careAgent` (A8) |
| Error | `AppError`; `errors[]` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.contentChanged` (412), and new `.alertRuleExists` (409) |

Fixtures, all fake, against `clockFixtures.referenceMorning` (Wednesday 18 Nov 2026 · 08:40 Asia/Riyadh), matching G1's reports [G1 §6]:
- **Schedules.** "Daily KPI report": every day at 07:00, all cells and KPIs, to the Optimisation team, Excel and PDF (light); next 19 Nov 04:00 UTC; last sent 18 Nov 04:00 UTC, the report G1 calls "Daily KPI report · 17 Nov". "Weekly KPI report": Mondays at 07:00, all cells, Excel; next 23 Nov; last sent 16 Nov. "Monthly KPI report": the 1st at 07:00, all cells, PDF (light); next 1 Dec; last sent 1 Nov. "North cluster weekly": Sundays at 08:00, North cluster, to RAN optimisation, Excel; paused by "Ali Example" on 10 Nov; last sent 8 Nov.
- **Alert rules.** North cluster, PSCell change success, below 70%, to RAN optimisation, last sent 18 Nov 03:45 UTC (06:45). South cluster, call drop rate, above 2%, to the Optimisation team, not sent yet. Central, DL throughput, below 50 Mbps, to the Transport team, last sent 11 Nov 03:50 UTC, paused by "Ali Example" on 12 Nov.

**Field rules** (Zod; server `errors[]` land on the same fields; input kept) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Name | required; 2 to 80 characters (**proposed**) | "Enter a name for the schedule" · "Use 2 to 80 characters" |
| Day, Day of the month | required for that cadence | "Choose a day" · "Choose a day of the month" |
| Time | required, `HH:MM` | "Enter a time, such as 07:00" |
| Covers, KPIs | "All", or at least one chosen | "Choose at least one group, or All cells" · "Choose at least one KPI, or All KPIs" |
| Sends to | required; an approved internal list | "Choose a recipient list"; 422: "That list can't receive reports yet. Choose another." |
| Formats | at least one | "Choose Excel, PDF or both" |
| Wait up to | integer 0 to 360 | "Use 0 to 360 minutes" |
| Group, KPI | required | "Choose a group" · "Choose a KPI" |
| Limit | required; a number with at most two decimals | "Enter a limit" · "Use at most two decimals" |
| | for a KPI in %, 0 to 100; otherwise 0 or more | "Enter a limit between 0 and 100" · "Enter a limit of 0 or more" |
| A rule | 409 from the API (**proposed**: one rule per group, KPI and condition) | Banner in the form: "A rule for this group, KPI and condition already exists." |

Defaults: "How often" starts at Every day, "Time" at 07:00, "Covers" and "KPIs" at All, "Formats" at Excel, "PDF look" at Light [02 · I10]. While the person has not typed a name, it follows the cadence: "Daily KPI report", "Weekly KPI report" or "Monthly KPI report", as G1 titles reports (proposed).

**6.1 Writes** (all **inferred**)
- **Create:** `POST …/schedules` with every field and an `Idempotency-Key` made once per click [06 §6.4] → 201 with `next_due_at`.
- **Edit:** `PATCH …/schedules/{scheduleId}` with the changed fields, `If-Match` and an `Idempotency-Key` → 200.
- **Pause and resume:** `POST …/schedules/{scheduleId}/pause` or `/resume` with `If-Match` and an `Idempotency-Key` → 200, with `paused_at` and `next_due_at`. Pausing twice changes nothing.
- **Alert rules:** the same under `…/alert-rules`; 409 `/problems/alert-rule-exists`.
- The API refuses an external list (J11-Q1) or a list not yet approved, and a group or KPI that no longer exists (422 on the field).
- Each write is audited [ARCH · Audit trail].
- **Mocks** change the in-memory copy [06 §7]. B5's mock reads its own fixture; the live API works the step out from the data (P49).
- **Live updates:** 07 §8 names no schedule event. The schedules store follows `report.sent`, which moves "Last sent" [07 §8], and `reset`, and refetches when the page regains focus (inferred).
- **Scenarios:** default; empty; error (503); slow; no permission (403); partial and stale return the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Switch tab | A tab; arrow keys between tabs | Shows the panel; sets `?tab=`, replacing the history entry, as E7; the header's primary follows | `schedules.read` | none | The panel shows | Its own error state |
| Create a schedule | Primary "Create a schedule"; the empty state's button | Opens the empty form in the drawer | `schedules.manage` | none | Focus on "Name" | Disabled with its reason |
| Edit | The card's name, or secondary small "Edit" | Opens the form with the schedule's values; for a reader, the same fields read only | `schedules.read`; saving needs `schedules.manage` | none | Focus on the drawer's heading | The drawer's error state |
| Create the schedule, Save changes | Primary in the form | 6.1; the drawer closes; the card shows | `schedules.manage` | none | Toast "Schedule created · {name} · next {date} · {time}" or "Schedule saved · {name}"; with `from=setup`, its action "Back to setup" | Section 8; input kept |
| Cancel, Close | Tertiary "Cancel", the close button, Escape, the scrim | Closes the drawer | — | the unsaved-changes guard when changed [06 §10] | Focus returns to the trigger | — |
| Pause | Tertiary small "Pause" | 6.1; nothing goes out until resumed | `schedules.manage` | none: it can be undone | Toast "Schedule paused · {name}" with "Undo" | Alert toast "Couldn't pause the schedule. The request timed out." with "Retry" |
| Resume, Undo | Secondary small "Resume", or "Undo" in the toast | 6.1 | `schedules.manage` | none | Toast "Schedule resumed · {name} · next {date} · {time}" | Alert toast "Couldn't resume the schedule." with "Retry" |
| Create an alert rule | Primary "Create an alert rule"; the empty state's button | Opens the empty rule form | `schedules.manage`; at least one group | none | Focus on "Group" | Disabled with its reason, such as "No groups yet" |
| Save a rule | Primary "Create the alert rule" or "Save changes" | 6.1 | `schedules.manage` | none | Toast "Alert rule created · {group} · {KPI}" or "Alert rule saved" | Section 8 |
| Pause, resume a rule | As for a schedule | 6.1 | `schedules.manage` | none | Toast "Alert rule paused · {group} · {KPI}" with "Undo"; "Alert rule resumed · {group} · {KPI}" | As for a schedule |
| Open the last report | "Last sent {time}" | Opens G2 | `reports.read` | none | G2 opens | Plain text without it |
| Open recipient lists | Tertiary small under "Sends to" | Opens J11 | `recipient_lists.read` | the guard | J11 opens | Hidden without it |
| Back to setup | Tertiary small above the title | Opens B5 | `settings.manage` | the guard | B5 opens | Disabled with its reason |
| Retry | An error state's "Retry" | Loads that part again | as the part | none | The part fills | The error stays, with its reference |

- A busy button shows its loading form and the card's other buttons wait, so one click sends one request [06 §8]. A disabled action stays focusable with its reason on hover and focus, from `required_roles` [0009 · C13].
- There is no delete: the inventory names create, edit and pause [INV · J12].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, Schedules | the read answers | Title "Schedules and alert rules". Line "When reports go out on their own, and when a group's KPI sends an alert". Button "Create a schedule". Tabs "Schedules · 4", "Alert rules · 3". Hint "Times in Asia/Riyadh · UTC+03:00". Cards: "Daily report" · Pill "Active" · "Daily KPI report" · "Every day at 07:00 · All cells · to Optimisation team · Excel and PDF" · "Next" · "19 Nov · 07:00" · "Last sent 18 Nov · 07:00" · "Edit" · "Pause". "Weekly report" · "Weekly KPI report" · "Every Monday at 07:00 · All cells · to Optimisation team · Excel" · "23 Nov · 07:00" · "Last sent 16 Nov · 07:00". "Monthly report" · "Monthly KPI report" · "On the 1st of each month at 07:00 · All cells · to Optimisation team · PDF" · "1 Dec · 07:00" · "Last sent 1 Nov · 07:00" | default |
| Paused | `paused_at` set | Pill "Paused"; "Next" · "Paused by Ali Example on 10 Nov"; "Resume". "North cluster weekly" · "Every Sunday at 08:00 · North cluster · to RAN optimisation · Excel" · "Last sent 8 Nov · 08:00" | default |
| Default, Alert rules | `?tab=alert-rules` | Button "Create an alert rule". Cards: "Alert rule" · "Active" · "North cluster · PSCell change success below 70%" · "Checked each day · to RAN optimisation" · "Last sent" · "18 Nov · 06:45". "South cluster · Call drop rate above 2%" · "Checked each day · to Optimisation team" · "Not sent yet". "Paused" · "Central · DL throughput below 50 Mbps" · "to Transport team" · "11 Nov · 06:50", then "Paused by Ali Example on 12 Nov" | default |
| Schedule form | the drawer is open | Head "Create a schedule", or "Edit {name}". "Name". "How often": "Every day" · "Covers the day before."; "Every week" · "Covers the seven days before the day it goes out."; "Every month" · "Covers the previous calendar month." (approved, P81). "Day" (Monday to Sunday); "Day of the month" ("1st" to "28th"). "Time", help "In the workspace time zone, Asia/Riyadh · UTC+03:00." "Covers": "All cells", "Chosen groups"; "KPIs": "All KPIs", "Chosen KPIs". "Sends to", help "Lists and their members are set in Recipient lists."; "Open recipient lists". "Formats": "Excel", "PDF"; "PDF look": "Light", "Dark". Buttons "Create the schedule" or "Save changes", "Cancel" | default |
| Rule form | the drawer is open | Head "Create an alert rule", or "Edit the alert rule". "Group", "KPI" (options "PSCell change success · %"), "Alert when it": "Falls below", "Rises above"; "Limit ({unit})", help "CellScribe checks each group's daily figure once the day's files load."; "Sends to". Buttons "Create the alert rule" or "Save changes", "Cancel" | default |
| From setup | `from=setup` | "Back to setup" above the title; the create toast offers "Back to setup" | `meFixtures.setupAdmin` |
| Loading | first load | Tab labels with a 16-wide Skeleton for each count; three cards in skeleton, as E7's (a 40 tile, 12, 20 and 12-high lines, a 240 block, two 32-high button blocks); `aria-busy="true"` | slow |
| Empty, schedules | none | In the panel, the Cards board's form [02 · P12]: "No schedules yet" · "Create the daily schedule, so the report goes out on its own each morning." · small secondary "Create a schedule", disabled with its reason without `schedules.manage` | `.empty`; empty |
| Empty, alert rules | none | "No alert rules yet" · "Create a rule to email a list when a group's KPI crosses a limit." · small secondary "Create an alert rule" | `alertRulesFixtures.empty` |
| No groups | the workspace has none | "Chosen groups" and the rule form's "Group" unavailable, with the line "No groups yet. A workspace admin adds them with the site and group upload in Data sources." [E2 §8]; "Create an alert rule" disabled with the same reason | `groupsFixtures.none` |
| No list | no approved internal list | Under "Sends to": "No approved list yet. Create one in Recipient lists, and another workspace admin approves it." with "Open recipient lists" | `recipientListsFixtures.empty` |
| Error | a read fails | In the panel: ErrorState "Couldn't load the schedules" or "Couldn't load the alert rules" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry" | error |
| Error, a choice list | groups, KPIs or lists fail in the form | Under that field: "Couldn't load the groups", "Couldn't load the KPIs" or "Couldn't load the recipient lists", with a small tertiary "Retry"; the rest of the form works [E2 §8] | partial |
| Rate limited | 429 | On a read, as Error with "Too many requests. Try again in {seconds} seconds."; on a write, an alert toast with the same line | `problemFixtures.rateLimited` |
| Validation | Zod, or `errors[]` | The messages of section 6 under their fields; focus on the first invalid field | `.alertRuleExists` |
| Saving | a write runs | The button's loading form; a status region says "Saving the schedule" or "Saving the alert rule" | slow |
| Error on save | 5xx or a time-out | Critical Banner in the drawer: "Couldn't save the schedule. Your input is kept. Try again." (or "the alert rule"). Time-out: "The request timed out. Try again; it won't be created twice." | error, then Save |
| Changed | 412 | Warning Banner in the drawer: "**This schedule changed since you opened it.** Your changes are kept. Save again to replace it, or cancel to see the latest." (or "This alert rule") | `problemFixtures.contentChanged` |
| Write refused | 403 on a write | Alert toast "You don't have access to change schedules."; `/v1/me` refreshes | `problemFixtures.forbidden` on a write |
| Not found | the schedule or rule is gone (404) | Status toast "That schedule no longer exists. The list is up to date."; the drawer closes | `problemFixtures.notFound` |
| View only | no `schedules.manage` | `ViewOnlyBanner`: "**View only.** Ask your admin for a role that can change schedules and alert rules." Actions disabled with their reasons; the drawer read only | `meFixtures.twoWorkspaces`, `.viewer` |
| No permission | no `schedules.read`, or 403 on the first read | A8 in place [06 §3.3] | no permission |
| Success | a write is done | The toasts of section 7 | default, then an action |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Offline | J12 holds settings: its times are when things run, not data age, and it shows no KPI figures or approvals; offline is the field app's [06 §9] | stale behaves as default |

## 9. Overlays and emails

- No overlay of its own. A pause can be undone and nothing is deleted, so O13 does not apply. The drawer is a kit part, not an O overlay. The frame's O1 to O4, and O14 at the root; the form's input is kept as a draft under P35.
- O4's help (proposed): "Set when reports go out on their own and who gets them, and which group limits send an alert. Times follow the workspace time zone."
- **Emails.** J12 sends none itself. Each schedule sends M4 at its time, with the Excel or PDF, to its list; its link opens G2 [INV · M4; 06b · Emails]. Each active rule sends M5 to its list when its group crosses the limit; the link opens E6 of the latest run, filtered to the group, in the MVP [06b · Emails; 06 Q16].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the menu first, with cards in the content column beside it, 20 apart (864, or 724 at 1280); the drawer over the page from the inline end, with the scrim |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]; content 652 at 1024; a card's actions take their own row when they don't fit |
| Tablet, 768 to 1023 | Menu sheet, padding 24; the settings menu as the full-width secondary Button "Schedules and alert rules", first in the order, with the content column under it; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. The tab list scrolls sideways and keeps the selected tab in view. A card: the tile and the text on the first row, then "Next", then the actions at full width. The drawer takes the full width and height; the form's buttons stack at full width, the primary first |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise [C1] | Fade |
| Tabs, segments, buttons | select, press, hover | Colour at `--dur-fast`; the underline moves at once | The same |
| Drawer | open and close | Slides from the inline end at `--dur-panel`, `ease-enter`, and out with `ease-exit`, as P55 sets for sheets; the scrim fades with it | Fade |
| Cadence fields | the cadence changes | "Day" or "Day of the month" appears at once | The same |
| A paused card | after Pause | Its Pill and line change at once; the cards reorder without motion | The same |
| Busy button, toasts | a write | The icon spins; toasts slide in and out | Still icon; fade |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- `h1` "Schedules and alert rules"; document title "Schedules and alert rules · CellScribe". The settings menu is `nav aria-label="Settings"` with `aria-current="page"`.
- Tabs (Radix): a `tablist` named "Schedules and alert rules"; the "·" in a tab is `aria-hidden`, so a tab reads "Schedules, 4".
- Cards are a list of `article`s labelled by their title. Names keep the visible label first [WCAG 2.5.3]: "Edit Daily KPI report", "Pause Daily KPI report", "Resume North cluster weekly". State Pills read as words.
- Times are `time` elements; the zone is in the hint and in each time's accessible name, such as "19 Nov, 07:00, Asia/Riyadh time" (P59's rule).
- The drawer is `role="dialog"` with `aria-modal="true"`, named by its heading; focus moves into it, is trapped, Escape closes, and focus returns to the trigger.
- "How often", "Covers", "KPIs" and "Formats" are `fieldset`s with their `legend`; a field that appears for one cadence is announced by moving into it in order, not by a live region. "Alert when it" is a `group` with `aria-pressed` segments. "Limit" names its unit in the label.
- Errors: `aria-invalid` and `aria-describedby`; the first invalid field takes focus. Toasts `role="status"`, failures `role="alert"`.
- Keyboard order: the settings menu, "Back to setup", the header's primary, the tabs, each card's title then its buttons; then the drawer. `--focus-ring` on each; AA in both themes; cards and the drawer solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each schedule shows its kind, state, name, when, what it covers, its list, its formats, the next time and the last report, in the workspace zone | "J12 lists schedules with their next time" |
| 2 | Each alert rule shows its group, KPI, condition and limit with its unit, its list and when it last sent | "J12 lists alert rules with their limits" |
| 3 | `?tab=` restores the tab on reload; an unknown value opens Schedules; the header's primary follows the tab | "J12 keeps its tab in the URL" |
| 4 | Creating a schedule sends one request with an idempotency key, with Every day at 07:00, all cells, Excel and a light PDF as the defaults | Playwright: "J12 creates the daily schedule" |
| 5 | Choosing Every week shows "Day", and Every month shows "Day of the month" from the 1st to the 28th | "J12 shows the fields for each cadence" |
| 6 | Each rule of section 6 shows its message under its field and keeps the input | "J12 checks the schedule and alert rule forms" |
| 7 | Pause and Resume send `If-Match`; the toast's Undo resumes | "J12 pauses and resumes a schedule" |
| 8 | With no group, "Chosen groups" and the rule form are unavailable with E2's line; with no approved list, "Sends to" says so | "J12 explains missing groups and lists" |
| 9 | An external or unapproved list is not offered in "Sends to" | "J12 offers approved internal lists only" |
| 10 | With `from=setup`, "Back to setup" shows, and the create toast offers it | Playwright: "J12 returns to setup after creating a schedule" |
| 11 | 412, 409, 403 and 404 give section 8's copy; 5xx keeps the input and a retry reuses the key | "J12 handles a failed save" |
| 12 | A `report.sent` event updates "Last sent" without a reload | "J12 updates the last report on report.sent" |
| 13 | Without `schedules.manage`, view only with a read-only drawer; without `schedules.read`, A8 | "J12 shows view only and Access denied" |
| 14 | Loading, both empty states and both error states show their copy | "J12 shows its empty and error states" |
| 15 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10; the drawer traps focus | Playwright: "J12 at the test widths" |
| 16 | No serious or critical axe violation in both themes, on both tabs and with each form open | Playwright: "J12 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**
- **J12-Q1 · P81:** a daily report covers the day before; a weekly one the seven days before it goes out; a monthly one the previous calendar month, sent on a day from the 1st to the 28th; any local time.
- **J12-Q2 · P81:** no "Weekdays only" in the MVP. Schedules run every day.
- **J12-Q3 · P81:** the agent's daily reply and the 07:00 scheduled report both go out; the two may use different lists.

**For the architect, at the start of Phase 2 (02b §3):**
**Settled by ADR 0010 (20 Nov 2026):**
- **J12-Q4 · ADR 0010 (E4-Q3):** split: each source says whether a file is expected daily; the schedule names the sources it waits for and the wait. A file is late 30 minutes past its usual arrival; the schedule waits 90 minutes by default, settable from 0 to 360. The form has the two fields. Per P111, a report that can't be built sends nothing.

**Open after ADR 0010:** **J12-Q4a** · whether weekly and monthly schedules use the same wait; the spec shows the fields on every schedule.

**For a later step:**
- **J12-Q5 · M5's spec:** answered by ADR 0010 (M5-Q3): an alert fires only on crossing from not past to past; a day with no figure changes nothing; a group has no figure when fewer than 50 % of its cells report (M5-Q5).
- **J12-Q6 · Contract** (step 2.5): the endpoints of 6.1, with pause and resume; `pdf_theme`, `paused_by` and `last_report`, which 07b's tables lack; the `weekday` numbering; `GET /groups` (E2-Q6); an event for schedules (07 §8 names none); the 409 type; and how O10's optional schedule lands here (G1-Q3).
- **J12-Q7 · Step 2.2:** the icons `calendar-clock`, `bell-ring`, `circle-check`, `circle-pause`, `chevron-left`, `x`.

**Built in batch 3.6** (27 Nov 2026): Built in `features/reports` (`schedules-*`, `alert-rules-*`). Pause acts at once with Undo. "Wait for" offers every source until J7-Q10 is settled.

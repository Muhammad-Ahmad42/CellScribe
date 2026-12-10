# O10 · New report

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O10 · New report [INV · O10] |
| Opened from | G1's primary "Create a report" and the empty state's button [G1 §7, §9]. Passed nothing: O10 reads its groups, KPIs and lists itself [G1 §9]. V1 only, if D3-Q1 (a) is chosen: D2's and D3's "Add to report", passing days, cells and KPIs [D3 §9; D2-Q2] |
| URL state | None. The form keeps its draft [06b · O10; MP 7]: what the person typed, in tab-scoped session storage, keyed by user, workspace and form (approved, P35) [06 §5] |
| Release | MVP, no flag [INV · O10]. External lists wait for `external_sends` (V1) and are never offered here (approved, P80) |
| Label | confirmed [INV · O10: "Period, cells or groups, KPIs, recipients and an optional schedule"]. No source endpoint creates a report [04 §4: reads only], so the write is **inferred**; "Formats" when sending is **inferred**; who may add the schedule is approved, P103 |
| Can see it | `reports.create`: EN, MG and WA [07b · 4; P103]. Without it G1's button is disabled with its reason, so O10 never opens [G1 §7] |
| Can act on it | Create the report: `reports.create`. The schedule part also needs `schedules.manage` (WA) [07b · 4] (approved, P103: the workspace admin also holds `reports.create`). "Open recipient lists": `recipient_lists.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. O10 follows J12's schedule form in the kit Drawer, which holds the same kinds of fields [J12 §4, item 7], with E2's "Cells" and "KPIs" fields [E2 §4] and the Inputs board's controls. The Drawer (approved, P103) rather than a Dialog: the form is long, scrolls on its own, and shares J12's field parts. G1 calls O10 a dialog "as O10's spec sets" [G1 §9, §11]; this spec sets the Drawer.

- Boards: `reference/extracted/boards/inputs.html` (Text fields, Select and menu, Choices, whose "Daily report" draws "Every day at 07:00", Long text); `dialogs-and-feedback.html` (Drawer, banners, toasts).
- Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`; `dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`.
- The board's "Weekdays only" is not offered (approved, P81).

## 3. Purpose, entry points and exits

Build one report now for a chosen period, cells or groups and KPIs; send it to an approved list or keep it in Reports; and, if wanted, send it again on a schedule [INV · O10, G1; 02 · N16].

- **On create.** The API creates an on-demand report, `kind` `on_demand` [02 · N16; 07b · 2], and builds it as a `report` job [07 §7]. G1 shows it at the top as "Generating" [G1 §9]. Once built: with no list it is "Ready" [INV · G1]; with a list it goes out, or first waits for approval as G2 and E7 show [G2 §8; INV · E7]. Which reports wait is the API's (O10-Q4).
- **The schedule** becomes a J12 schedule (inferred): daily, weekly or monthly, covering P81's periods, with this form's cover, KPIs, list and formats. Its name follows J12's default, "Daily KPI report", "Weekly KPI report" or "Monthly KPI report", and changes in J12 [J12 §6].
- **Recipients.** Approved internal lists only [INV · J11; ARCH · Security, Email threats; P80]. Optional for the report (inferred: G1 lists a report with no recipients as "Ready" [INV · G1; G1 §6]); required with a schedule, as J12 requires "Sends to" [J12 §6]. Nothing leaves the company [02 · N2].
- **Entry points.** G1, as above.
- **Exits.** Back to G1, the new row on top with focus on its title; the toast's "Open the report" opens G2; "Open recipient lists" opens J11 [06b · J11].

## 4. Layout

**Kind and size.** The kit Drawer, modal, over the plain scrim: `glass w-drawer` (480), from the inline end, full height, `rounded-s-lg pt-drawer-pad px-drawer-pad pb-4 gap-card-loose border-s border-glass-line`, at `z-(--z-dialog)` [05 §10; 05b]. The body scrolls; the head and the foot stay in view (inferred).

1. **Head.** `h2` "Create a report" (`text-dialog-title`) and the small close IconButton (`x`), pulled into the corner [board dialogs-and-feedback]. Under it a Mist 13/20 line.
2. **Restored draft.** When a draft returns: an info compact Banner with tertiary sm "Start again" (proposed).
3. **Fields**, 16 apart:
   - **Period**, a `fieldset`: "First day" and "Last day", the browser's own date inputs (`type="date"`) side by side, gap 12, as E1's day filter uses the browser's input [02b §1]; one help line under both.
   - **Covers**, a `fieldset` of radio rows: "All cells", "Chosen groups", "Chosen cells". Under "Chosen groups", the groups as checkboxes under their kind's label (`text-label` Mist), as J12. Under "Chosen cells", the Textarea "Cell names" with its help and count line, as E2.
   - **KPIs**, a `fieldset`: "All KPIs", "Chosen KPIs"; under the second, one native checkbox per KPI, "{name} · {unit}", in catalogue order, and a count line. No search: seven KPIs fit (inferred).
   - **Sends to**, a Select; its help; a tertiary sm "Open recipient lists" under it.
   - **Formats**, shown once a list is chosen: checkboxes "Excel" and "PDF"; with PDF, "PDF look" as J12's SegmentedControl.
   - A divider (`cs-divider`), then the Checkbox "Also send it on a schedule" with a Mist line. When ticked: "How often" (radio rows, each with its Mist line), "Day" or "Day of the month" (Select), "Time" (`type="time"`), as J12.
4. **Banner slot** above the foot, for a failed create.
5. **Foot.** Primary "Create the report", or "Create the report and schedule" with the schedule ticked; tertiary "Cancel" [J12 §4].

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10]: `Drawer`, `Scrim`, `Field`, `Input` (date, time), `Textarea`, `Select`, `Checkbox` and its radio form (P44), `SegmentedControl`, `Button` (primary, tertiary; small), `IconButton` (small), `Banner` (info compact, critical, warning), `Toast`, `Tooltip`, `Skeleton`, `VisuallyHidden`, `Gate`, `ActionButton` [06 §8]. No new component.
- Reused from J12, in the same feature: `cadence-fields.tsx`, `formats-fields.tsx`, and `scope-fields.tsx`, which gains the "Chosen cells" option as a prop (inferred) [J12 §5].
- Icons, proposed for step 2.2 [05 §9]: `x`, `info`, `octagon-alert`, `triangle-alert`, `circle-check`.
- Code home, feature `reports` [06 §2.2]: `components/new-report-drawer.tsx`, `new-report-form.tsx`, `period-fields.tsx`, `send-fields.tsx`, `schedule-option-fields.tsx`; `schemas/new-report-schema.ts`; the reports service gains `create` (`.mock.ts`, `.http.ts`), and the reports store a `create` action; J12's groups and KPI services and J11's lists store serve the choices; `hooks/use-new-report.ts`, `use-new-report-draft.ts`. The draft goes through the workspace layout's drafts store under the key `reports.new-report` [06 §5]. Copy namespace `reports`.

## 6. Data

Days are `YYYY-MM-DD` in the workspace zone [06 §12].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Groups | `{ id, kind, name, cell_count }[]` | cells | "North cluster · 214 cells" under "Regions", "Clusters", "Vendors", "Custom" | `GET /v1/workspaces/{ws}/groups` (**inferred**, as E2 and J12; `groups.read` [07b · 4]) | `features/reports/mocks/groups.fixtures.ts` · `groupsFixtures.list` (North cluster, South cluster, Central), `.none` |
| KPI catalogue | `{ slot, code, name, unit }[]` | — | "PSCell change success · %" | `GET …/kpis` [DID · Endpoints] | `kpis.fixtures.ts` · `kpisFixtures.catalogue` (the seven of the mock-api skill) |
| Lists | J11's lists that are internal and approved | — | the Select's options by name, after "Don't send it" | J11's read, `GET …/recipient-lists` (**inferred**), from the lists store in this feature [J11 §5] | `recipient-lists.fixtures.ts` · `recipientListsFixtures.northRegion` (Optimisation team, RAN optimisation, Transport team); `.empty`; `.v1` (adds "Regulator desk", external, never offered) |
| Default day | `YYYY-MM-DD` | — | both days, "17 Nov 2026" in the browser's own control | the day before today in the workspace zone (**inferred**, P81's daily period) | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) |
| Session | zone, capabilities, flags | — | the helps; the gates | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager), `.engineerNoApprovals` (Engineer), `.workspaceAdminOnly` (the schedule part, approved, P103), `.viewer` |
| Create | the request below; 202 with `{ report, schedule, job }` | — | the toast; G1's new row | `POST /v1/workspaces/{ws}/reports` with an `Idempotency-Key` (**inferred**; 202 with a job link [DID · Conventions]) | `features/reports/mocks/reports.fixtures.ts` · new `reportsFixtures.createRequest`, `.createdOnDemand`, `.createdWithSchedule`, `.createdHeld` (**proposed**) |
| Error | `AppError`; `errors[]` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`; new `reportsFixtures.unknownCells` (422 on `cells.names`), `.noAnalysedDay` (422 on `period.from`), `.listNotUsable` (422 on `recipient_list_id`) |

**The request** (**inferred**): `{ period: { from, to }, cells, kpi_slots, recipient_list_id, formats, pdf_theme, schedule }`. `cells` is `{ kind: "all" }`, `{ kind: "groups", group_ids }` or `{ kind: "list", names }`, E2's run request with several groups [E2 §6]; `kpi_slots` is null for all; `recipient_list_id` is null for "Don't send it"; `schedule` is null or `{ cadence, weekday, month_day, at_local }` [07b · 1]. The 202 answer holds the report (`status` `generating`, its `title`, and `approval` when it will wait), the schedule with `next_due_at` or null, and the job link.

**Field rules** (Zod; server `errors[]` land on the same fields; input kept) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| First day, Last day | required; up to the day before today; first no later than last | "Choose a first day" · "Choose a last day" · "Choose a day up to {yesterday}" · "The last day can't be before the first" |
| | at most 92 days (approved, P103) | "A report covers at most 92 days" |
| | 422: no analysed day in the period | "No day in this period has been analysed yet." |
| Covers | "Chosen groups": at least one; "Chosen cells": at least one name, split on commas, spaces and new lines, repeats dropped [E2 §6] | "Choose at least one group, or All cells" · "Enter at least one cell name" |
| | 422: unknown cells | "These cells aren't in this workspace: {names}" |
| | with a schedule: all cells or chosen groups (**inferred**: `delivery.schedule.scope` holds groups and KPI slots only [07b · 1]) | "Schedules cover all cells or chosen groups." |
| KPIs | "Chosen KPIs": at least one | "Choose at least one KPI" |
| Sends to | optional; required with a schedule; 422 for a list not yet approved | "Choose a recipient list" · "That list can't receive reports yet. Choose another." |
| Formats | with a list, at least one | "Choose Excel, PDF or both" |
| Day, Day of the month, Time | with a schedule, as J12 [J12 §6] | "Choose a day" · "Choose a day of the month" · "Enter a time, such as 07:00" |

**Defaults** (inferred, as E2 and J12): both days the day before today; "All cells"; "All KPIs"; "Don't send it"; Formats Excel; PDF look Light [02 · I10]; the schedule off, and once ticked Every day at 07:00 [J12 §6]. A kept draft replaces them.

**Mocks** [06 §7]. A create joins `reportsFixtures.list` at the top as generating, then the mock raises `report.ready`, and `report.sent` when a list was chosen; with a schedule, `schedulesFixtures.northRegion` gains it. `.createdHeld`, set in the test, waits for approval and raises `approval.requested`. Values: `createRequest` covers 11 to 17 Nov 2026, North cluster, all KPIs, to RAN optimisation, Excel; `createdOnDemand` is "On-demand report · 11 to 17 Nov", generating since 05:40 UTC (08:40); `createdWithSchedule` adds every Sunday at 07:00, next 22 Nov 04:00 UTC. Scenarios: default; slow; error (503 on create, or on one choice list through a per-feature override); empty (`groupsFixtures.none` and `recipientListsFixtures.empty`); partial (the groups fail alone); no permission (403 on create). Stale returns the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Fill the form | The fields | A field under a radio appears with it; "Formats" appears once a list is chosen; the draft updates as the person types | `reports.create` | none | — | The messages of section 6 |
| Also send it on a schedule | The Checkbox | Shows the schedule fields; "Sends to" becomes required; "Chosen cells" becomes unavailable with its line, and a choice already made shows the message under "Covers", kept until changed | `schedules.manage` (approved, P103) | none | The fields show | Disabled, focusable, with the reason from `required_roles`, such as "Needs the Workspace admin role." [0009 · C13] |
| Open recipient lists | Tertiary sm under "Sends to" | Closes the drawer, keeping the draft; J11 opens [06b · J11] | `recipient_lists.read` | none: the draft is kept | J11 opens | Hidden without it |
| Start again | Tertiary sm in the restored-draft banner | Clears the draft; the defaults return | — | none | Focus on "First day" | — |
| Create the report | The primary | Zod; one `POST` with an `Idempotency-Key` made once per click and reused on its retries [06 §6.4]; the drawer closes and the draft is cleared; G1 reloads its first page, the new row on top, focus on its title [G1 §9] | `reports.create`, and `schedules.manage` with a schedule | none: approved internal lists only, so nothing leaves the company [02 · N2] | The toast for the answer (below), with "Open the report" | Section 8; input kept |
| Cancel, Close | Tertiary "Cancel", the close button, Escape, the scrim | Closes the drawer; the draft is kept for next time | — | none: nothing is lost | Focus returns to the trigger | — |
| Retry a list | Tertiary sm under a field that failed | Reads that list again | as the list | none | The choices show | The line stays |

Toasts on create (`role="status"`), each with "Open the report", which opens G2:
- No list: "Report created · {title}. It shows in Reports when it's ready."
- A list: "Report created · {title}. It goes to {list} once it's built."
- Waiting for approval (the answer's `approval`): "Report created · {title}. It waits for review before it goes to {list}."
- With a schedule, a second sentence: "Schedule set · next {date} · {time}.", such as "Schedule set · next 22 Nov · 07:00."

A busy primary shows its loading form and the drawer's controls wait, so one click sends one request [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the choices load | Head "Create a report". Line "Build a report once for any period. It shows in Reports when it's ready." Legend "Period"; "First day", "Last day"; help "Days in the workspace time zone, Asia/Riyadh · UTC+03:00." Legend "Covers": "All cells", "Chosen groups", "Chosen cells"; kind labels "Regions", "Clusters", "Vendors", "Custom"; "Cell names", placeholder "For example, NR_0412_2, NR_0415_1", help "Separate names with commas, spaces or new lines.", count "{count, plural, one {# cell} other {# cells}}". Legend "KPIs": "All KPIs", "Chosen KPIs"; count "{chosen} of {total} KPIs chosen". "Sends to": "Don't send it", "Optimisation team", "RAN optimisation", "Transport team"; help "Lists and their members are set in Recipient lists."; "Open recipient lists". "Formats": "Excel", "PDF"; "PDF look": "Light", "Dark". Checkbox "Also send it on a schedule", line "The schedule sends this cover, these KPIs and formats to the list above. Change or pause it later in Schedules." Buttons "Create the report", "Cancel" | default |
| Schedule fields | the box ticked | "How often": "Every day" · "Covers the day before."; "Every week" · "Covers the seven days before the day it goes out."; "Every month" · "Covers the previous calendar month." (approved, P81). "Day" (Monday to Sunday); "Day of the month" ("1st" to "28th"). "Time", help "In the workspace time zone, Asia/Riyadh · UTC+03:00." The primary reads "Create the report and schedule" | default, then the box |
| Restored draft | a kept draft returns | Info compact Banner: "Your last choices are back." with "Start again" | default, reopened after typing |
| Loading the choices | first open | Each list's place in skeleton: a 40-high block for "Sends to", seven 24-high rows for the KPIs, three for the groups; `aria-busy="true"` on each; the period fields work at once | slow |
| No groups | none exist | "Chosen groups" unavailable, its line "No groups yet. A workspace admin adds them with the site and group upload in Data sources." [E2 §8; J12 §8] | `groupsFixtures.none` |
| No list | no approved internal list | Under "Sends to": "No approved list yet. Create one in Recipient lists, and another workspace admin approves it." with "Open recipient lists"; "Don't send it" stays; the schedule box is disabled with the same line [J12 §8] | `recipientListsFixtures.empty` |
| A list failed | groups, KPIs or lists fail alone | Under that field: "Couldn't load the groups", "Couldn't load the KPIs" or "Couldn't load the recipient lists", with a tertiary sm "Retry"; the rest works [J12 §8] | partial |
| Schedule not allowed | no `schedules.manage` | The box disabled, focusable, with its reason; the line under it stays | `meFixtures.twoWorkspaces` |
| Validation | Zod, or `errors[]` | The messages of section 6 under their fields; focus on the first invalid field; nothing typed is lost | `reportsFixtures.unknownCells`, `.noAnalysedDay` |
| Creating | the write runs | The primary in its loading form; the status says "Creating the report" | slow |
| Error on create | time-out, network or 5xx | Critical Banner in the drawer: "Couldn't create the report. Your choices are kept. Try again." Time-out: "The request timed out. Try again; it won't be created twice." | error, then Create |
| Rate limited | 429 | Warning Banner: "Too many requests. Try again in {seconds} seconds."; the primary waits | `problemFixtures.rateLimited` |
| Write refused | 403 | Critical Banner: "You don't have access to create reports. Your choices are kept."; the primary is disabled; `/v1/me` refreshes | `problemFixtures.forbidden` on create |
| Session ended | 401 | A6 replaces the page; the draft returns after signing in (P35) [06 §5] | the toolbar's "end the session" |
| Success | the 202 answer | The toasts of section 7; G1's new row shows "Generating" | default, then Create |
| Not applicable | Empty, Partial data in the report, Not enough data, Stale, Waiting for approval, Offline | O10 is a form: an empty choice list has its own line above; the report's marks and its approval show on G1 and G2 once built; offline is the field app's [06 §9] | stale behaves as default |

## 9. Overlays and emails

- No overlay of its own: the Drawer is a kit part. O14 can open over it at the root; the draft is kept (P35). While O10 is open, O11 sits under the scrim, and the glass top bar keeps its fill without its blur (approved, P56).
- **Emails.** A schedule made here sends M4 at its times, with the Excel or PDF, to its list; its link opens G2 [INV · M4; 06b · Emails]. A report that waits for approval sends M8 to its approver (inferred) [INV · M8]. No email is named for a one-off report sent to a list (O10-Q6).

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | Section 4: the drawer, 480, over G1 from the inline end, with the scrim |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; controls get 44-high hit areas on coarse pointers [02 · DS5] |
| Phone, under 768 | The full width and height, as J12's drawer [J12 §10]; "First day" and "Last day" stack; the foot's buttons each take the full width in DOM order, the primary first, as J12's foot orders them |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42).

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Drawer and scrim | Open, close | Slides from the inline end at `--dur-panel`, `ease-enter` in and `ease-exit` out; the scrim fades with it [J12 §11] | Fade |
| Fields under a radio, Formats, the schedule fields | A choice | Appear and go at once: 05 §8 has no reveal preset | The same |
| Controls | Hover, press, select | Colour at `--dur-fast` | The same |
| Busy primary, toasts, skeletons | A write; loading | The icon spins; toasts slide; skeletons pulse at 1.6 s | Still icon; fade; still |

## 12. Accessibility

- The drawer is `role="dialog"` with `aria-modal="true"`, named by its heading. Focus moves to "First day" on open, is trapped, Escape closes, and focus returns to the trigger; after a create, G1 moves it to the new row's title [G1 §9].
- "Period", "Covers", "KPIs", "Formats" and "How often" are `fieldset`s with their `legend`; each kind of group is a `role="group"` named by its label. A field that appears under a radio is reached in order, with no live region [J12 §12].
- "Cell names" ties its help and count through `aria-describedby`; the count is not live [E2 §12]. The date and time inputs carry the zone in their help.
- The disabled schedule box keeps focus, with its reason in `aria-describedby` and a tooltip on hover and focus [06 §8].
- Errors use `aria-invalid` and `aria-describedby`; the first invalid field takes focus. One polite `role="status"` says "Creating the report". Banners for failures are `role="alert"`.
- Keyboard order: the close button, "Start again", the period, "Covers" and its field, "KPIs" and its list, "Sends to", "Open recipient lists", "Formats", the schedule box and its fields, "Cancel", the primary. `focus-visible:focus-ring` on each.
- AA in both themes; the drawer turns solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | "Create a report" on G1 opens the drawer with both days the day before today, All cells, All KPIs and "Don't send it" | Playwright: "O10 opens from Reports with its defaults" |
| 2 | Each radio shows its field: the groups by kind, the cell names with their count, the KPI checkboxes with their count | "O10 shows the field under each choice" |
| 3 | Only approved internal lists are offered; "Regulator desk" (external) never shows | "O10 offers approved internal lists only" |
| 4 | "Formats" shows once a list is chosen, with "PDF look" under PDF, Light by default | "O10 asks for formats only when it sends" |
| 5 | Each rule of section 6 shows its message under its field, focus moves to the first, and the input is kept | "O10 checks the form" |
| 6 | Ticking the schedule shows J12's cadence fields with P81's lines, makes "Sends to" required, and makes "Chosen cells" unavailable with its line | "O10 adds the schedule fields" |
| 7 | Without `schedules.manage` the box is disabled, focusable, with its reason | "O10 explains the schedule box" |
| 8 | Create sends one request with an `Idempotency-Key`; a retry reuses it; the drawer closes; G1 shows the new row as "Generating" with focus on its title | Playwright: "O10 creates a report and G1 shows it" |
| 9 | The toast matches the answer: no list, a list, waiting for review, with a schedule; "Open the report" opens G2 | "O10 shows the toast for each answer" |
| 10 | Closing keeps the draft; reopening shows "Your last choices are back."; "Start again" and a create clear it | "O10 keeps its draft" |
| 11 | "Open recipient lists" opens J11 with the draft kept | Playwright: "O10 keeps the draft through Recipient lists" |
| 12 | No groups, no list and a failed list each show their line while the rest works; 5xx, 429 and 403 show their banners | "O10 shows its states" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10; the drawer traps focus | Playwright: "O10 at the test widths" |
| 14 | No serious or critical axe violation in both themes, with and without the schedule fields | Playwright: "O10 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O10-Q1 · P103** (G1-Q3): no role holds both `reports.create` and `schedules.manage`; the workspace admin also holds `reports.create`, and the schedule part needs `schedules.manage`, so it is disabled with "Needs the Workspace admin role." for engineers and managers.
- **O10-Q2 · P103:** the longest period is 92 days.
- **O10's drawer form · P103:** O10 is a drawer that reuses J12's schedule fields, and G1 says so. It keeps J12's button order on phones.

**Settled by ADR 0010 (20 Nov 2026):**

- **O10-Q3 · ADR 0010:** (a); one write, all or nothing.
- **O10-Q4 · ADR 0010 (P123):** (a); J10's reviewer-first switch holds every report sent to a list, so a report sent to a list while the switch is on answers with `status` `waiting_for_approval` and O10 says so; the agent's daily reply keeps S4.
- **O10-Q5 · ADR 0010 (06 Q20, 02b §1):** O10's owner is `reports`, mounted by D2's and D3's routes from one public entry; groups and KPIs come from the one reader in `lib/reference`.

**For a later step:**

- **O10-Q6 · M4's spec:** which email carries an on-demand report to its list; M4 names scheduled reports only [INV · M4]. Recommendation: M4's template, its line naming the period instead of the schedule.
- **O10-Q7 · Contract (step 2.5):** `POST /reports`, its body and 202; one shape for a report's cover across E2's run request, G1's `scope` and J12's `scope`; the generated title; the problem types for unknown cells, a period with no analysed day and a list not yet approved.
- **O10-Q8 · When V1 is planned:** D2's and D3's "Add to report" (D3-Q1), with the values they pass.

**Built in batch 3.5** (27 Nov 2026):

- O10-Q7: `POST reports` answers 202 with the report, schedule and job, or 422 `no_analysed_day`, `list_not_usable` or `schedule_cells_not_allowed`.
- Groups and KPIs come from O10's own `catalogue-service` until one shared read exists (P233); lists from `GET recipient-lists?purpose=reports`.

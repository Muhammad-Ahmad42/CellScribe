# J21 · Service health and support

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J21 · Service health and support [INV · J21] |
| Route | `/w/[workspaceId]/settings/service-health`, route group `(app)`, inside the app frame (C1) with Settings as the current rail area and the settings menu of C1 §4.4, its "Workspace" group, this entry current (last in the group) [06b · J21; C1 §4.4]. No query parameter (proposed) |
| Release | MVP (no flag) [06b · J21]. V1 parts, flag `self_hosted`, on only for self-hosted installs, read from the workspace's organisation [06b · Flags; 0009 · C12]: the diagnostic bundle [INV · J21]; with it, P37's support rules for self-hosted and air-gapped installs, and the "Not metered" spend of a local model (inferred) |
| Label | confirmed [INV · J21]. Every endpoint is **inferred**: no source has one for service health or support access [04 §9.3]. Section 6 marks each field |
| Can see it | `service_health.read`: WA [07b · 4; INV · J21]. Anyone else, a manager and a viewer included, gets A8. O4's link to this page shows only with this capability [06b · O4] |
| Can act on it | Grant, extend and end support access: `support_grants.manage` (WA) [07b · 4]. Download the diagnostic bundle (V1): `diagnostics.download` (WA) [07b · 4]. "Open in the audit log": `audit.read`. Each other link: its page's view capability. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Dashboard · D1 Home" [patterns · D1]: a heading row, then summary cards in D1's grid (`minmax(min(300px, 100%), 1fr)`, gap 16, padding 18 × 20), each with a head of title and Pill, its body and links pinned to the foot. Inside the cards, RuleRows as F1's "Mailbox and agent" card uses them [F1 §4; patterns · E7]. The data-health trend is D4's TrendChart with its table view [patterns · D4; 05 §10]. The support form follows "Forms and settings", the Inputs and Cards boards; past access is a compact Table [board tables]. The alert banners are the Dialogs and feedback board's [05 §11].

Boards: `reference/extracted/boards/d1-home.html`, `e7-approvals.html`, `d4-issue-analysis.html`, `inputs.html`, `cards.html`, `tables.html`, `dialogs-and-feedback.html`. Screenshots: `reference/screenshots/d1-home--midnight.png`, `d1-home--daylight.png`, `d4-issue-analysis--midnight.png`, `inputs--midnight.png`, `dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`.

## 3. Purpose, entry points and exits

Show the workspace admin whether CellScribe is receiving, processing and writing as it should, with each alert and its first action, and let them grant support read-only access for a limited time, extend it, end it and see its use [INV · J21; ARCH · Operations].

- **Entry points.** The settings menu; O4's link [INV · O4; 06b · O4]; M10, for a late report, low data health or spend over budget [INV · M10; 06b · M10]; the address typed.
- **Exits.** J7 (the mailbox, the daily report), F4 (the queue), E4 (data health, the latest load), J14 (a grant's use).

### 3.1 Support access, exactly

| Point | Rule | Source |
| --- | --- | --- |
| Who | Support staff are users in the same realm with no memberships, marked as support in `core.app_user`. Only the operator path sets the mark, never the API; the database refuses them a membership; the API checks the MFA claim on their token | [0009 · C11] |
| What they can do | Read only: support policies are SELECT-only and need an active, unrevoked grant for this workspace. They work through the API on its own pool, never directly, with no grant on tables that hold secrets (integration key hashes, provider tokens). Support never impersonates a user | [0007 · B4; ARCH · Operations, Support tooling] |
| How long | 24 hours by default, 7 days at most, renewable by the admin | [P32] |
| Where | SaaS: CellScribe's support staff. Self-hosted (V1): off by default; the customer may create a support user, then grant access. Air-gapped (V1): no grants, the diagnostic bundle only | [P37] |
| What is recorded | Each grant, extension and end, on this workspace's chain with a reference from the organisation's chain; each request the support person makes, recorded by the API since the database cannot record reads. J14 shows them under "Support access" | [0009 · C7; 0007 · B4; 07 §9] |
| What J21 shows | Active and past grants: the person, the reason, who granted it, from and until, how it ended, when it was last used. Never what support read: that is J14's | (inferred) |

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Service health and support" first. The regions after the menu all sit in the content column.

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Settings menu | First in the order. C1 §4.4: from 1024 a 240-wide column at the start; below 1024 the disclosure naming "Service health and support" | `SettingsMenu` `column` (`w-rail`) or `disclosure` |
| Content column | The rest of main with no narrower cap, a stack, gap 20: 864 at 1440, 724 at 1280, 652 at 1024 (worked out as J13 §4) | `grow min-w-0 flex flex-col gap-page-region` |
| Page header, plain | Title and Mist line; no action [patterns · Page header] | `PageHeader` |
| Banner slot | One Banner per active alert, critical first, then warning in the API's order | `Banner` critical, warning |
| Health heading | A row, as D1's "Key KPIs" row: `h2` "Health" (600 16/24), then the Mist 12/16 hint, and a small secondary "Refresh" (`rotate-ccw`) at the end | `flex flex-wrap items-center gap-3` |
| Health cards | D1's grid: Mailbox, Daily report, Processing queue, AI spend today; two to a row at 864 (424 each), 724 (354) and 652 (318); one below 664 | D1's recipe `grid-fit` with `--container-summary-grid`, `gap-4` [D1 §4]; each `Card py-card-block px-card-inline gap-card-tight` |
| Data health | A Card at full width, gap 12: head (title, Pill); a Mist line; the TrendChart at the card's inner width and D4's height, 196; a `text-secondary` line; the link | `Card`, `TrendChart` |
| Support access | A Card at full width, gap 14: head (title over a Mist line); the active grants; the grant button or its form; "Past access", a compact Table in its frame with a footer (4.2) | `Card`, `Table` compact |
| Diagnostic bundle (V1) | A Card at full width, gap 10: title, Mist line, secondary "Download the diagnostic bundle" (`download`) | `Card` |

### 4.1 The health cards

Each card: a head row (the card title; the status Pill at the end), the body, and tertiary sm links at the foot (`mt-auto`, `-ms-3`, chevron).

| Card | Body | Link |
| --- | --- | --- |
| Mailbox | RuleRows "Address" (wraps anywhere), "Last email"; paused or disconnected add "Since" | "Open data sources" → J7 (`sources.read`) |
| Daily report | Per report the API names: RuleRows "Last report", "Usual time", "Alert after"; with more than one, each block under its source's name in `text-label` Mist (inferred) | "Open data sources" → J7 (`sources.read`) |
| Processing queue | RuleRows "Running", "Waiting" with "oldest {m} min", "Failed"; figures tabular | "Open the processing queue" → F4 (`jobs.read`) |
| AI spend today | The figure at 600 24/32, tabular, then "of {budget} budget" in Mist; a `Progress` meter, full when over; RuleRow "Budget resets" | none (approved, P85) |

### 4.2 Support access

- **Head:** the card title "Support access"; under it a Mist 13/20 line (section 8).
- **Active grants**, a list, each row with a top hairline (the first without), padding 12 0, wrapping at 8 × 16:
  - text block (`grow basis-approval-text min-w-0 gap-1`): the person at 600 14/20, then the team in Mist; a neutral Pill with `clock` naming the end; a Mist 13/20 line "Granted by {name} on {date} · {time} · {last use}"; a `text-secondary` line "Reason: {reason}";
  - at the end (`ms-auto flex flex-wrap gap-2`): secondary sm "Extend", danger-quiet sm "End access", tertiary sm "Open in the audit log" (chevron).
  - "Extend" opens, in the row, a SegmentedControl "Extend to" with secondary sm "Extend access" and tertiary sm "Cancel".
- **Grant:** primary "Grant access" under the list, the page's one primary. It opens the form in its place: Select "Support person"; Textarea "Reason"; SegmentedControl "Access lasts"; a Mist help line; primary "Grant read-only access" and tertiary "Cancel", 14 below a hairline.
- **Past access**, `h3` (600 14/20): a compact Table, at least 600 wide (proposed), scrolling in its frame: Support person · Reason (truncated with a tooltip) · From · Until · Ended · a tertiary sm "Audit log" link. Ten rows, newest first; the footer's small tertiary "Show more past access".

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `Card`, `RuleRow` (P14), `Pill` (success, warning, critical, neutral, outline), `Progress`, `TrendChart` with its table view, `Table` (compact), `Select`, `Textarea`, `SegmentedControl`, `Field`, `Button` (primary; secondary, tertiary and danger-quiet, small), `Banner` (critical, warning), `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. `SettingsMenu` is C1's (C1 §5). No new component.
- Icons, lucide names proposed for step 2.2 [05 §9]: `circle-check`, `circle-x`, `circle-pause`, `clock`, `triangle-alert`, `octagon-alert`, `rotate-ccw`, `download`, `chevron-right`.
- Code home, feature `admin` [06 §2.2]: `components/health-cards.tsx`, `mailbox-health-card.tsx`, `report-health-card.tsx`, `queue-health-card.tsx`, `spend-health-card.tsx`, `data-health-trend-card.tsx`, `health-alerts.tsx`, `support-access-card.tsx`, `support-grant-row.tsx`, `support-grant-form.tsx`, `extend-grant-form.tsx`, `past-access-table.tsx`, `diagnostic-bundle-card.tsx`; `schemas/support-grant-schema.ts`; `services/service-health-service.ts`, `support-grants-service.ts` (`listActive`, `listPast`, `staff`, `grant`, `extend`, `end`) and `diagnostics-service.ts` (V1), each with `.mock.ts` and `.http.ts`; `store/service-health-store.ts`, `support-grants-store.ts`; `hooks/`. Copy namespace `admin`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Health | `{ generated_at, alerts, mailbox, reports, queue, data_health, ai_spend }`; each part carries `status` `ok` or `unavailable`, `checked_at` and, when unavailable, a `trace_id`; each part has 2 s to answer and the read answers 200 when any part loads | — | the heading's hint "Checked 08:40"; a part that is unavailable shows its own error | `GET /v1/workspaces/{ws}/service-health` (**inferred**, composed by `admin`; J21-Q5) | `features/admin/mocks/service-health.fixtures.ts` · `serviceHealthFixtures.referenceMorning`; `.reportLate`, `.healthLow`, `.overBudget`, `.aiStopped` (**proposed**: USD 6.12 of USD 5.00), `.mailboxDisconnected`, `.jobsWaiting`, `.noBudget`, `.missingDay` (no file on 15 Nov), `.queueUnavailable`, `.notMetered` (V1) |
| Alerts | `[{ kind, since, params }]`; `kind` `report_late`, `data_health_low`, `ai_spend_over` [INV · M10], `parse_failed` ("A file couldn't be read", 1C, emails, P112, N19; M10 sends it, J21's banner copy is J21-Q9), V1 `licence_expiring`, `device_silent` (service alerts have six kinds), `mailbox_disconnected` [board dialogs-and-feedback; F1 §8], `jobs_waiting` [ARCH · Operations; 07 §15] | — | the banners (section 8). A mailbox subscription near expiry joins with V1 mailboxes [ARCH · Operations] | `alerts` (**inferred**; the alert set is approved, P85) | none in `.referenceMorning`; one in each variant |
| Mailbox | `{ address, state, state_since, last_received_at }`; `state` `connected`, `paused`, `disconnected` | — | the RuleRows and the Pill | `mailbox`, F1's shape (F1-Q3; J7 settles the states) | "kpi-reports@mail.cellscribe.example" (B3's), last email 05:37 UTC (08:37), connected; `.mailboxDisconnected` since 02:40 UTC (05:40, the board's) |
| Reports | `[{ source_label, usual_at, alert_after, last_arrived_at, state, late_minutes }]`; `usual_at` and `alert_after` `HH:MM` in the zone; `state` `arrived`, `expected`, `late`, `no_usual_time` | minutes | "Today 06:12", or "17 Nov · 06:12"; "06:00"; "06:30"; late as "{h} h {m} min" | `reports` (**inferred**: `intake.source` carries the usual arrival time for the 30-minute alert [07b · 2; ARCH · Operations]) | "OSS daily KPI report" (**proposed**), arrived 03:12 UTC (06:12, F3's daily report), usual 06:00, alert after 06:30; `.reportLate`: nothing since 17 Nov 06:12, 160 minutes late at 08:40 |
| Queue | `{ running, waiting, failed, oldest_waiting_at }` | jobs | integers; "oldest 4 min" as F4 writes waits | `queue`, F4's summary [F4 §6] | 3, 4, 1; oldest 05:36 UTC (08:36); `.jobsWaiting`: oldest 08:26, 14 min |
| Data health | `{ threshold, latest_load_id, days: [{ day, score, missing_reason }] }`, 14 days to the latest; `score` 0 to 100 or null | points of 100 | the chart, its table and the lines; null: "—" with its reason | `data_health` (**inferred**: joins "The load's grain", 02b §1); `threshold` as E4's `health_threshold` [E4 §6] | 4 to 17 Nov: 94, 95, 93, 96, 94, 93, 95, 94, 96, 95, 93, 94, 90, 92 (**proposed**; 92 is D1's), threshold 80 (E4's); `.healthLow`: 17 Nov at 74 (E4's `belowThreshold`) |
| AI spend | `{ day, spent, budget, currency, state, held_jobs, resets_at }`; `budget` null when none is set; `state` `within`, `over`, `stopped`, `no_budget`, `not_metered`; `stopped` from 120 % of the budget (P126) | the currency named | "USD 1.84", the ISO code before the amount, two decimals, tabular (approved, P85); the meter at spent over budget, capped at 100 % | `ai_spend` (**inferred**: daily spend against the workspace budget, from a per-workspace cost meter [ARCH · Operations; ARCH · Quality targets]; `ai.model_call` holds the cost [04b]) | USD 1.84 of USD 5.00 (**proposed**), resets 00:00 in the zone; `.overBudget`: USD 5.62, 2 jobs held; `.noBudget`; `.notMetered` |
| Support people | `{ mode, people: [{ id, display_name, team_label }] }`; `mode` `available`, `none_set_up`, `air_gapped` | — | the Select's options "{name} · {team}"; the card's states | `GET /v1/workspaces/{ws}/support-staff` (**inferred**; J21-Q6) | `features/admin/mocks/support-staff.fixtures.ts` · `supportStaffFixtures.saas`: "Daniel Reyes", "Amira Haddad", both "CellScribe support" (**proposed**); `.noneSetUp` (V1, P37); `.airGapped` (V1, P37) |
| Active grants | `{ data: Grant[] }` | — | the rows of 4.2 | `GET /v1/workspaces/{ws}/support-grants?state=active` (**inferred**; the table is `core.support_grant` [07b · 1]) | `features/admin/mocks/support-grants.fixtures.ts` · `supportGrantsFixtures.active`: Daniel Reyes, granted by the person of `meFixtures.workspaceAdminOnly` on 18 Nov 2026 at 08:10, until 19 Nov 08:10, reason "Check why the 17 Nov file shows 12 missing cell-days" (E4's figure), last used 08:32; `.none` |
| Grant | `id`; `grantee` and `granted_by`, `revoked_by` as `{ id, display_name }`; `reason` string, 10 to 500 characters (proposed); `starts_at`, `ends_at`, `revoked_at`, `last_used_at` RFC 3339 UTC; `version`; `allowed_actions` `extend`, `end` | — | "Until 19 Nov · 08:10"; "Granted by you on 18 Nov 2026 · 08:10"; "Last used 08:32", or "Not used yet" | [07b · 1] for the columns; `last_used_at` (**inferred**, from the support reads the API records [0007 · B4]); `allowed_actions` [F3] | as above |
| Past grants | page of grants, 10 a page | — | the table; "Expired", or "Ended by {name}" | `…/support-grants?state=past&limit=10&cursor=` (**inferred**) | `.past`: Amira Haddad, 3 Nov 09:00 to 4 Nov 09:00, expired; Daniel Reyes, 10 Nov 14:00 to 16:20, ended by you (**proposed**) |
| Durations | 24, 72, 168 | hours | "24 hours" (the default), "3 days", "7 days" | sent as `duration_hours` (approved, P85; under P32's limit) | — |
| Diagnostic bundle (V1) | a file | bytes | `cellscribe-diagnostics-{workspace}-2026-11-18.zip` (proposed) | `GET /v1/workspaces/{ws}/diagnostic-bundle` answering `application/zip` (**inferred**; J21-Q7): versions, settings without secrets, recent logs, queue figures [ARCH · Operations, Support tooling] | `features/admin/mocks/diagnostics.fixtures.ts` · `diagnosticsFixtures.bundle` |
| Session | user, zone, capabilities, flags | — | gates; "you"; the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly`; `.twoWorkspaces` (Manager: A8); new `.workspaceAdminSelfHosted` (V1, **proposed**) |
| Live events | `job.progress`, `load.failed`, `reset` | — | not shown | `GET /v1/workspaces/{ws}/events` [07 §8; 06 §6.5] | `features/admin/mocks/health-events.fixtures.ts` · `healthEventsFixtures.morningQueue` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.contentChanged` (412), `.conflict` (409); `.validation` (422, J13's) |

- **Writes**, through the store's `write` with an `Idempotency-Key` made once per click and `If-Match` with the version held [06 §6.4]. All are **inferred**:
  - grant: `POST /v1/workspaces/{ws}/support-grants` with `{ grantee_id, reason, duration_hours }`, answered 201. The API sets the start and end, and refuses more than 168 hours, a grantee not marked as support, and a second active grant for the same person (409) [P32; 0009 · C11];
  - extend: `POST …/support-grants/{id}/extend` with `{ duration_hours }`, the new end counted from now (J21-Q6);
  - end: `POST …/support-grants/{id}/end`, setting `revoked_at` and `revoked_by` [07b · 1].
  - Each is audited on this workspace's chain, with a reference from the organisation's chain [0009 · C7]; who writes that reference when the admin holds no organisation role is 07 §17, item 3.
- **Live updates** [06 §6.5]: the health store follows `job.progress` for the queue and `load.failed` for data health, and refetches on `reset` and on focus (inferred, as F1). The grants store refetches once at the nearest `ends_at`, so an expired grant moves to Past without a clock in the web deciding it (inferred). No timer polls.
- **The bundle** (V1) is audited as an admin action [ARCH · Security, Audit trail] (inferred).
- **Mocks.** A mock grant, extension or end changes the in-memory lists and adds its event to J14's mock log within the page's life [06 §7].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Refresh | Small secondary "Refresh" in the heading row | Reads the health once | `service_health.read` | none | The cards and the hint update | The error state |
| Open a linked page | A card's or a banner's tertiary link | J7, F4 or E4 for the latest load | that page's view capability | none | The page opens | Hidden when not allowed [06 §8] |
| Grant access | Primary "Grant access" | Opens the form in its place; focus moves to "Support person" | `support_grants.manage` | none | The form shows | Disabled with its reason, such as "Workspace admins grant support access" from `required_roles` [06 §8] |
| Grant read-only access | Primary in the form | `POST …/support-grants`; the row joins the active list | `support_grants.manage` | none: the form states the terms | Toast "Support access granted to {name} until {date} · {time}"; focus moves to the new row | Messages under the fields (422), input kept. Alert toast "Couldn't grant support access. The request timed out." with "Retry", the same key; the list refetches. 409: "{name} already has access. The list is up to date." 403: "You don't have access to grant support access." and `/v1/me` refreshes. 429: "Too many requests. Try again in {seconds} seconds." |
| Cancel | Tertiary "Cancel" in a form | Closes it and drops what was typed | anyone with the form | none | Focus returns to its trigger | — |
| Extend | Secondary sm "Extend" on an active row | Opens "Extend to" in the row | `support_grants.manage` and `extend` | none | The choice shows | Disabled with its reason |
| Extend access | Secondary sm "Extend access" | `POST …/extend` with `If-Match` | `support_grants.manage` and `extend` | none | Toast "Access for {name} extended until {date} · {time}" | Alert toast "Couldn't extend access for {name}. The request timed out." with "Retry". 412: status toast "This access changed since you opened it. The list is up to date." 409 or 404: "Access for {name} has already ended. The list is up to date." 422: "That ends before the current end. Choose a longer time." under the choice |
| End access | Danger-quiet sm "End access" | `POST …/end` with `If-Match`; the row moves to Past access | `support_grants.manage` and `end` | none: nothing is lost, and access can be granted again (approved, P85) | Toast "Support access ended for {name}"; focus moves to "Grant access" | Alert toast "Couldn't end support access for {name}. The request timed out." with "Retry", the same key; the row stays until a read says otherwise. 409 or 404: "Access for {name} has already ended. The list is up to date." |
| Open in the audit log | Tertiary sm on a row, active or past | J14 with `?actor={granteeId}&since={first day}&until={last day}` in the zone [J14 §1] | `audit.read` | none | J14 opens, filtered | Hidden when not allowed |
| Show more past access | Small tertiary in the table's footer | Reads the next 10 | `service_health.read` (inferred: the grants are read under the page's view) | none | Rows join the end; focus stays | Alert toast "Couldn't load more past access" with "Retry" |
| Download the diagnostic bundle (V1) | Secondary in its card | `GET …/diagnostic-bundle`; the browser saves the file | `diagnostics.download`, flag `self_hosted` | none | Toast "Diagnostic bundle ready"; the button reads "Building the bundle…" while busy | Alert toast "Couldn't build the diagnostic bundle. The request timed out." with "Retry". 429 as above |
| Retry | "Retry" in an error state | Reads that part again | as the part | none | The part fills | The error stays, with its reference |

A failed write claims nothing: the toasts say what failed, never what was or wasn't granted, and the lists refetch to show what holds [06 §9]. While a write is pending its button shows its loading form.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the reads answer | Title "Service health and support". Line "How CellScribe is running in this workspace, and who from support can see it". Heading "Health", hint "Checked 08:40 · Times in Asia/Riyadh · UTC+03:00", "Refresh". Cards: "Mailbox" · "Address" "kpi-reports@mail.cellscribe.example" · "Last email" "Today 08:37" · "Open data sources". "Daily report" · "Last report" "Today 06:12" · "Usual time" "06:00" · "Alert after" "06:30" · "Open data sources". "Processing queue" · "Running" "3" · "Waiting" "4 · oldest 4 min" · "Failed" "1" · "Open the processing queue". "AI spend today" · "USD 1.84" · "of USD 5.00 budget" · "Budget resets" "00:00". "Data health" · "Daily score of each day's files, last 14 days · threshold 80" · "No day was below the threshold in the last 14 days." · "Open data health" | default |
| Card pills | per part | Mailbox: success "Connected" (`circle-check`); warning "Paused" (`circle-pause`); critical "Disconnected" (`circle-x`). Daily report: success "Arrived"; neutral "Expected by 06:30" (`clock`); warning "Late" (`clock`); outline "No usual time". Queue: success "Healthy"; warning "Long wait" (`clock`) when the oldest wait passes 10 minutes; critical "Failed jobs" (`circle-x`) when any failed. AI spend: success "Within budget"; warning "Over budget" (`triangle-alert`); critical "AI stopped" (`circle-x`, from 120 %); outline "No budget set"; outline "Not metered" (V1). Data health: success "Above threshold"; warning "Below threshold" (E4's) [05 §3.3] | the variants |
| Alerts | an alert is active | Critical, `mailbox_disconnected`: "**Mailbox disconnected at 05:40.** A workspace admin must reconnect it." with "Open data sources" [board dialogs-and-feedback]. Warning, `report_late`: "**The daily report is 2 h 40 min late.** It usually arrives by 06:00; the last one came 17 Nov at 06:12. Check the OSS schedule and the mailbox." with "Open data sources" [ARCH · Operations]. Warning, `data_health_low`: "**Data health for 17 Nov is 74, below your threshold of 80.** Check what is missing before you rely on the notes." with "Open data health". Warning, `ai_spend_over`: "**AI spend passed today's budget:** USD 5.62 of USD 5.00. Non-urgent AI jobs are held until 00:00." [ARCH · Operations: hold non-urgent jobs]. Critical, `ai_spend_stopped` (120 %, P126): "**AI is stopped for today:** USD 6.12 of USD 5.00. No AI call runs until 00:00 or until the budget is raised. Incoming emails wait to be sorted." Warning, `jobs_waiting`: "**{count, plural, one {# job has} other {# jobs have}} waited over 10 minutes.** The oldest since 08:26." with "Open the processing queue". `role="alert"` only for an alert that appears after load | `.mailboxDisconnected`, `.reportLate`, `.healthLow`, `.overBudget`, `.jobsWaiting` |
| Card details by state | the part's state | Mailbox paused or disconnected adds "Since" "05:40". Report late: "Last report" "17 Nov · 06:12". No usual time: "Usual time" "—", tooltip "No usual time is set for this source". No budget: "of" line reads "No budget set", the meter hidden. Not metered (V1): "—" and "This install runs its own model, so calls aren't charged." Over budget: the line "2 non-urgent jobs held". AI stopped: the line "All AI calls are stopped until 00:00" and the meter full | the variants |
| Not enough data | a day has no score | In the chart a gap; in the table "—" with "No file for this day"; the line counts days with a score only | `serviceHealthFixtures.missingDay` |
| Support, default | grants answer | Title "Support access". Line "Support can read this workspace while you allow it. They can't change anything, they sign in with two-step verification, and every request they make is recorded in the audit log." Row: "Daniel Reyes" · "CellScribe support" · Pill "Until 19 Nov · 08:10" · "Granted by you on 18 Nov 2026 · 08:10 · Last used 08:32" · "Reason: Check why the 17 Nov file shows 12 missing cell-days" · "Extend" · "End access" · "Open in the audit log". Button "Grant access". "Past access", headers "Support person" · "Reason" · "From" · "Until" · "Ended"; "Expired", "Ended by you"; "Show more past access" | `supportGrantsFixtures.active` |
| Support, none active | no active grant | "Support access is off." (Mist 13/20) above "Grant access" | `.none` |
| Grant form | the form is open | Labels "Support person", "Reason", "Access lasts". Options "{name} · {team}". Reason help "What should support look at? It's kept with the grant and in the audit log. Don't paste passwords or keys." Segments "24 hours" · "3 days" · "7 days", "24 hours" chosen. Help "Read-only. Access ends on its own after this time; you can end it sooner or extend it." Buttons "Grant read-only access", "Cancel". Extend: "Extend to" · "24 hours from now" · "3 days from now" · "7 days from now"; "Extend access", "Cancel" | default, then Grant access |
| Verify again | "Grant read-only access" while the last two-step check is older than 5 minutes (ADR 0010 · J21-Q6); the API answers 403 with the problem type `mfa-required` (**proposed**) | Warning Banner in the form: "**Confirm it's you first.** Granting support access needs a two-step check from the last 5 minutes." Button "Verify again", which goes to the sign-in page and returns to J21 with the form open and the choices kept | `problemFixtures.mfaRequired` (**proposed**) |
| Validation | a field breaks its rule | "Choose a support person." · "Say why support needs access." · "Write at least 10 characters." · "Keep the reason under 500 characters." Under the field, input kept; focus on the first message | `.validation` |
| No support people (V1) | `mode` `none_set_up` | In place of the button: "No support person is set up on this install." · "Whoever runs your CellScribe install can add one with its command-line tool. Then you can grant access here." [P37] | `supportStaffFixtures.noneSetUp` |
| Air-gapped (V1) | `mode` `air_gapped` | "Support access isn't available on an air-gapped install." · "Download the diagnostic bundle below and send it to support." No button; no past table unless rows exist [P37] | `.airGapped` |
| Diagnostic bundle (V1) | flag `self_hosted` on | Title "Diagnostic bundle". Line "Versions, settings without secrets, recent logs and queue figures in one file, for you to send to support." Button "Download the diagnostic bundle" | `meFixtures.workspaceAdminSelfHosted` |
| Loading | first load | The header; the heading row with "Refresh" disabled; four cards in skeleton (a 14 title, a pill block, three 12 lines); the data health card's 196 block; the support card's title, line and two rows; `aria-busy="true"` | slow |
| Error | the health read fails | In place of the cards: critical icon, "Couldn't load service health" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The support card keeps working | error |
| Error, one part | a part is `unavailable` | In its card: "Couldn't check the mailbox", "Couldn't check the daily report", "Couldn't check the queue", "Couldn't check AI spend" or "Couldn't load data health"; "Reference {traceId}"; small secondary "Retry" | `.queueUnavailable`; partial |
| Error, support | a grants read fails | In the support card: "Couldn't load support access", the same lines and "Retry"; the health cards keep working | error, for the grants |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Stale | the stream has been down 30 s (C1's pill shows) | Warning Banner: "Live updates paused at {time}. The queue may be behind." with small secondary "Refresh", as F4 | `eventsFixtures.streamDropped`; no toolbar control |
| No permission | no `service_health.read`, or 403 on the health read | A8 in place [06 §3.3]. Without `support_grants.manage` the support actions show disabled with their reason | no permission; `.twoWorkspaces` |
| Success | a write is accepted | The toasts of section 7 | default, then a write |
| Not applicable | Waiting for approval, Offline | No source asks a second person to approve a support grant; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- No overlay of its own: the grant and extend forms are inline, and ending access asks for no confirmation (approved, P85). The frame's O1 to O4 and O14 [C1].
- **O4** links here, with `service_health.read` [06b · O4]. Its help for this page (proposed): "Check that mail, files and jobs are flowing, and what AI costs today. Grant support read-only access here when they need to look."
- **M10**, the service alert, goes to the workspace admin for the MVP alerts: the daily report 30 minutes late, data health below the threshold, AI spend over budget, and (1C, emails, P112, N19) a file that couldn't be read, `parse_failed`; V1 adds a licence that expires and a silent device. This page shows the first three and the parse failure; its link opens this page, or E4 for low data health [INV · M10; 06b · M10; 02 · N19]. J21 sends no email itself; no email tells a support person of a grant (approved, P85).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the settings menu first, with the content column beside it, 20 apart; health cards two to a row; the chart at the card's width; support rows keep their buttons at the end |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]; content 652: cards two to a row at 318; a support row's buttons wrap under its text; the past table scrolls sideways in its frame |
| Tablet, 768 to 1023 | Menu sheet; the settings menu as its full-width disclosure Button, first in the order, with the content column under it at full width: cards two to a row. Hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. The heading row wraps, "Refresh" at the end. One card to a row. The chart keeps 196 high at the card's width, with fewer date labels. Support rows stack: the text, then the three buttons at full width, "End access" last. The form's controls at full width; the segments scroll sideways in their track. Past access becomes cards: the person (600) with "Ended" at the end; "From … until …"; the reason; "Audit log" |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The frame's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Trend chart | One line reveal on first render; a refresh moves to the new values at `--dur-panel` [MP 8.1] | Drawn at once |
| Spend meter | Its fill moves to a new value at `--dur-panel` | Set at once |
| Segments, buttons | Colour at `--dur-fast` | The same |
| Forms opening, rows moving to Past | In place, without motion | The same |
| Busy buttons | The icon spins (`animate-spinner`) | Still icon |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Skeleton | The export's pulse | Still |

## 12. Accessibility

- `h1` "Service health and support"; document title "Service health and support · CellScribe". The settings menu is `nav aria-label="Settings"` with this entry current [C1 §12]. `h2` "Health", each card's title an `h3`; "Support access" and "Diagnostic bundle" are `h2`.
- Each status is a word on its pill, never colour alone [MP 6.11]. The RuleRows are a `dl`.
- The trend chart is `role="img"`, named "Data health over 14 days, 4 to 17 Nov: lowest 90 on 16 Nov, latest 92, threshold 80" (proposed), with its table view as a visually hidden table of day and score [05 §10; DID · Accessibility]. The meter is `role="meter"`, named "AI spend today, USD 1.84 of USD 5.00", with its values.
- Buttons keep their visible label first [WCAG 2.5.3]: "End access for Daniel Reyes", "Extend access for Daniel Reyes", "Open in the audit log for Daniel Reyes".
- The forms are named "Grant support access" and "Extend access for {name}"; messages tie to fields through `aria-describedby`; the SegmentedControls are `role="radiogroup"` named "Access lasts" and "Extend to".
- Focus: after a grant, the new row's name (`tabindex="-1"`); after end, "Grant access"; after cancel, the form's trigger.
- Live region: one polite `role="status"` for the toasts; an alert that appears after load is announced once through its banner's `role="alert"`. Figures changing on a refresh are not announced.
- `--focus-ring` on every control. AA in Midnight and Daylight; surfaces solid under reduced transparency or the solid surfaces setting (P43). At 320 wide the cards reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The four health cards show the mailbox, the daily report against its usual time, the queue and AI spend against the budget, each with its pill word and icon | "J21 shows the health of the workspace" |
| 2 | Each alert kind shows its banner with its first action; a new one after load is announced once | "J21 shows each active alert" |
| 3 | The data-health chart shows 14 days with its table view; a day with no score is a gap and "—" with its reason; the threshold is in words | "J21 shows the data-health trend" |
| 4 | A part marked unavailable shows its own error while the others work | "J21 keeps working when one part fails" |
| 5 | Granting sends one `POST` with an `Idempotency-Key`, the chosen person, the reason and 24, 72 or 168 hours; the row shows its end and the toast names it | "J21 grants support access" |
| 6 | The form refuses a missing person or a reason under 10 or over 500 characters, under the field, input kept | "J21 validates the grant form" |
| 7 | Extend sends `If-Match` and the new duration; End sends `If-Match` and moves the row to Past access; 409, 404 and 412 give their copy and refetch | "J21 extends and ends support access" |
| 8 | A failed grant or end says only what failed and refetches the list; it never states the access | "J21 claims nothing when a support write fails" |
| 9 | "Open in the audit log" opens J14 filtered to the person and the grant's days | Playwright: "J21 opens a grant's use in the audit log" |
| 10 | Without `service_health.read`, A8; without `support_grants.manage`, the support actions are disabled with their reason; O4 hides its link without the capability | Playwright: "J21 shows Access denied to a manager" |
| 11 | With `self_hosted` on, the bundle card shows and downloads; with it off, the card is absent; `none_set_up` and `air_gapped` show their copy | "J21 shows the self-hosted parts only with their flag" |
| 12 | Loading, error, support error, rate limited and stale show their copy | "J21 shows its loading and error states" |
| 13 | 1920, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "J21 at the test widths" |
| 14 | No serious or critical axe violation in both themes at 1440 and 390, with the grant form open and closed | Playwright: "J21 passes accessibility checks in both themes" |
| 15 | At 120 % of the budget the card shows "AI stopped" and the critical banner; between 100 % and 120 % it shows "Over budget" | "J21 shows the AI hard stop" |
| 16 | A grant refused for an old two-step check shows "Confirm it's you first." and keeps the choices | "J21 asks for a fresh check before granting" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J21-Q1 · P85:** CellScribe sets a daily AI budget per workspace from its plan, shown read only in the subscription's currency; a self-hosted install with its own model shows "Not metered". The budget's value is set with the pilot's terms (02 §8).
- **J21-Q2 · P85:** support access lasts 24 hours by default, or 3 or 7 days, with a reason of 10 to 500 characters, one active grant per support person, and an extension counting from now.
- **J21-Q9 · 1C, emails:** service alerts have six kinds (P112); `parse_failed` is added to this page's alert kinds. Its banner copy is not set: proposed warning "**A file couldn't be read.** KPI_NR_17Nov.xlsx, 18 Nov · 06:12. No analysis ran." with "Open data health" (E4). To confirm.
- **J21-Q3 · P85:** J21 shows M10's three alerts (now four with the parse failure, J21-Q9); model errors stay with the CellScribe team; ending access needs no confirmation.
- **J21-Q4 · P85:** the admin tells the support person in their own ticket, since no email names a grant.

**Settled by ADR 0010 (20 Nov 2026):**

- **J21-Q5 · ADR 0010:** (a); one composed read, each part with `status` and `checked_at`; 200 when any part loads; 2 s per part.
- **J21-Q6 · ADR 0010:** all five accepted. The grantee list is the support directory, names only (J14-Q5); renewal updates `ends_at`, audited with both ends; `last_used_at` is written at most once a minute; `/v1/me` gains `support_grants[]`; granting needs MFA no older than 5 minutes; the definer function writes both chain entries.
- **P126 · ADR 0010 (M10-Q6):** at 120 % of the AI budget, all AI calls stop until the next day or a raised budget; classification then waits. Between 100 % and 120 % only non-urgent AI jobs are held (report notes, bulk re-runs, summaries).

**Still open for the architect:**

- **J21-Q7 · The diagnostic bundle (V1).** Its scope (this workspace's logs and queue figures with the install's versions and settings, or the whole install from J17), the log window, whether it builds as a job, and how the web learns that an install is air-gapped or has no support person (here `mode` in the support-staff read). Recommendation: this workspace's part only on J21, logs scrubbed of client content as telemetry is [ARCH · Operations], audited.

**Settled in the group review (main thread, 20 Nov 2026):**

- `self_hosted` is set for the organisation; J21 reads it through its workspace's organisation [0009 · C12], not from the workspace.

**For a later step:**

- **J21-Q8 · Contract, step 2.5:** `/service-health`, `/support-staff`, `/support-grants` with `extend` and `end`, `/diagnostic-bundle`; the alert kinds; the 409 for a second grant.
- **J21-Q9 · Settings that feed this page:** the data-health threshold is set in J6 (P73) and the usual arrival time in J7 (P78).
- **J21-Q10 · A threshold line** on the trend chart needs the "limit" part that D8 proposes (02b §1); until it is approved, the threshold is stated in words.

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`service-health-*`, `support-*`). Granting and extending support access answer the fresh two-step check (5 minutes); no O13, as P85 says.

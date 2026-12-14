# J14 · Audit log

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J14 · Audit log [INV · J14] |
| Route | `/w/[workspaceId]/settings/audit-log`, route group `(app)`, inside the app frame (C1) with Settings as the current rail area and the settings menu of C1 §4.4, its "Workspace" group, this entry current [06b · J14; C1 §4.4]. Query: `?actor=agent`, the agent's history [06b · J14; INV · F]; `?actor=agent:{runId}`, one run [F3 §7]; and (proposed) `?actor=` `people`, `support`, `system` or a user ID; `?kind=` one of the seven kinds (4.2); `?since=` and `?until=`, days `YYYY-MM-DD` in the workspace zone (not `from`, which other pages use for where they were opened from [B5 · Q6]); `?event={seq}` opens one event |
| Release | MVP (no flag) [06b · J14] |
| Label | confirmed [INV · J14]. `GET /audit` and `POST /audit/verify` are the source's [DID · Endpoints]; the filters, the event's detail, the chain card and the export's columns are **inferred** or **proposed** (section 6) |
| Can see it | `audit.read`: WA, MG and VW [07b · 4]. A reviewer, an engineer, a field engineer or a care agent gets A8 |
| Can act on it | Filter, open an event, export: `audit.read`, the export included [06b · J14; 07b · 4]. Check the chain: `audit.verify` (WA) [07b · 4; DID · Endpoints, "the audit log and its chain check"]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" for the plain header and the banner slot [patterns · E7], and E6's and F4's table form for the events: a frame with a toolbar, a sticky header, 48-high rows and a footer [patterns · E6; F4 §4]. One event's detail opens in the kit Drawer as F7 opens a held email below 1280 [F7 §2; 05 §6.2]: here at every width, since the settings column leaves the body 864 wide at most, under the 920 that a list beside a side card needs. The chain card is a Card of RuleRows, as E7's side card, placed above the table [patterns · E7].

Boards: `reference/extracted/boards/e7-approvals.html`, `e6-analysis-results.html`, `tables.html`, `dialogs-and-feedback.html` (Drawer), `cards.html`. Screenshots: `reference/screenshots/e6-analysis-results--midnight.png`, `tables--midnight.png`, `dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`, `e7-approvals--midnight.png`.

## 3. Purpose, entry points and exits

Show every event on this workspace's audit chain, who or what caused it and when, so a person can trace any figure, decision or change back to its inputs, filter and export the events, and a workspace admin can check that the chain is unbroken [INV · J14; ARCH · Security, Audit trail].

- **Entry points.** The settings menu; F3's audit card, "Open in the audit log", with `?actor=agent:{runId}` [F3 §7]; J21's "Open in the audit log" for a support grant, with `?actor={userId}&since=&until=` [J21 §7]; the address typed.
- **Exits.** An event's target opens its page, through `target.nav` (inferred, as F4's `target`): such as F3 for an email, E6 for a run, D4 for an issue, G2 for a report, J10 for a setting.

### 3.1 What the chain records

| Recorded | Kept | Source |
| --- | --- | --- |
| Every state change, tool call, model call, approval and admin action, as one append-only event that stores the hash of the one before | 7 years by default, 3 to 10 as the workspace sets; never edited; older years archived as signed files | [ARCH · Security, Audit trail; DID · Retention; 0009 · C8] |
| Each input file with its hash; rule and model versions; the prompt and the output | Versions and hashes for the full period; prompt and output text 90 days by default (30 to 365), then removed by the nightly purge | [PLAN · Audit trail; N18; DID · Retention] |
| For each reply: the email's hash, rule and model versions, prompt, output and approver | as above | [PLAN · Step by step, 8] |
| Every change in Email agent settings | 7 years | [INV · J10] |
| Support: each grant, extension and end, on this chain with a reference from the organisation's chain; each request a support person makes, recorded by the API | 7 years | [0009 · C7; 0007 · B4; 07 §9] |
| An organisation admin's action on this workspace, such as assigning its admin, with a reference from the organisation's chain | 7 years | [0009 · C4, C7] |
| Each archive of an old year, and each partition drop that removed this workspace's rows | 7 years | [0009 · C8] |
| Each export of this log (inferred, as P68 sets for F6); each chain check (proposed, J14-Q4) | 7 years | — |

- **Not recorded:** a member reading a page, this one included (inferred: no source lists reads, except support's [0007 · B4]).
- **Every event holds** `workspace_id`, `seq` (its place in the chain), `at`, `actor`, `action`, `target`, `detail`, `prev_hash` and `hash`; the application may select and insert, never update or delete [DID · Audit chain]. The actor is a user ID, `agent:<run ID>` or `system` [DID · Audit chain]; for support, the support person's user ID, with the grant named in the detail (inferred [07 §9]).
- **The organisation's own chain** (`audit.org_event`) holds organisation-level events [0009 · C7]. J14 shows this workspace's chain only; an event that the organisation's chain also references says so in its detail.

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Audit log" first. The regions after the menu all sit in the content column.

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Settings menu | First in the order. C1 §4.4: from 1024 a 240-wide column at the start; below 1024 the disclosure naming "Audit log" | `SettingsMenu` `column` (`w-rail`) or `disclosure` |
| Content column | The rest of main with no narrower cap, a stack, gap 20: 864 at 1440, 724 at 1280, 652 at 1024 (worked out as J13 §4) | `grow min-w-0 flex flex-col gap-page-region` |
| Page header, plain | Title and Mist line at the start; secondary "Export the list" (`download`) at the end, as F6; the row 50 high | `PageHeader` |
| Banner slot | The broken-chain banner (critical) | `Banner` critical |
| Chain card | Card 18 × 20, gap 10: head (title, status Pill at the end); RuleRows "Last check", "Kept for", "Prompt and output text", "Archived years"; a Mist 12/16 line; secondary sm "Check the chain" at the foot | `Card` `py-card-block px-card-inline gap-card-tight`, `RuleRow`, `Pill` |
| Events frame | `cs-tablewrap`. Toolbar (padding 14 16 12 20, wraps, gap 12): the card title "Events" over a Mist 12/16 hint naming the zone, small secondary "Refresh" at the end; then the filters row (4.2). The table (4.1). Footer: the Mist count, small tertiary "Show more events" | `Table` (frame, sticky header, `num` cells) |
| Event detail | The kit Drawer from the inline end, `w-drawer`, `glass`, over the scrim; it scrolls on its own (4.3) | `Drawer` |

### 4.1 The table

| Column | Content | Alignment |
| --- | --- | --- |
| When | "18 Nov · 08:36:12", seconds included (an audit trail orders by the second) | start, tabular; padding 20 at the start |
| Who | The actor's name at 500; under it in Mist 12/16 its kind: "Email agent", "Support · {team}", "CellScribe" for `system`; nothing for a member | start |
| What | The event's label, a button in `primary-text` that opens the detail | start |
| Target | Its label, a link when it has a page; Mist text when not; "—" with its reason when there is none | start |
| Event | `seq`, such as "48,236" | end, tabular |

Newest first (proposed), 50 a page, cursor paging [DID · Conventions]. The table's minimum width is 760 (proposed); below it scrolls sideways in its frame with the header sticky, as E6.

### 4.2 The filters row

A row that wraps, gap 8 × 12:
- the kind chips, wrapping: "All", "Input files", "Steps and tool calls", "Rules and models", "Prompts and outputs", "Approvals", "Admin actions", "Support access" (approved, P83; from the inventory's list and the source's "state change, tool call" [INV · J14; ARCH · Audit trail]);
- "Who", a Select: "Anyone", "People", "Email agent", "CellScribe", "Support";
- "From" and "To", the shared day filter (E1's browser date input, moved to `components/ui` under P39), twice;
- tertiary "Clear the filters", while any filter is set.

A person or one run chosen through a link or the detail's "Show only" shows as a removable Chip, "Only {label}", before the Select, which then reads "Anyone".

### 4.3 The event detail, in order

1. Head: "Event {seq}" (card title) and the small close IconButton (`x`), as the board draws the drawer.
2. The label at 600 15/22; then a `dl` (13/20, labels in `text-label` Mist): "When" ("18 Nov 2026 · 08:36:12 Asia/Riyadh", then in Mist the UTC instant "2026-11-18T05:36:12.418Z"); "Who"; "Kind"; "Target" (a link when it has a page).
3. "Details": the `dl` rows the API returns, as given.
4. "Versions", when present: rules, model, prompt, tool schemas, each in `text-code`.
5. "Hashes", when present: input file, email, prompt, output; each a wrapping mono line with a small IconButton "Copy" (`copy`).
6. "Prompt and output", for a model call: each text in a Card flat block at 13/20, as stored (masked at intake [03 §10]), with "Kept until {date}". Once removed, the line of section 8 takes its place.
7. "Chain": "Position" `seq`; "Previous hash" and "Hash", mono, wrapping; and, when set, "Also referenced on the organisation's chain."
8. Foot: tertiary sm "Show only {actor}".

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `Card` (flat), `RuleRow` (P14), `Pill` (success, critical, neutral, outline), `Table`, `Chip` (removable), `Select`, the shared day filter (`components/ui`, P39), `Button` (secondary; secondary and tertiary small), `IconButton` (small), `Drawer`, `Scrim`, `Banner` (critical), `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. `SettingsMenu` is C1's (C1 §5). No new component.
- Icons, lucide names proposed for step 2.2 [05 §9]: `download`, `rotate-ccw` (Refresh), `circle-check`, `circle-x`, `clock`, `copy`, `x`, `octagon-alert` (the critical banner, as F1).
- Code home, feature `admin` [06 §2.2]: `components/audit-chain-card.tsx`, `audit-filters.tsx`, `audit-events-table.tsx`, `audit-event-row.tsx`, `audit-event-card.tsx` (phone), `audit-event-drawer.tsx`, `audit-event-text.tsx`, `export-audit-button.tsx`; `services/audit-service.ts` (`list`, `get`, `chain`, `verify`, `exportCsv`) with `.mock.ts` and `.http.ts`; `store/audit-store.ts` and `audit-chain-store.ts`; `hooks/use-audit-events.ts`, `use-audit-event.ts`, `use-audit-chain.ts`; `lib/audit-query.ts` (nuqs); `lib/audit-kinds.ts` (kind words and order). Copy namespace `admin`. F3's audit card reads the same endpoint from feature `email-agent`; features never import each other (P39).

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Events | page of events | — | rows, newest first; 50 a page | `GET /v1/workspaces/{ws}/audit?actor=&kind=&since=&until=&limit=50&cursor=` ([DID · Endpoints] `GET /audit`; the filters are **inferred**); cursor paging [DID · Conventions] | `features/admin/mocks/audit.fixtures.ts` · `auditFixtures.referenceMorning` (24 events, 18 Nov 06:12:03 to 08:36:40, seq 48,213 to 48,236, **proposed**: F3's daily report run, D4's note, E7's decisions, J21's grant and two support reads); `.agentRun` (the nine of F3's `runAuditFixtures.dailyReport`, copied, not imported); `.long` (500, faker on the shared fixed seed); `.empty` |
| `seq` | integer (bigint) | — | "48,236"; the detail's address | `data[].seq` [DID · Audit chain] | as above |
| `at` | RFC 3339 with microseconds, UTC | — | "18 Nov · 08:36:12" in the zone; the detail adds the UTC instant | `data[].at` [DID · Audit chain] | against `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) |
| `actor` | `{ kind: person, agent, system or support; id; label; team_label }` | — | Who and its sub-line (4.1); "You" for the signed-in person (as E7) | `data[].actor` (**inferred**: the raw actor [DID · Audit chain] with display text from the API; members' names through 0009 · C5; support people's through their grant, J14-Q5) | "Muhammad Aziz"; "Email agent"; "CellScribe"; "Daniel Reyes" · "CellScribe support" (**proposed**) |
| `label` | display text | — | the What column and the detail's heading. The raw `action` code is never shown | `data[].label` (**inferred**: display text from the owning module in the request's locale, as E7-Q2 recommends) | "Received KPI_NR_17Nov.xlsx by email", "Ran today's analysis", "Wrote the note on NR_0412_2", "Approved the note on NR_0412_2", "Sent the reply to Optimisation team", "Granted support access to Daniel Reyes", "Read issues as support" (**proposed**) |
| `kind` | enum `input_file`, `step`, `rules_and_models`, `prompt_and_output`, `approval`, `admin`, `support` | — | the chip that matches; the detail's "Kind" | `data[].kind` (**inferred**: the API maps each `action` to one kind; approved, P83) | one per fixture event |
| `target` | `{ label, nav }` or null; `nav` a navigation ID and its params | — | the Target cell and the detail | `data[].target` (**inferred**: the raw `target` [DID · Audit chain] resolved by the API, as F4's `target`) | "Daily KPI report · 18 Nov" → F3; "NR_0412_2" → D4; null for a retention event |
| Actor label | display text, or null | — | the "Only {label}" chip | `actor_label` beside the page, sent on every page (**inferred**; B81, batch 5.6). An entry's `id` is derived, a UUID v5 of the workspace's ID and its `seq`, never stored (batch 5.5), and its `seq`, `actor`, `kind` and `target` are always sent | "Email agent · Daily KPI report, 18 Nov" for `.agentRun` |
| Event detail | `{ …the row, detail_rows: [{ label, value, format: text, number, time, code or hash }], versions { rules, model, prompt, tool_schemas }, hashes { input_file, email, prompt, output }, text { prompt, output, kept_until, removed_at }, prev_hash, hash, org_ref }` | — | 4.3; values shown as plain text, never as markup | `GET /v1/workspaces/{ws}/audit/{seq}` (**inferred**); `versions` and `hashes` for the full period, `text` within its retention [N18] | `auditDetailFixtures.modelCall` (model "Gemini Flash-Lite", prompt "note-3" (**proposed**), kept until 16 Feb 2027); `.textRemoved` (an event of 10 Aug 2026, text removed 8 Nov 2026); `.inputFile` (KPI_NR_17Nov.xlsx, its SHA-256); `.supportGrant` (`org_ref` true); `.supportRead` |
| Hashes | 32 bytes each | — | 64 lowercase hex characters, mono, wrapping | as above | fixed values on the seed |
| Chain summary | `{ last_seq, first_seq, retention_years, prompt_retention_days, archived_years[], last_check { at, by, result unbroken or broken, events_checked, broken_at_seq } or null, check_running }` | years; days; events | the chain card | `GET /v1/workspaces/{ws}/audit/chain` (**inferred**; the retention values are the workspace's choice, kept in its settings [U12]) | `auditChainFixtures.unbroken` (checked 17 Nov 2026 · 18:05 by the person of `meFixtures.workspaceAdminOnly`, "you" for that persona; 48,190 events), `.notChecked`, `.checking`, `.broken` (at 48,117), `.archived` (2019 and 2020, for the line only) |
| Check | job link | — | the card's checking state | `POST /v1/workspaces/{ws}/audit/verify` [DID · Endpoints], with an `Idempotency-Key`, answered 202 with a job (**inferred**: a 7-year chain is long work [DID · Conventions]; J14-Q4) | `auditChainFixtures.checkAccepted` |
| Export | a CSV file | rows | section 7 | `GET /v1/workspaces/{ws}/audit/export?actor=&kind=&since=&until=` answering `text/csv`, under `audit.read`, with one audit event per export (the route is **inferred**; the rule follows P68) | `auditFixtures.exportCsv` |
| Time zone | IANA zone | — | the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager: reads, cannot check), `.workspaceAdminOnly` (checks), `.viewer`, `.engineerNoApprovals` (A8) |
| Live events | `job.progress` for the check; `reset` | — | not shown | `GET /v1/workspaces/{ws}/events` [07 §8; 06 §6.5] | `features/admin/mocks/audit-events.fixtures.ts` · `auditJobEventsFixtures.checkDone`, `.checkBroken`, `.checkFailed` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.conflict` (a check already running); new `.exportTooLarge` (422, **proposed**) |

- **No live list.** 07 §8 names no event for audit records, and the log grows by the second; the list reads once and "Refresh" reads the first page again. Only the check follows `job.progress` [06 §6.5].
- **Prompt and output text** is read only when a detail opens, is never cached beyond the drawer's store entry, and never enters the list or the export (approved, P83).
- **Filters** are validated by the API; an unknown value falls back to its default, left out of the address [06 §10].
- **Mocks.** A mock check plays `auditJobEventsFixtures.checkDone` after two seconds; a mock export returns the fixture CSV and adds its own event to the in-memory list [06 §7].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Filter | A kind chip; "Who"; "From" or "To" | Sets `?kind=`, `?actor=`, `?since=` or `?until=` and reads the first page | `audit.read` | none | The table narrows; the count follows | The frame shows the error state |
| Clear the filters | Tertiary "Clear the filters"; a chip's remove button | Removes the parameters, or that one | `audit.read` | none | Every event shows | — |
| Open an event | The What button; Enter on a focused row; on phones the card | Sets `?event={seq}` and opens the drawer | `audit.read` | none | The drawer shows; focus moves to its heading | In the drawer: "Couldn't load this event" with "Retry"; 404: "No event {seq} in this workspace's log." |
| Close the event | The close button, Escape, the scrim, Back | Clears `?event=` | `audit.read` | none | Focus returns to the row's What button | — |
| Show only this actor | Tertiary sm in the drawer | Sets `?actor=` to the actor's ID or run, closes the drawer | `audit.read` | none | The "Only {label}" chip shows | — |
| Open the target | The Target link | Opens its page | that page's view capability | none | The page opens | Plain text when not allowed (inferred, as F4) |
| Copy a hash | The small IconButton | Writes the hash to the clipboard | `audit.read` | none | Toast "Hash copied" | Alert toast "Couldn't copy. Select the hash and copy it." |
| Show more events | Small tertiary in the footer, while `next_cursor` holds | Reads the next 50 | `audit.read` | none | Rows join the end; focus stays | Alert toast "Couldn't load more events" with "Retry" |
| Refresh | Small secondary "Refresh" in the toolbar | Reads the first page again | `audit.read` | none | The newest events show | The error state |
| Export the list | Secondary in the header | Streams a CSV of every event the filters match, not only the pages loaded, up to 10,000 rows; above that the API answers 422 (ADR 0010). Columns (proposed): Event, Time (UTC, ISO 8601), Time ({zone}), Who, Who kind, What, Kind, Target, Previous hash, Hash. No detail rows, prompt or output text (approved, P83). File `audit-log-2026-11-18.csv`, the day in the zone. A cell starting with `=`, `+`, `-` or `@` gets a leading apostrophe, as F6. The export writes its own event | `audit.read` only (as P68) | none | Toast "Export ready · {count} events"; the browser saves the file | Alert toast "Couldn't export the events. The request timed out." with "Retry". 422 too large (more than 10,000 events): "Too many events to export at once. Choose a shorter period." 429: "Too many requests. Try again in {seconds} seconds." |
| Check the chain | Secondary sm "Check the chain" | `POST …/audit/verify`; a job (202), one per chain at a time and at most one every 10 minutes; a nightly check also runs (ADR 0010 · J14-Q4). The card shows its checking state until `job.progress` (resource `audit_chain`, the workspace's ID, version null; batch 5.5) reports the job done, then reads the summary | `audit.verify` | none: a check changes nothing | Status announcement and the card: "Chain checked: unbroken, {count} events." Broken: section 8 | Alert toast "Couldn't start the check. The request timed out." with "Retry", the same key. 409: status toast "A check is already running. Its result appears here." 429 inside the 10 minutes: status toast "A check ran a moment ago. You can check again in {minutes} min." 403: "You don't have access to check the chain." and `/v1/me` refreshes |
| Retry | "Retry" in an error state | Reads that part again | `audit.read` | none | The part fills | The error stays, with its reference |

- Without `audit.verify`, "Check the chain" shows disabled, focusable, with its reason from `required_roles`, such as "Workspace admins can check the chain" [06 §8].
- "Export the list" is disabled with the reason "No events match these filters." when the table is empty. While busy it reads "Exporting…"; the list stays usable.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the reads answer | Title "Audit log". Line "Every file, rule and model version, prompt, output, approval and admin action in this workspace, in an unbroken chain". Button "Export the list". Toolbar "Events", hint "Times in Asia/Riyadh · UTC+03:00", "Refresh". Chips as 4.2. Select "Who": "Anyone" · "People" · "Email agent" · "CellScribe" · "Support". Labels "From", "To". Headers "When" · "Who" · "What" · "Target" · "Event". Footer "{count, plural, one {Showing # event} other {Showing # events}}" · "Show more events" | default |
| Chain card | the summary answers | Title "Chain check". RuleRows: "Last check" · "17 Nov 2026 · 18:05 by {name} · 48,190 events" ("you" for the signed-in person); "Kept for" · "7 years. Older years are archived as signed files."; "Prompt and output text" · "90 days. Versions and hashes stay for the full period."; "Archived years" · "None yet", or "2019, 2020". Line "Each event stores the hash of the one before it, so a changed or missing event shows when the chain is checked. CellScribe also checks it every night." Button "Check the chain" | `auditChainFixtures.unbroken` |
| Chain pills | per result | Unbroken: success pill, `circle-check`, "Unbroken". Broken: critical pill, `circle-x`, "Broken". Not checked: outline pill, "Not checked yet", and "Last check" reads "Not checked yet". Checking: neutral pill, `clock`, "Checking", the button busy, the line "Checking the chain. You can leave this page; the result stays here." | `.unbroken`, `.broken`, `.notChecked`, `.checking` |
| Broken chain (approved, P83) | `last_check.result` is broken | Critical Banner (`octagon-alert`; `role="alert"` only when the result arrives while the page is open): "**The chain is broken at event {seq}.** Its stored hash doesn't match the event before it, so an event may have been changed or removed. Nothing has been repaired. Export the list and tell CellScribe support." with tertiary sm "Show event {seq}" | `.broken` |
| Dashes | a value is missing | Target: "—", tooltip and accessible name "No target: this event is about the whole workspace". In the detail, a section with nothing in it is left out | default |
| Prompt text removed | `text.removed_at` set | "Prompt and output text was removed on {date}, after {days} days, as this workspace keeps it. The version and hash stay." | `auditDetailFixtures.textRemoved` |
| Cross-scope event | `org_ref` true | In the detail's Chain section: "Also referenced on the organisation's chain." | `.supportGrant` |
| Loading | first load | The header and toolbar render; the chain card's four rows in skeleton; eight skeleton rows in the columns' shape; `aria-busy="true"`. The drawer: its heading, then three blocks of 12 and 24 lines | slow |
| Empty | no event yet | In the frame, the Cards board's form (P12): "No events yet" · "Events appear here as files arrive, notes are written and settings change." No button | empty |
| Empty, filtered | the filters match nothing | "No events match these filters" · "Try another kind, person or period." · small secondary "Clear the filters" | empty, with a filter set |
| Error | the list fails | In the frame: critical icon, "Couldn't load the audit log" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry" | error |
| Error, one part | the chain summary or one event fails | The chain card alone: "Couldn't load the chain check", the same lines and "Retry"; the drawer alone: "Couldn't load this event", the same lines and "Retry" | error, for one part |
| Check failed | the check's job fails | In the card: "Couldn't finish the check" · "Reference {traceId}" · small secondary "Check again". The last result stays | `auditJobEventsFixtures.checkFailed` |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| No permission | no `audit.read`, or 403 on the list | A8 in place [06 §3.3]. Without `audit.verify` the check button is disabled with its reason | no permission; `.engineerNoApprovals` |
| Success | an export or a check completes | The toasts and the card of section 7 | default, then an action |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Validation, Offline | The log records what happened; it holds no KPI period, note or form; the filters accept only valid values; no live stream to pause; offline is the field app's [06 §9] | partial and stale behave as default |

## 9. Overlays and emails

- No overlay of its own. The detail uses the kit Drawer, as F7's held email does [F7 §2]; it carries no O ID. The frame's O1 to O4 and O14 [C1].
- O4's help for this page (proposed): "Each row is one event on this workspace's chain. Open a row to see its versions, hashes and, for 90 days, the prompt and output. Workspace admins can check the chain."
- No email from J14. A daily digest hash goes to the workspace admin [ARCH · Security]; its email is a proposal, not part of this page [N19].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the settings menu first, with the content column beside it, 20 apart (864 at 1440, 724 at 1280). At 1280 the table scrolls sideways in its frame, header sticky. The drawer is 480 wide at the inline end over the scrim |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]; content 652. The filters wrap to two lines; the table scrolls sideways |
| Tablet, 768 to 1023 | Menu sheet; the settings menu as its full-width disclosure Button, first in the order, with the content column under it at full width. Hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. "Export the list" under the line at full width. Chain card: RuleRows stack label over value; "Check the chain" at full width. Toolbar stacks: title and hint, "Refresh", the chips (wrap), "Who" at full width, "From" and "To" side by side. Rows become cards as the Tables board draws them (padding 12 × 14, gap 6): the label at 600 with the time at the end; "{who} · {target}"; "Event {seq}" in Mist. The drawer takes the full width and height |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The frame's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Chips, buttons | Colour at `--dur-fast` | The same |
| Drawer | Slides from the inline end at `--dur-panel`, `ease-enter`, out with `ease-exit`; the scrim fades with it (P55, as F7) | Fade |
| Busy buttons (check, export) | The icon spins (`animate-spinner`) | Still icon |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Tooltips | Fade at `--dur-menu` | Instant |
| Skeleton | The export's pulse | Still |

The drawer is glass over the panels: two blurred layers, with the top bar's fill kept without its blur (P56).

## 12. Accessibility

- `h1` "Audit log"; document title "Audit log · CellScribe". The settings menu is `nav aria-label="Settings"` with this entry current [C1 §12].
- The table has a visually hidden caption "Audit events, newest first"; headers are `th scope="col"`. Each What button keeps the label first: "{label}, open details". The zone is named in the hint and in the table's accessible name (P59).
- The chips are `role="group"` named "Kind", each `aria-pressed`; "Who" is labelled; "From" and "To" are labelled date inputs. The removable chip is named "Remove the filter: only {label}".
- Times are `time` elements with their instant. Hashes have `translate="no"` and are named "{name} hash" for screen readers; the copy button reads "Copy the {name} hash".
- The drawer is `role="dialog"` with `aria-modal="true"`, named "Event {seq}": focus moves to its heading, is trapped inside, Escape closes, and focus returns to the row's What button.
- Live region: one polite `role="status"`. After a filter change: "{count, plural, one {Showing # event} other {Showing # events}}". After a check: "Chain checked: unbroken, {count} events.", or the broken banner's `role="alert"`. After an export: "Export ready, {count} events." Nothing on the first load.
- Keyboard order: the settings menu, "Export the list", the chain card's button, the toolbar's "Refresh", the chips, "Who", "From", "To", "Clear the filters", each row's What then Target, "Show more events". `--focus-ring` on each.
- Status is a word on its pill, never colour alone [MP 6.11]. AA in Midnight and Daylight; surfaces solid under reduced transparency or the solid surfaces setting (P43). At 320 wide the cards reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each row shows When with seconds, Who with its kind, What, Target and Event, newest first; 50 a page; "Show more events" sends the cursor and appends | "J14 lists audit events newest first" |
| 2 | `?actor=agent` shows the agent's events and `?actor=agent:{runId}` one run, with the "Only {label}" chip; F3's link lands filtered | Playwright: "J14 opens the agent's history from F3" |
| 3 | Kind, Who, From and To set their parameters; a reload restores the view; an unknown value falls back | Playwright: "J14 keeps its filters in the URL" |
| 4 | Opening an event sets `?event=`, shows its versions, hashes and chain fields, and traps focus; closing returns focus | "J14 opens an event in the drawer" |
| 5 | A model call within its retention shows the prompt and output with "Kept until"; after it, the removed line, with the version and hash still shown | "J14 follows the prompt retention rule" |
| 6 | "Check the chain" sends one `POST` with an `Idempotency-Key`, shows Checking, and on the job's end shows Unbroken; a broken result shows the critical banner and pill | "J14 checks the chain and shows the result" |
| 7 | Without `audit.verify`, the check button is disabled with its reason; without `audit.read`, A8 | "J14 explains the check for a role that cannot run it" and Playwright: "J14 shows Access denied without audit.read" |
| 8 | Export downloads a CSV of every matching event with the columns of section 7, no prompt or output text, formulas neutralised; it is disabled when nothing matches; too large shows its toast | "J14 exports the filtered events as CSV" |
| 9 | Empty, filtered empty, error, one-part errors, check failed and rate limited show their copy | "J14 shows its empty and error states" |
| 10 | A missing target shows "—" with its reason, never a blank | "J14 shows a dash with its reason" |
| 11 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the rows are cards and the drawer is full screen | Playwright: "J14 at the test widths" |
| 12 | No serious or critical axe violation in both themes at 1440 and 390, with the drawer open and closed | Playwright: "J14 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J14-Q1 · P83:** a broken chain shows a critical banner naming the first broken event and repairs nothing. The workspace admins are told in O3, and the CellScribe team through a new security alert.
- **J14-Q2 · P83:** the export holds the display columns with each event's hashes and no prompt or output text, so a file cannot outlast the 90-day rule.
- **J14-Q3 · P83:** seven kinds: input files, steps and tool calls, rules and models, prompts and outputs, approvals, admin actions, support access.

**Settled by ADR 0010 (20 Nov 2026):**

- **J14-Q4 · ADR 0010:** (a); one verify job per chain at a time, at most one per 10 minutes, plus a nightly check. Audit rows leave only as an archived oldest segment with an anchor, and partition drops go on a platform chain (rule 18). The retention floor is 12 months (P124).
- **J14-Q5 · ADR 0010:** a definer function, names only, in two reads: an actor resolver for names in the workspace's own audit rows, with support tagged as CellScribe support; and a support directory, names only, for callers who may grant support.
- **J14-Q6 · ADR 0010 (F6-Q3):** (a); the export streams up to 10,000 rows and answers 422 past it; formula cells are guarded.

**Settled in the group review (main thread, 20 Nov 2026):**

- J14 accepts both `?actor=agent` (06b) and `?actor=agent:{runId}` (F3), as section 1 says.

**For a later step:**

- **J14-Q7 · Contract, step 2.5:** `?actor=` with `agent` (06b) and `agent:{runId}` (F3-Q7: both hold here), `people`, `support`, `system` or a user ID; `?kind=`, `?since=`, `?until=`, `?event=`; `/audit/{seq}`, `/audit/chain`, `/audit/export`; the job kind of a check.
- **J14-Q8 · The organisation's chain.** B2, B3, I1, I2 and J3 write to `audit.org_event` [07b · 1], but no screen in the inventory reads it. For the main thread with the I and J3 specs.
- **J14-Q9 · Archived years.** Whether an archived year's signed file can be downloaded here, and by whom. Not in the inventory's actions; the line shows the years only.

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`audit-*`). `?actor=agent` and `?actor=agent:{runId}` both work. The export guards formula cells; event text renders as plain text.

# F6 · Sent replies

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F6 · Sent replies [INV · F6] |
| Route | `/w/[workspaceId]/email-agent/replies`, route group `(app)`, inside the app frame (C1); rail area Email agent [06b · F6]. Query: `?release=`, `?kind=`, `?day=` (section 6) |
| Release | MVP (no flag). External replies, their filter chip and O6 belong to V1, flag `external_sends` [06b · F6; 02 · N2] |
| Label | confirmed [INV · F6]. The list and export endpoints and most fields are **inferred**: `delivery.outbound` has no endpoint [04 · 9.3] |
| Can see it | `replies.read`: Readers, that is workspace admin, manager, reviewer, engineer and viewer, and a care agent, who sees only the replies of their assigned complaints [07b · 4; ADR 0010; E7-Q4] (approved, P150). A field engineer gets A8 |
| Can act on it | Open a reply, open its email run, filter, export: `replies.read`; the email run also needs `agent_runs.read` [06b · F3]. Export has no capability of its own: `replies.read` covers it, and each export writes an audit entry (approved, P68). The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows E1's table form (frame, toolbar with SegmentedControl, chips and the Day control, compact 32-high rows, footer) which itself follows "List and queue · E7 Approvals" [patterns · E7], with E7's plain header. Boards: `reference/extracted/boards/e7-approvals--decided-today.html`, `e6-analysis-results.html`, `inputs.html` · Filters, `tables.html` · On a phone. Screenshots: `reference/screenshots/e7-approvals--midnight--decided-today.png`, `e6-analysis-results--midnight.png`, `inputs--midnight.png`, `tables--midnight.png`. The release words reuse E7's decided pills: "Approved and sent", "Edited and sent" [board e7-approvals--decided-today].

## 3. Purpose, entry points and exits

List the replies the email agent has sent, on its own or after approval, with their recipients, approver and thread, so a person can check what went out and export the list [INV · F6; S4].

- **Entry points.** F1 [06b · F6]; the rail's Email agent item for a person who may open only this page; F5's crumb after a send (inferred); the address typed.
- **Exits.** A reply's subject opens F5 for its review; "Email run" opens F3 for the run that wrote it [INV · F6; 06b · F3, F5].

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page header plain, as E7: title and Mist line at the start; at the end the secondary "Export the list" with a download icon; the row 50 high.

1. **Stale or error banner slot**, when needed.
2. **Replies frame** (`cs-tablewrap`) across the main width. Toolbar as E6's (padding 14 16 12 20, wraps, gap 12): at the start the card title "Replies" over a Mist 12/16 hint naming the zone; at the end a row that wraps, gap 12: the release SegmentedControl, the kind chips, the Day control [board inputs · Filters]. Table with the compact 32-high rows that the Tables board names for sent replies, and a sticky header, at E6's minimum width, scrolling sideways in its frame. Footer as E6's: the Mist count at the start, a small tertiary "Show more replies" at the end.

| Column | Content | Alignment |
| --- | --- | --- |
| Reply | The subject as a link to F5 (500, `primary-text`). Under it in Mist 12/16 the kind ("Routine internal reply", "Complaint reply", "External reply") and the thread, "In thread: {thread subject}" | start; padding 20 |
| To | The recipient list name or the person; under it in Mist "{count} people" for a list | start |
| Released | A pill: "Sent on its own", "Approved and sent", "Edited and sent" | start |
| Approved by | The approver's name, or "You" when it is the signed-in person (inferred); a dash with its reason when sent on its own | start |
| Sent | "08:12" today, else "17 Nov · 06:40" | end, tabular |
| (action) | Small tertiary "Email run" | end |

Newest first by `sent_at`. Rows are not click targets as a whole; the subject is the link (inferred, as E1).

## 5. Components

- Kit [components; 05 §10]: PageHeader (plain), Button (secondary; tertiary sm), SegmentedControl, Chip (filter, `aria-pressed`), the Day control built from IconButton and Button as the Inputs board draws it (the browser's own date input, as E1), Table (frame, sticky header, `num` cells), Pill (neutral, success, outline), Link, Tooltip, Toast, StaleBanner, Skeleton, LoadingState, EmptyState, ErrorState, Card (phone rows), VisuallyHidden, ResourceView, `ActionButton` and `Gate` [06 §6.4, §8]. No new component. If E1's Day control moves to `components/` it is reused here [MP 6.4].
- Code home, feature `email-agent` [06 §2.2]: `components/sent-replies-table.tsx`, `sent-reply-row.tsx`, `sent-reply-card.tsx` (phone), `sent-replies-filters.tsx`, `export-replies-button.tsx`; `services/sent-replies-service.ts` with `.mock.ts` and `.http.ts` (`list`, `exportCsv`); `store/sent-replies-store.ts`; `hooks/use-sent-replies.ts`; `lib/sent-replies-query.ts`. Copy in `email-agent`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Replies | page of replies | — | newest first, 50 a page | `GET /v1/workspaces/{ws}/replies?state=sent&release=&kind=&day=&limit=50&cursor=` (**inferred**: `delivery.outbound` has no endpoint [04 · 9.3]; F5 shares the collection `/replies/{replyId}` [06b · F5]); cursor paging [DID · Conventions] | `features/email-agent/mocks/sent-replies.fixtures.ts` · `sentRepliesFixtures.list` (60 on a fixed seed [06 §7]) |
| `id` | uuid | — | builds the F5 link | `data[].id` (**inferred**) | `sentRepliesFixtures.list` |
| `subject`, `thread_subject` | text | — | the Reply cell and its sub-line; long values truncate with a tooltip [MP 7] | `data[].subject`, `data[].thread_subject` (**inferred**; `intake.mail_thread`, `delivery.outbound`) | "Re: Daily KPI report, North region" in "Daily KPI report, North region" |
| `kind` | enum `routine_internal`, `complaint`, `external` (V1) | — | the kind word in the sub-line and the chip | `data[].kind` (**inferred**; the types follow E7's `reply`, `complaint_reply`, `external_reply`) | `sentRepliesFixtures.list` |
| `recipients` | `{ kind: list or person, label, count }[]` | people | "Optimisation team" and its count; several joined by commas, more than two as "+{n}" with a tooltip listing them | `data[].recipients` (**inferred**: the agent sends to recipient-list IDs [07 §10]; F6-Q1 for external addresses) | "Optimisation team"; "Care lead"; "Regulator desk" (V1) |
| `release` | enum `on_its_own`, `approved`, `edited_and_approved` | — | the Released pill | `data[].release` (**inferred**; from `workflow.approval.decision` `approved`, `edited` [04b]) | `sentRepliesFixtures.list` |
| `approver` | `{ id, name }` or null | — | "Approved by"; "You" when `id` is the signed-in user's | `data[].approver` (**inferred**; `decided_by` [07b · workflow.approval]) | "RAN optimisation", "You", null on routine replies |
| `sent_at` | RFC 3339, UTC | — | "08:12" today, else "17 Nov · 06:40", 24-hour, in the workspace zone [05 §4.3] | `data[].sent_at` (**inferred**; `delivery.outbound`) | against `clockFixtures.referenceMorning` (18 Nov 2026 08:40 Asia/Riyadh) |
| `email_id` | uuid | — | the address of the F3 link | `data[].email_id` (**inferred**; F3's `[emailId]`) | `sentRepliesFixtures.list` |
| `next_cursor` | string or null | — | shows "Show more replies" | `next_cursor` [DID · Conventions] | `sentRepliesFixtures.list` |
| Stale mark | `{ last_arrival_at, usual_at }` or null | — | the stale banner | the response's `stale` [06 §6.4; 02 · N17] | `sentRepliesFixtures.listStale` |
| Time zone | IANA zone | — | the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` |
| Session | capabilities, flags | — | disabled actions; the External chip hidden at MVP | `GET /v1/me` | `meFixtures.twoWorkspaces`, `.mvpRelease`, `.engineerNoApprovals` |
| Export | a CSV file | rows | section 7 | `GET /v1/workspaces/{ws}/replies/export?release=&kind=&day=` answering `text/csv`, under `replies.read`, recipients masked as on screen, one audit entry per export (approved, P68; the route is **inferred**) | `sentRepliesFixtures.exportCsv` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden` |

`sentRepliesFixtures.list` holds 60 replies from 18 Oct to 18 Nov 2026 for North region, with these fixed rows: a routine internal reply "Re: Daily KPI report, North region", sent 06:41 on 18 Nov to the "Optimisation team", on its own; "Re: South region analysis request", sent 07:41 on 18 Nov, "You" as approver, approved and sent [board e7-approvals--decided-today]; a complaint reply approved by "Care lead"; one edited and sent. `.listEmpty` holds none; `.listStale` carries the stale mark (last file 17 Nov 06:12, usual time 06:00).

**Filters** (URL, nuqs, defaults left out; the navigation entry's `query` lists them) [06 §3.2, §10]:

| Parameter | Values | Default | Control |
| --- | --- | --- | --- |
| `release` | `on_its_own`, `after_approval` | none: all | SegmentedControl "All" · "On their own" · "After approval" |
| `kind` | `routine_internal`, `complaint`, `external` (V1); several, comma-separated | none | Chips |
| `day` | `YYYY-MM-DD`, in the workspace zone | none: "Any day" | The Day control, "Sent on" |

- Paging: 50 a page; "Show more replies" appends through `loadMore` [06 §6.4].
- **Live updates.** No source names an event for a sent reply (F6-Q3). Until one exists the store refetches the pages loaded when the page regains focus and on `reset`, keeping rows on screen.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a reply | The subject; on phones the card's title | Opens F5 for the reply, with `?from=sent` (inferred) | `replies.read` | none | F5 opens | A9 when it no longer exists |
| Open the email run | Small tertiary "Email run" | Opens F3 for the email | `agent_runs.read` | none | F3 opens | Disabled with its reason |
| Filter | The SegmentedControl, a chip or the Day control | Sets `?release=`, `?kind=` or `?day=` and loads the first page | `replies.read` | none | The table narrows; the count follows | The frame shows the error state |
| Clear the filters | Tertiary "Clear the filters" at the toolbar's end while a filter is set; the filtered empty state | Removes the three parameters | `replies.read` | none | All replies show | — |
| Export the list | Secondary "Export the list" in the header | Downloads a CSV of every reply the filters match, not only the pages loaded (approved, P68). Recipients are masked as on screen (approved, P68). Columns: Subject, Kind, To, Released, Approved by, Sent (ISO 8601 with the zone's offset), Thread. File name `sent-replies-2026-11-18.csv`, the day in the workspace zone. A cell starting with `=`, `+`, `-` or `@` is prefixed with an apostrophe (proposed). Each export writes an audit entry (approved, P68) | `replies.read` only, with no capability of its own (approved, P68) | none | Toast "Export ready · {count} replies"; the browser saves the file | Alert toast "Couldn't export the replies. The request timed out." with "Retry". 429: "Too many requests. Try again in {seconds} seconds." |
| Show more replies | Small tertiary in the footer | Loads the next page | `replies.read` | none | Rows join the end; focus stays | Alert toast "Couldn't load more replies" with "Retry" |
| Refresh | Small secondary "Refresh" in the stale banner | Reads the first page again | `replies.read` | none | The rows update | The error state |
| Retry | "Retry" in the error state | Loads the first page again | `replies.read` | none | The table shows | The error stays, with its reference |

- The button shows its loading form while the export runs; the list stays usable. Export with no match is disabled with the reason "No replies match these filters."
- A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | replies loaded | Title "Sent replies". Line "Replies the email agent sent, on its own or after approval". Button "Export the list". Toolbar "Replies", hint "Times in Asia/Riyadh · UTC+03:00". SegmentedControl "All" · "On their own" · "After approval". Chips "Routine" · "Complaint" · "External" (V1). Day "Any day", or "17 Nov 2026". Headers "Reply" · "To" · "Released" · "Approved by" · "Sent". Footer "{count, plural, one {Showing # reply} other {Showing # replies}}" · "Show more replies" | default |
| Released pills | per row | "Sent on its own": neutral pill, send icon. "Approved and sent": success pill, circle with a check. "Edited and sent": success pill, pencil icon [board e7-approvals--decided-today]; icons mapped at step 2.2 | default |
| Dashes | a value is missing | Approved by on a reply sent on its own: "—" with the tooltip and accessible name "Sent on its own: no approval needed" [S4] | default |
| Loading | first load | The toolbar's controls render; eight skeleton rows in the columns' shape; `aria-busy="true"` on the frame | slow |
| Empty | no reply was sent | "No replies sent yet" · "Replies appear here once the email agent sends them, on its own or after approval." · small secondary "Open the emails" (F2, disabled with its reason without `threads.read`) | empty |
| Empty, filtered | the filters match nothing | "No replies match these filters" · "Try another type, release or day." · small secondary "Clear the filters" | empty, with a filter set |
| Error | the list fails | In the frame: critical icon, "Couldn't load the sent replies" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The header keeps working | error |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Stale | the API marks the list stale | StaleBanner above the table: "**Stale data.** Last file {date} · {time}, usual time {time}; the report will be late." [board dialogs-and-feedback; 02 · N17] | `sentRepliesFixtures.listStale`; the `stale` scenario |
| Export | the export runs or fails | Button label "Exporting…" while busy; the toasts of section 7 | slow; error |
| No permission | no `replies.read`, or 403 | A8 in place [06 §3.3] | no permission |
| Care agent | `meFixtures.careAgent` | The replies of their assigned complaints only, filtered by the API (ADR 0010). Every row is a complaint reply, so the kind chips are left out. "Email run" is disabled with its reason, since a care agent has no `agent_runs.read` (approved, P150) | the care agent scenario |
| Not applicable | Partial data, Not enough data, Waiting for approval, Validation, Offline, Success | The page lists what was sent: an item that waits shows in E7 and F2; no form; offline is the field app's [06 §9] | partial behaves as default |

## 9. Overlays and emails

- No overlay of its own. The frame's O1 to O4 and O14 [C1]; O11 stays open over F6 while an upload runs. The reply's own review, with O6 and O7, is on F5.
- O4's help for this page (proposed): "Each row is a reply the email agent sent. Routine internal replies go out on their own; the others go out after approval. Export the list for your records."
- No email from F6. Rows are the record of what M6 sent [INV · M6].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4; the table fits the 1124 inner width |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. The filters wrap under the toolbar's title; the table keeps its minimum width and scrolls sideways in its frame, header sticky |
| Tablet, 768 to 1023 | Menu sheet; filters on two lines; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. "Export the list" sits under the line at full width. The toolbar stacks: title and hint, the SegmentedControl (scrolls sideways in its track), the chips (wrap), the Day control. Rows become cards as the Tables board draws them (padding 12 × 14, gap 6): the subject (600) with the time at the end; the Released pill; "To Optimisation team"; "Approved by RAN optimisation"; "In thread: …"; a full-width "Email run". "Show more replies" at full width |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The frame's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Segments, chips, buttons | Colour at `--dur-fast` | The same |
| Rows | Appear and swap without motion | The same |
| Export button | The icon spins (`animate-spinner`) while busy | Still icon |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Tooltips | Fade at `--dur-menu` | Instant |
| Skeleton | The export's pulse | Still |

## 12. Accessibility

- `h1` "Sent replies"; document title "Sent replies · CellScribe". The table has a visually hidden caption "Sent replies, newest first"; headers are `th scope="col"`; each pill's word carries its meaning without colour [MP 6.11].
- The SegmentedControl is `role="group"` named "Release", each button `aria-pressed`. The chips are a group named "Kind of reply", each `aria-pressed`. The Day control is `role="group"` named "Day": "Previous day", "Choose a day, now {day or Any day}", "Next day".
- Link names keep the visible label first: "Email run for {subject}". A dash's reason is in its cell's accessible name. The Sent header's Tooltip and accessible name give the zone (P59).
- Live region: one polite `role="status"`. After a filter change: "{count, plural, one {Showing # reply} other {Showing # replies}}". After an export: "Export ready, {count} replies." Nothing on the first load.
- Keyboard order: "Export the list", the filters, "Clear the filters", each row's subject then "Email run", "Show more replies". `--focus-ring` on each.
- AA in Midnight and Daylight; the frame and cards turn solid under reduced transparency or solid surfaces (P43). At 320 wide the cards reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each row shows subject, kind, thread, recipients, release, approver and sent time in the workspace zone, figures right-aligned in tabular numerals | "F6 lists sent replies with recipients, approver and thread" |
| 2 | Replies come newest first, 50 a page; "Show more replies" sends the cursor and appends | "F6 pages through replies with the cursor" |
| 3 | The filters write `release`, `kind` and `day` to the URL, defaults left out; opening that address shows the same view | Playwright: "F6 keeps its filters in the URL" |
| 4 | A reply sent on its own shows "Sent on its own" and a dash with its reason; an approved one names its approver, "You" for the signed-in person | "F6 shows who released each reply" |
| 5 | The subject opens F5 and "Email run" opens F3 | Playwright: "F6 opens a reply and its email run" |
| 6 | "Export the list" downloads a CSV of everything the filters match, with the columns of section 7, and is disabled when nothing matches | "F6 exports the filtered list as CSV" |
| 7 | A cell starting with `=`, `+`, `-` or `@` is neutralised in the CSV | "F6 neutralises formulas in the export" |
| 8 | At release MVP the External chip and external replies are absent | "F6 hides external replies at release MVP" |
| 9 | Empty, filtered empty, error, rate limited and stale show their copy | "F6 shows its empty and error states" |
| 10 | A failed export shows its toast with "Retry" and keeps the list | "F6 handles a failed export" |
| 11 | Without `replies.read` (a field engineer), A8 renders in place; a care agent sees only the replies of their assigned complaints, without the kind chips; without `agent_runs.read`, "Email run" is disabled with its reason (approved, P150) | Playwright: "F6 shows Access denied without replies.read", "F6 shows a care agent only their complaints' replies" and "F6 explains Email run for a role that cannot open runs" |
| 12 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the rows are cards | Playwright: "F6 at the test widths" |
| 13 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "F6 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §2):**

- **F6-Q2 · P68:** a CSV of the matching replies, recipients masked as on screen, under `replies.read`, with an audit entry for each export.

**Settled by ADR 0010 (20 Nov 2026):**

- **F6-Q3 · ADR 0010:** (a); `GET /replies` with the filters of section 6, `GET /replies/export`, and a `reply.sent` event. The export streams up to 10,000 rows and answers 422 past it, with the same copy as J14 ("Too many replies to export at once. Choose a shorter period." **proposed**); formula cells are guarded as P68 sets.

**For a later step:**

- **F6-Q4 · Contract, step 2.5:** `release`, `kind` and `email_id` on a reply; `?from=sent` on F5.
- **F6-Q5 · Step 2.2:** the icons for "Sent on its own" and "Edited and sent".

**Settled in the group review (main thread, 20 Nov 2026):**

- **F6-Q1 · Who sees recipient addresses:** recipients of complaint replies are masked, as F8 masks complaints.

**Built in batch 3.4** (26 Nov 2026):

- The list and the CSV export are new methods of F5's `replies-service`; kinds keep F5's values (P209).
- The export guards formulas, quotes line breaks and accepts only `text/csv`; who counts as the care agent is P218: from batch 5.7 the API marks `assigned_only` on the member's `/v1/me` workspace entry, and the page keeps its capability test until batch 6.1 moves it to the marker; the sent replies page carries no `scope`; its audit event is P219. `reply.sent` tells the page a reply went out (batch 5.7; F6-Q3 (a)).

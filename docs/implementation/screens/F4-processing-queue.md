# F4 · Processing queue

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | F4 · Processing queue [INV · F4] |
| Route | `/w/[workspaceId]/email-agent/jobs`, route group `(app)`, inside the app frame (C1); rail area Email agent [06b · F4, Rail areas]. Query: `?state=running`, `waiting` or `failed` (absent: all) (proposed) |
| Release | MVP (no flag) [06b · F4] |
| Label | confirmed [INV · F4]. The list and summary endpoints, the job's label, target and file, and the state names are **inferred** (section 6) |
| Can see it | `jobs.read`: Readers, that is workspace admin, manager, reviewer, engineer and viewer [07b · 4]. A field engineer or a care agent gets A8 |
| Can act on it | Retry a failed job: `jobs.retry` (workspace admin, engineer) [07b · 4], when the job's `allowed_actions` hold `retry` [F3]. Open a job: the view capability of the page it opens (section 7). The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" [patterns · E7] for the plain header, the side card and the banner, and E1's table form for the jobs: a frame with a toolbar, a SegmentedControl, 48-high rows and a footer [E1 · 2; patterns · E6]. Boards: `reference/extracted/boards/e7-approvals--decided-today.html`, `e6-analysis-results.html`, `tables.html` (On a phone; Cell rules). Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `e6-analysis-results--midnight.png`, `tables--midnight.png`.

## 3. Purpose, entry points and exits

Show the jobs that are running, waiting or failed in this workspace, the step each is on and the files in progress, so a person can see what CellScribe is doing and put a failed job back in the queue [INV · F4].

- **Entry points.** F1 [06b · F4]; the rail's Email agent item for a person who may open only this page [06b · Rail areas]; the address typed.
- **Exits.** A job's label opens the page of the thing it works on: E4 for a file, E5 for an analysis, F3 for an email run, G2 for a report (section 7). A file in the side card opens E4.

## 4. Layout

Inside C1. Main as the shell gives it: at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell].

1. **Page header**, plain, as E7: title and Mist line at the start; the row 50 high; no action.
2. **Banner slot**: failed jobs (critical), paused live updates (warning).
3. **Body**, a row that wraps, gap 16, aligned to the top [patterns · E7]:
   - **Jobs frame** (`cs-tablewrap`), `flex: 2 1 600px`: toolbar as E6's (padding 14 16 12 20, wraps, gap 12): at the start the card title "Jobs" over a Mist 12/16 hint naming the zone; at the end the state SegmentedControl. Table with 48 rows and a sticky header, at E6's minimum width, scrolling sideways in its frame. Footer as E6's: the Mist count at the start, a small tertiary "Show more jobs" at the end.
   - **Side card** `aside`, `flex: 1 1 300px`, padding 18 × 20, gap 10: the title "Files in progress", a Mist 12/16 line, then one row per file.

| Column | Content | Alignment |
| --- | --- | --- |
| Job | The job's label as a link (500, `primary-text`) when it has a page; plain text when not. Under it in Mist 12/16 the file name, when the job works on a file | start; padding 20 at the start |
| Step | The step the job is on, such as "Rank by impact"; "—" with its reason when it has not started | start |
| State | The state pill | start |
| Attempt | "1 of 3" | end, tabular |
| When | Running: "since 08:36". Waiting: "waiting 4 min", or "retry at 08:44" after a failed attempt. Failed: "failed 08:12". A wait over 10 minutes shows a warning icon before the words | end, tabular |
| (actions) | Small secondary "Retry" on a failed job, when allowed | end |

Order (proposed): failed first, then running, then waiting, each oldest first.

## 5. Components

- Kit [components; 05 §10]: PageHeader (plain), Card, Table (frame, sticky header, `num` cells), SegmentedControl, Pill (neutral, outline, critical), Button (secondary sm; tertiary sm), Link, Banner (critical, warning), Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, ResourceView, `ActionButton` and `Gate` [06 §6.4, §8]. No new component.
- Code home, feature `email-agent` [06 §2.2]: `components/jobs-table.tsx`, `job-row.tsx`, `job-card.tsx` (phone), `jobs-filters.tsx`, `files-in-progress-card.tsx`, `jobs-banners.tsx`; `services/jobs-service.ts` with `.mock.ts` and `.http.ts` (`list`, `summary`, `retry`); `store/jobs-store.ts`; `hooks/use-jobs.ts`; `lib/jobs-query.ts` (nuqs). Copy in `email-agent`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Jobs | page of jobs | — | rows in the order of section 4; 50 a page | `GET /v1/workspaces/{ws}/jobs?state=&limit=50&cursor=` (**inferred**: no source lists jobs [04 · 9.3]); served by `core/` through `core.job_status` [07 §7; 07b · 3]; cursor paging [DID · Conventions] | `features/email-agent/mocks/jobs.fixtures.ts` · `jobsFixtures.list` (8 jobs: 3 running, 4 waiting, 1 failed) |
| `id` | integer (bigint) | — | the retry's address | `data[].id` [07b · `core.job_status`] | `jobsFixtures.list` |
| `label` | display text | — | the Job column. The raw `kind` is never shown | `data[].label` (**inferred**: display text from the owning module in the request's locale, as E7's titles are [E7-Q2]; F4-Q2) | "Analyse a day", "Load a file", "Receive a file", "Write notes", "Process an email" (proposed) |
| `step` | display text or null | — | the Step column | `data[].step` [07b · `core.job` step; `core.job_status`]; the words are **inferred** (F4-Q2) | the eight step names of E5 where they apply: "Rank by impact", "Check data health", "Read the files", "Write notes" |
| `state` | enum `waiting`, `running`, `failed` | — | the pill (section 8). `done` jobs are not listed | `data[].state` [07b · `core.job_status`]; the values are **inferred**: the source has `done_at`, `failed_at` and a lock (F4-Q1) | `jobsFixtures.list` |
| `attempts`, `max_attempts` | integers | attempts | "1 of 3" [DID · Job queue] | `data[].attempts`, `data[].max_attempts` (the status function returns `attempts`; the maximum is **inferred**) | 1 of 3; 3 of 3 on the failed job |
| `run_after` | RFC 3339, UTC | — | "retry at 08:44" for a waiting job with `attempts` above 0; else "waiting 4 min" from `queued_at` | `data[].run_after` [07b · `core.job_status`] | 08:44 local |
| `queued_at`, `started_at`, `failed_at` | RFC 3339, UTC | — | "waiting 4 min"; "since 08:36"; "failed 08:12". Under 60 minutes "{m} min" (at least 1), under 24 hours "{h} h", else "{d} d" (proposed, as E7); times 24-hour in the workspace zone, which is named in the hint | `data[].queued_at`, `.started_at`, `.failed_at` (**inferred**; `core.job` holds `run_after`, `locked_at`, `failed_at`; F4-Q1) | against `clockFixtures.referenceMorning` (18 Nov 2026 08:40 Asia/Riyadh) |
| `file` | `{ name, load_id }` or null | — | the sub-line; the side card's row | `data[].file` (**inferred**: payloads hold IDs only [07 §7], so the API joins the file; F4-Q3) | "KPI_NR_18Nov.xlsx", "KPI_LTE_18Nov.xlsx" |
| `target` | a navigation ID and its params, or null | — | the label's link (section 7) | `data[].target` (**inferred**, as E7's) | analysis → E5; load → E4; email run → F3 |
| `failure` | `{ code, trace_id }` or null | — | the failed row's second line. `last_error` is never shown | `data[].failure` (**inferred**; E5 shows the same codes) | `attempts_exhausted`, trace `7f3a91c2` |
| `allowed_actions` | string[]: `retry` | — | shows "Retry" or its disabled form | `data[].allowed_actions` [F3] | every failed fixture; `jobsFixtures.retryNotAllowed` |
| Summary | `running`, `waiting`, `failed`: integers; `oldest_waiting_at`; `files_in_progress[]` of `{ name, load_id, step, since }` | jobs, files | the SegmentedControl counts, the banner, the side card | `GET /v1/workspaces/{ws}/jobs/summary` (**inferred**) | `jobsFixtures.summary` (3, 4, 1; 2 files) |
| Time zone | IANA zone | — | the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` |
| Session | capabilities, flags | — | disabled or hidden actions | `GET /v1/me` | `meFixtures.twoWorkspaces`, `.engineerNoApprovals`, `.viewer` (proposed) |
| Live events | `job.progress` (resource not named in 07 §8, inferred), `reset` | — | not shown; a burst folds into one refetch of the list and the summary | `GET /v1/workspaces/{ws}/events` [07 §8; 06 §6.5] | `features/email-agent/mocks/job-events.fixtures.ts` · `jobEventsFixtures.morningQueue` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.notFound`, `.conflict` |

- **Job rules** [07 §7]: a job fails or times out up to three times with backoff, then is dead-lettered with `failed_at` set; an alert goes out when jobs wait over 10 minutes or over 2 % fail in an hour [DID · Job queue; ARCH · Operations]. Jobs older than 30 days are pruned [04 · 8].
- **Filter.** `state` is the only parameter: `running`, `waiting`, `failed`; defaults left out of the address [06 §10].
- **Live updates.** The store follows `job.progress` and `reset`; no timer moves a row [06 §6.5].
- **Retry.** `POST /v1/workspaces/{ws}/jobs/{id}/retry` with an `Idempotency-Key` made once per click, answering 202; it calls `core.retry_job` [07b · 3] (**inferred** endpoint).
- **Mocks.** A mock retry moves the job to waiting with attempts reset (F4-Q4) and raises `job.progress`, so the row and the counts agree [06 §7].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a job | The label; on phones the card's title | Opens the job's page: E4 for a `load` or `ingest` job, E5 for an analysis, F3 for an email run, G2 for a report (inferred); a job with no page has plain text | that page's view capability | none | The page opens | Disabled with its reason; A9 when it no longer exists |
| Retry a failed job | Small secondary "Retry" on the row | `POST …/jobs/{id}/retry`; the row becomes Waiting | `jobs.retry`, and `retry` in `allowed_actions` | none: a retry only repeats work | Toast "Retry queued · {label}" | Alert toast "Couldn't retry {label}. The request timed out." with "Try again", the same `Idempotency-Key`. 409: status toast "{label} is no longer failed. The list is up to date." 404: "{label} no longer exists. The list is up to date." 403: "You don't have access to retry jobs." and `/v1/me` refreshes |
| Filter by state | The SegmentedControl | Sets `?state=` and loads the first page | `jobs.read` | none | The table narrows; the count follows | The frame shows the error state |
| Show more jobs | Small tertiary in the footer, while `next_cursor` holds | Loads the next 50 | `jobs.read` | none | Rows join the end; focus stays | Alert toast "Couldn't load more jobs" with "Retry" |
| Open a file | A row in the side card | Opens E4 for the load | `loads.read` | none | E4 opens | Disabled with its reason |
| Refresh | Small secondary "Refresh" while live updates are paused | Reads the list and the summary once | `jobs.read` | none | The rows update | The error state |
| Retry the read | "Retry" in the error state | Reloads the part | `jobs.read` | none | The part fills | The error stays, with its reference |

- Without `jobs.retry`, "Retry" shows disabled, focusable, with its reason from `required_roles`, such as "Engineers and workspace admins can retry a job"; when `allowed_actions` lacks it, it is hidden [06 §8; F3].
- While a retry is pending its button shows its loading form, so one click sends one request.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the reads answer | Title "Processing queue". Line "Jobs running and waiting, the step each one is on, and the files in progress". Toolbar "Jobs", hint "Times in Asia/Riyadh · UTC+03:00". SegmentedControl "All · 8", "Running · 3", "Waiting · 4", "Failed · 1". Headers "Job" · "Step" · "State" · "Attempt" · "When". Footer "{count, plural, one {Showing # job} other {Showing # jobs}}" · "Show more jobs". Side card "Files in progress", line "Files being read, loaded or scored" | default |
| State pills | per row | Running: neutral pill, clock icon, "Running". Waiting: outline pill, clock icon, "Waiting". Failed: critical pill, circle with a cross, "Failed" [05 §3.3]. Waiting over 10 minutes: the When cell reads "waiting 14 min" with a warning icon and the tooltip "Waiting over 10 minutes raises an alert." | default |
| Failed row | `state` is `failed` | Second line under the label: "Stopped after 3 attempts. Reference 7f3a91c2." with "Retry". Step keeps the step it stopped on | default |
| Dashes | a value is missing | Step: "—" with the tooltip and accessible name "Not started". Attempt: "0 of 3" is a count, not a missing value. When: never empty | default |
| Failed jobs | `summary.failed` above 0 | Critical banner (`role="alert"` only when the count rises after load): "**{count, plural, one {# job has} other {# jobs have}} stopped after 3 attempts.** Retry a job to put it back in the queue." | default |
| Loading | first load | The toolbar renders; eight skeleton rows in the columns' shape; the side card's title and three 38-high rows; `aria-busy="true"` | slow |
| Empty | no job is running, waiting or failed | In the frame: "Nothing in the queue" · "Jobs appear here while files are read, analysed and sent." Side card: "No files in progress" · "Files being read, loaded or scored appear here." | empty |
| Empty, filtered | the state matches nothing | "No {running, waiting, failed} jobs" · "Choose All to see every job." · small secondary "Show all jobs" | empty, with a filter set |
| Error | the list fails | In the frame: critical icon, "Couldn't load the queue" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The side card alone: "Couldn't load files in progress", the same lines and "Retry" | error; the side card alone through a test fixture |
| Rate limited | 429 on a read | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Stale | the stream has been down 30 s (C1's pill shows) | Warning banner: "Live updates paused at {time}. The queue may be behind." with a small secondary "Refresh" | `eventsFixtures.streamDropped`; no toolbar control |
| View only | no `jobs.retry` | ViewOnlyBanner above the table: "**View only.** Ask your admin for a role that can retry jobs." [05 §11] | the Viewer preset |
| No permission | no `jobs.read`, or 403 | A8 in place [06 §3.3] | no permission |
| Not found | 404 on a retry | The toast of section 7 | `problemFixtures.notFound` |
| Success | a retry accepted | The toast of section 7; the row shows Waiting; the counts change | default, then Retry |
| Not applicable | Partial data, Not enough data, Waiting for approval, Offline, Validation | The queue holds no KPI period, note, approval or form; offline is the field app's [06 §9] | partial behaves as default |

## 9. Overlays and emails

- No overlay of its own: a retry needs no confirmation. The frame's O1 to O4 and O14 [C1]; O11 stays open over F4 while an upload runs [INV · O11].
- O4's help for this page (proposed): "Each row is a job CellScribe is running or has queued. A job that fails three times stops here. Retry it once the cause is fixed."
- No email from F4. The dead-letter alert goes to operations, not to this page [07 §7]; M10 covers a late daily report, data health, and AI spend [INV · M10].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the jobs frame and the side card side by side (they need 956 inside) |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. At 1024 (912 inside) the side card wraps under the table at full width; the table scrolls sideways in its frame, header sticky |
| Tablet, 768 to 1023 | Menu sheet; one column; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. The toolbar stacks: title and hint, then the SegmentedControl (scrolls sideways in its track). Rows become cards as the Tables board draws them (padding 12 × 14, gap 6): the label (600) with the state pill at the end; "Step · since 08:36"; "Attempt 1 of 3"; a failed card adds its reason and a full-width "Retry". "Show more jobs" at full width. The side card follows the list |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The frame's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Segments, buttons | Colour at `--dur-fast` | The same |
| A row changes state | The pill and cells swap without motion; a row that leaves closes up without motion | The same |
| Busy button | The icon spins (`animate-spinner`) | Still icon |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Tooltips | Fade at `--dur-menu` | Instant |
| Skeleton | The export's pulse | Still |

## 12. Accessibility

- `h1` "Processing queue"; document title "Processing queue · CellScribe". The table has a visually hidden caption "Jobs: failed first, then running, then waiting"; headers are `th scope="col"`. Each pill's word carries its meaning without colour [MP 6.11].
- The SegmentedControl is `role="group"` named "State", each button `aria-pressed`, reading "Failed, 1".
- Retry's name keeps the visible label first: "Retry Analyse a day". A dash carries its reason in the cell's accessible name.
- Live region: one polite `role="status"`. After a filter change: "{count, plural, one {Showing # job} other {Showing # jobs}}". When a job in view changes state: "{label} {state word}". Nothing on the first load, and no elapsed time is read out as it passes. A rising failed count is announced once through the banner's `role="alert"`.
- After a retry, focus moves to the row's label, since the button goes. Keyboard order: the SegmentedControl, each row's label then "Retry", "Show more jobs", the side card's files. `--focus-ring` on each.
- Waiting times are `time` elements with an ISO duration, named in words ("waiting 14 minutes"). The zone is named in the hint and in the table's accessible name (P59).
- AA in Midnight and Daylight; surfaces solid under reduced transparency or solid surfaces (P43). At 320 wide the cards reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each row shows label, file, step, state, attempt and time; figures are right-aligned in tabular numerals | "F4 lists jobs with their step, state and attempts" |
| 2 | Failed jobs come first, then running, then waiting; 50 a page; "Show more jobs" sends the cursor and appends | "F4 orders and pages jobs" |
| 3 | `?state=` restores the view on reload; an unknown value falls back to All | Playwright: "F4 keeps its state filter in the URL" |
| 4 | A failed job shows "Stopped after 3 attempts" and Retry; Retry sends one `POST` with an `Idempotency-Key` and the row becomes Waiting | "F4 retries a failed job" |
| 5 | 409, 404, 403 and 429 on a retry give the copy of section 7 and 8; the list reloads after 409 and 404 | "F4 handles a failed retry" |
| 6 | Without `jobs.retry`, Retry is disabled, focusable, with its reason; with no `retry` in `allowed_actions`, it is hidden; without `jobs.read`, A8 | "F4 explains Retry for a role that cannot retry" and Playwright: "F4 shows Access denied without jobs.read" |
| 7 | A label opens E4, E5, F3 or G2 by the job's target; a job with no target is plain text | "F4 opens the page of a job" |
| 8 | The side card lists the files in progress and opens E4 | "F4 lists files in progress" |
| 9 | A `job.progress` event moves a row, the counts and the side card without a reload and announces the change once | "F4 follows live job events" |
| 10 | A wait over 10 minutes shows the warning icon and tooltip, never colour alone | "F4 marks a long wait" |
| 11 | With the stream down 30 s, the paused banner and "Refresh" show | "F4 says when live updates pause" |
| 12 | Empty, filtered empty, error, rate limited and view only show their copy; the side card fails alone | "F4 shows its empty and error states" |
| 13 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 the rows are cards | Playwright: "F4 at the test widths" |
| 14 | No serious or critical axe violation in both themes at 1440 and 390, default, failed and empty | Playwright: "F4 passes accessibility checks in both themes" |

**Settled by ADR 0010 (20 Nov 2026):**

- **F4-Q1 · ADR 0010:** (a), plus `run_at`.
- **F4-Q2 · ADR 0010:** (a); display text from the owning module in the request's locale, beside a code. F4 lists every workspace job; platform jobs go to support only.
- **F4-Q3 · ADR 0010:** (a); a resolver per job type; a job's target is a kind and an ID, and the web maps it to a route.
- **F4-Q4 · ADR 0010:** (a); a retry only from `failed`, counted and audited. Attempts and timing follow the job values: 3 attempts for sends, 5 for internal jobs, backoff 1, 5 and 30 minutes with jitter, heartbeat 30 s, dead at 90 s.

**For a later step:**

- **F4-Q6 · Contract, step 2.5:** `GET …/jobs`, `…/jobs/summary`, `POST …/jobs/{id}/retry`, `data[].target`, and `job.progress` naming the job.
- **F4-Q7 · Copy:** the plain-language labels for every job kind, with the step names, join the copy files.

**Settled in the group review (main thread, 20 Nov 2026):**

- **F4-Q5 · Finished jobs:** the queue lists running and waiting jobs only, as the inventory says.

**Built in batch 3.4** (26 Nov 2026):

- `jobs-service` lists, sums and retries jobs, with one key per press; a job's target is a kind and an ID (P208).
- The summary counts the whole queue (P214); the default switcher role cannot retry, so Retry shows withheld (P215).

# E5 · Analysis progress

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | E5 · Analysis progress |
| Route | `/w/[workspaceId]/analyses/[runId]/progress`, route group `(app)`, inside the app frame (C1); rail area Analyses [06b · E5] |
| Release | MVP (no flag) |
| Label | inferred [INV · E5]. The steps on the run, the cancel and retry endpoints and the cancelled state are **inferred** (Q1) |
| Can see it | `analyses.read`: Readers, that is workspace admin, manager, reviewer, engineer and viewer [07b · 4] |
| Can act on it | Cancel and Retry: `analyses.run` (engineer, workspace admin) [06b · E5; 07b · 4], when the run's `allowed_actions` hold them [F3]. Open data health: `loads.read`. Open the results: `analyses.read`. Start a new analysis: `analyses.run` |

## 2. Reference

Not designed. The steps are the **Timeline** (approved, P14) [05 §10.1]: a 20 dot and its text, 10 apart; done in `success-soft` with a check, current in `primary-soft` with a clock, to do as a ring [board f5-reply-review · Release]. The Glass board draws this page's own steps and words: "Read the files · Done", "Check data health · Done", "Compare with baselines · Done", "Write notes · Running", "Check every number · Waiting" [board glass]. The page follows the Detail pattern of D4, a main column beside a side column [patterns · D4], under E6's header with breadcrumbs [patterns · E6].

- Screenshots: `reference/screenshots/f5-reply-review--midnight.png` and `--daylight.png` (the Release timeline); `glass--midnight.png` and `glass--daylight.png` (the steps); `d4-issue-analysis--midnight.png` (the body).

## 3. Purpose, entry points and exits

Show a run's real steps as they happen, each with its state and a reason when one fails, so a person can cancel the run or retry a failed step [INV · E5].

- **Entry points.** E2 after a start [06b · E5]; a running row in E1 [06b · E5], and failed or cancelled rows (inferred); E4's "Continue to analysis" and "Open analysis progress"; the address typed.
- **Exits.** "Open the results" opens E6 once the run is done [06b · E6]; "Open data health" opens E4 for a file; "Open file formats and mapping" opens J8 when a file could not be read [06b · J8]; "Start a new analysis" opens E2 with `?run={runId}`; "Open the later run" opens a replacing run; the breadcrumb opens E1.

## 4. Layout

Inside C1. Page header with breadcrumbs, as E6: "Analyses" › "{run label}" (current), the label as E1 builds it, such as "Daily load · 17 Nov". Title "Analysis progress · {day}", with the state pill beside it; the Mist meta line "{trigger} · started {time} · {files} files · {cells} cells". At the end: the danger-quiet "Cancel analysis" while it can be cancelled, and the primary "Open the results" once done [patterns · Page header].

Body, regions 20 apart:

1. **Banner slot**, full width: finished, failed, stopping, cancelled, replaced, partial (section 8).
2. A row that wraps, gap 16, aligned to the top [patterns · D4]:
   - **Steps card**, `flex: 2 1 600px`, the content card's padding 18 × 20, gap 12: the title "Steps"; then the Timeline of the eight steps, 10 apart. Each step: the dot; a text block with the step's name (500), on the same line its state word and times in Mist with tabular numerals; a second Mist line when the step has one (a figure, a warning or the reason); for a failed step, its actions under the reason, gap 8.
   - **Side card** `aside`, `flex: 1 1 340px` (D4's side column), the side card's padding 16 × 20: the title "This run"; RuleRows "Kind" · "Daily load" or "Ad hoc analysis"; "Started" · "Scheduled · 17 Nov 2026 · 06:12"; "Day" · "17 Nov 2026"; "Cells" · "All cells, 3 left out"; "KPIs" · "All KPIs" or "3 KPIs"; "Finished" · "06:38" once done; then "Files", a list of links "KPI_NR_17Nov.xlsx", each with "data health 94 of 100" in Mist, to E4; last a Mist 12/16 line "Times in {zone} · UTC{offset}".

The eight steps, in order [INV · E5; board glass]: "Read the files", "Check data health", "Compare with baselines", "Match fault signatures", "Rank by impact", "Find likely causes", "Write notes", "Check every number".

## 5. Components

- Kit [components; 05 §10]: PageHeader (crumbs, a pill beside the title), Breadcrumbs, Card, Timeline, Pill (neutral, success, critical, outline, and the outline "Not enough data" form), Button (primary; secondary sm; tertiary sm; danger-quiet), RuleRow, Banner (success, critical, warning, info), Link, Tooltip, Toast, Skeleton, LoadingState, ErrorState, ActionButton [06 §8], VisuallyHidden.
- **Approved (P64)**: a Timeline **failed** step. Purpose: a step that stopped. Form: the dot in `critical-soft` with the Failed icon (a circle with a cross) in `critical` at `size-icon-sm`, from the Colour board's status colours [05 §3.3]; the step's text as the other states. A step that did not run keeps the to-do ring, with the word "Not run". Extends the Cards board with the Colour board's status colours, as the approved Timeline does [05 §10.1].
- Code home: feature `analyses` [06 §2.2]: `components/analysis-progress-page.tsx`, `components/run-steps.tsx`, `components/run-step.tsx`, `components/run-summary-card.tsx`, `components/run-state-pill.tsx` (shared with E1); `services/runs-service.ts` with `.mock.ts` and `.http.ts` (`get`, `cancel`, `retry`); `store/run-store.ts` keyed by run ID, following events [06 §6.5]; `hooks/use-run.ts`; `lib/run-steps.ts` (step keys, reasons and warnings to copy). Copy in `analyses`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Run | `Run` with `steps[]` | — | the page | `GET /v1/workspaces/{ws}/runs/{runId}` [DID · Endpoints]; the steps are **inferred**: the run's job writes each step to the run as it goes, so they outlast the job, which is pruned 30 days after it ends while the run is kept [07 §7; 07b · 2; batch 5.3, touching 0010 · E5-Q1] | `features/analyses/mocks/runs.fixtures.ts` · `runsFixtures.running` ("Daily load · 17 Nov", started 06:12, three steps done, "Match fault signatures" running since 06:15) |
| State | enum `running`, `done`, `failed`, `cancelled`, `superseded`; `stopping` while a cancel is under way | — | the pill and the banners | `state` [DID · Analysis]; `cancelled` and `stopping` are **inferred** (Q1) | `runsFixtures.done`, `.failedRetryable`, `.failedRead`, `.stopping`, `.cancelled`, `.replaced` |
| Header fields | kind, trigger, day, scope, `started_at`, `finished_at`, `file_count`, `cell_count` | — | as E1 formats them | the run [DID · Analysis]; trigger and scope **inferred** (E1, Q2) | `runsFixtures.running` |
| Steps | eight of `{ key, state, started_at, finished_at, figure, warnings, reason }`; `state` is `waiting`, `running`, `done`, `failed` or `not_run` | — | the Timeline (section 8) | `steps[]` (**inferred**) | `runsFixtures.running` |
| Step keys | `read_files`, `check_data_health`, `compare_baselines`, `match_signatures`, `rank_impact`, `find_causes`, `write_notes`, `check_numbers` | — | the eight names of section 4 | `steps[].key` (**inferred**) | — |
| Times | RFC 3339, UTC | — | "06:13", and a duration "48 s", "2 min 5 s", "1 h 4 min", in the workspace zone, through `lib/format` [06 §12] | `steps[].started_at`, `.finished_at` | `runsFixtures.done` (06:12 to 06:38) |
| Figures | `health_score`; `number_checks { passed, total }`; `issue_count` | points, figures, issues | "Data health 92 of 100"; "147 of 148 figures match the source rows"; "31 issues found" | run fields (**inferred**; E6 shows the same [board E6]) | `runsFixtures.done` |
| Warnings | `{ code, count }`; codes `baseline_days`, `template_notes`, `figures_held_back` | cells, notes, figures | the done step's line (section 8) | `steps[].warnings` (**inferred** [ARCH · When things go wrong]) | `runsFixtures.notEnoughData`, `runsFixtures.done` (1 figure held back) |
| Reason | `{ code, file_name, rows_rejected, attempts, trace_id }`; codes `file_unreadable`, `attempts_exhausted`, `unexpected` | — | the failed step's line | `steps[].reason` (**inferred** [ARCH · When things go wrong]) | `runsFixtures.failedRead` (214 rows), `runsFixtures.failedRetryable` ("Find likely causes", 3 attempts) |
| Allowed actions | `cancel`, `retry` | — | shows the buttons [F3] | `allowed_actions` | every fixture |
| Files | `{ load_id, file_name, score }[]` | — | the side card's links | `files[]` (**inferred**) | `runsFixtures.running` (4 files) |
| Partial | `{ files_received, files_expected }` or null | files | the partial banner | `partial` [06 §6.4] | `runsFixtures.partial` (3 of 4) |
| Replaced by | `{ id, started_at }` or null | — | the replaced banner | `superseded_by` (**inferred** [DID · Rules the model enforces]) | `runsFixtures.replaced` |
| Version | integer | — | a refresh skips a version already held; it moves with every change to the run or one of its steps | the ETag of `GET …/runs/{runId}`, and the `version` of a `job.progress` event that names the run [B8; batch 5.3] | every fixture |
| Live events | `job.progress` naming the run, with the run's version (inferred); `reset` | — | not shown; each refetches the run, keeping the steps on screen | `GET /v1/workspaces/{ws}/events` [07 §8; 06 §6.5] | `features/analyses/mocks/run-events.fixtures.ts` · `runEventsFixtures.dailyRun`, played by the mock runs service from 06:12 to 06:38 |
| Cancel | — | — | — | `POST /v1/workspaces/{ws}/runs/{runId}/cancel` with `Idempotency-Key`, 202 (**inferred**) | `runsFixtures.cancelAccepted` |
| Retry | — | — | — | `POST /v1/workspaces/{ws}/runs/{runId}/retry` with `Idempotency-Key`, 202; puts the failed step's job back in the queue, as `core.retry_job` does [07b · 3]; a run that failed on an unreadable file (`file_unreadable`) answers 409 `/problems/run-not-retryable`, since its fix is the file (**inferred**) | `runsFixtures.retryAccepted` |

- **Run states** follow ADR 0009 C10 as applied to analysis runs (deviation D1 concerns the agent run): one state at a time; a step whose job fails or times out after its attempts (five in the MVP; the failure line shows the real count) moves the run to Failed and never leaves it Running: a read checks the job's status for a run that is queued, running or stopping, so a job that died on its last attempt reads as Failed with `attempts_exhausted` [0009 · C10; ARCH · When things go wrong]. A run that came from an email is a child of its agent run, which waits on jobs (`waiting_on: jobs`) until the run ends; the received and gating steps belong to that agent run's timeline (F3), not to E5 [0009 · C10; 07 §10].
- **Real steps.** Steps change only when an event or a read says so: no timer moves them, and no percentage is shown that the API did not send [MP 8.1; 06 §6.5].
- **From a load that exists.** "Read the files" and "Check data health" were done when the files loaded: they show as done at the load's times, with the line "Loaded {date} · {time}" (inferred).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Cancel analysis | Danger-quiet "Cancel analysis" in the header, while `cancel` is allowed | O13, then `POST /runs/{id}/cancel`. The run stops after the step in progress; the later steps show "Not run" | `analyses.run`, and `cancel` in `allowed_actions` | O13, short form (section 9) | The stopping banner, then the cancelled banner | Alert toast "Couldn't cancel the analysis" with "Retry". A 409 (the run already ended): the page reads the run again and shows its state |
| Retry a failed step | Small secondary "Retry" on the failed step, while `retry` is allowed | `POST /runs/{id}/retry` with an `Idempotency-Key` [06 §6.4]; the step returns to "Waiting", then runs | `analyses.run`, and `retry` | none | The failed banner goes; the status says "Retrying {step}" | Alert toast "Couldn't retry the step" with "Retry" |
| Open the results | Primary in the header, once done | Opens E6 | `analyses.read` | none | E6 opens | — |
| Open data health | Small tertiary on "Check data health" or a failed read; the side card's files | Opens E4 for the load | `loads.read` | none | E4 opens | Disabled with its reason |
| Open file formats and mapping | Small tertiary on a failed read | Opens J8 | `sources.read` | none | J8 opens | Disabled with its reason |
| Start a new analysis | Small tertiary in the failed and cancelled banners | Opens E2 with `?run={runId}`, which copies this run's days and scope | `analyses.run` | none | E2 opens | Disabled with its reason |
| Open the later run | Small tertiary in the replaced banner | Opens E5 or E6 of the replacing run | `analyses.read` | none | The page opens | — |
| Refresh | Small secondary "Refresh" while live updates are paused | Reads the run once | `analyses.read` | none | The steps update | The error state in the Steps card |
| Retry the read | "Retry" in the error state | Reads the run again | `analyses.read` | none | The page shows | The error stays, with its reference |

- A file that could not be read gets no Retry: the fix is the file or its mapping, so the step offers those pages instead [ARCH · When things go wrong] (inferred).
- Without `analyses.run`, Cancel and Retry show disabled, focusable, with the reason from `required_roles`; when `allowed_actions` lacks them, they are hidden [06 §8].

## 8. States

Steps (exact copy):

| Step state | Line | Second line |
| --- | --- | --- |
| Waiting | "Waiting" | — |
| Running | "Running · since {time}" | — |
| Done | "Done · {time} · {duration}" | "Check data health": "Data health {score} of 100" with a small tertiary "Open data health". "Check every number": "{passed} of {total} figures match the source rows" [board f5-reply-review] |
| Done, with a warning | as Done | A warning icon and: `baseline_days`, the outline pill "Not enough data" then "{count} cells have too few days for a baseline, so CellScribe does not guess their causes." [board cards · Not enough data]; `template_notes` "{count} notes use the fixed template and the facts table." (batch 5.4: it covers both a note that failed the number check twice and a model outage); `figures_held_back` "{count} figure held back" [board E6; ARCH · When things go wrong] |
| Failed | "Failed · {time}" | `file_unreadable`: "{file} couldn't be read: {count} rows were rejected." with "Open data health" and "Open file formats and mapping". `attempts_exhausted`: "This step stopped after {attempts} attempts. Reference {traceId}." with "Retry". `unexpected`: "Something went wrong in this step. Reference {traceId}." with "Retry" when allowed |
| Not run | "Not run" | — |

Page:

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Running | the default | Neutral pill, clock, "Running"; the steps as the run says; no banner. The side card's labels "Kind" · "Started" · "Day" · "Cells" · "KPIs" · "Files" | default |
| Done | the run ended well | Success pill, check, "Done". Success banner: "**Analysis finished at {time}.** {count, plural, =0 {No issues found} one {# issue found} other {# issues found}}." The primary "Open the results" in the header; Cancel goes | `runsFixtures.done` |
| Failed | a step failed | Critical pill, cross, "Failed". Critical banner (`role="alert"`): "**{step} failed.** Retry the step, or start a new analysis." For `file_unreadable`: "**Read the files failed.** Fix or replace the file, then start a new analysis." | `runsFixtures.failedRetryable`, `runsFixtures.failedRead` |
| Stopping | a cancel is under way | Info banner: "Stopping after the current step." Cancel is disabled with the reason "Already stopping" | `runsFixtures.stopping` |
| Cancelled | the run stopped | Outline pill "Cancelled". Info banner: "**Analysis cancelled at {time}.** The files and their data health stay." with "Start a new analysis" | `runsFixtures.cancelled` |
| Replaced | a later run replaced it | Outline pill "Replaced". Info banner: "**A later run replaced this one.** It started on {date} at {time}." with "Open the later run" | `runsFixtures.replaced` |
| Partial data | fewer files than expected | Warning banner: "**The analysis runs on {received} of {expected} files.** The ranking may change when the last file arrives." [DID · States] | partial |
| Not enough data | a step's `baseline_days` warning | The step's second line of the table above; the run goes on | `runsFixtures.notEnoughData` |
| Stale | the event stream has been down 30 s (C1's pill shows) | A warning line at the top of the Steps card: "Live updates paused at {time}. The steps may be behind." with a small secondary "Refresh" | `eventsFixtures.streamDropped`; no toolbar control |
| Loading | first read | The header's lines; eight steps in skeleton (a 20 circle and two lines, 12 high); the side card's rows; `aria-busy="true"` | slow |
| Error | the read fails | In the Steps card: critical icon, "Couldn't load this analysis" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · small secondary "Retry"; the side card shows "—" | error |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." | error, with `problemFixtures.rateLimited` |
| No permission | no `analyses.read`, or 403 | A8 in place; without `analyses.run`, Cancel and Retry are disabled with their reason | no permission |
| Not found | 404 | A9 in place [06 §3.3] | — |

Empty does not apply: a run always has its steps. Waiting for approval does not apply here: notes wait on E6 and E7. Offline and Validation do not apply.

## 9. Overlays and emails

- **O13 Confirm destructive action**, for Cancel, in its short form with no name to type: the files and their data health stay, and the analysis can start again. Passed: the title "Cancel this analysis?"; the body "CellScribe stops after the current step. Results so far are discarded; the files and their data health stay, and you can start the analysis again."; the buttons "Keep running" and "Cancel analysis". On confirm the page sends the cancel; on close without confirming, focus returns to "Cancel analysis". O13's openers in the inventory gain E5 (Q2).
- **O14** at the root; **O11** stays open while an upload runs.
- No email from E5. When the run ends, the reply (M6) and the report (M4) follow their own rules [INV · M4, M6]; a file that will not parse leads the API to send M10 to the admin [02 · N19].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The Steps card and the side card side by side (they need 956) |
| Laptop, 1024 to 1279 | The icon rail; padding 24; at 1024 the side card wraps under the steps [02 · DS4] |
| Tablet, 768 to 1023 | The menu sheet; one column; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The header's buttons sit under the meta line at full width, "Open the results" first. A failed step's actions stack at full width under its reason. The side card follows the steps |

## 11. Motion

| What | Motion | Reduced motion |
| --- | --- | --- |
| A step changes state | Its dot's colour and icon change at `--dur-fast`; nothing slides, spins or pulses: the running step is the Timeline's still current form [05 §8; MP 8.1] | Instant |
| Banners and lines | Appear without motion; no stagger [02 · P42] | The same |
| O13 | The dialog preset: scale 0.98 to 1 with a fade at `--dur-panel` | Fade |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Skeleton | The export's pulse | Still |

Page change: the template's preset; reduced motion: the fade alone.

## 12. Accessibility

- `h1` "Analysis progress · {day}". The Timeline is an `ol` named "Steps"; each step is an `li` whose name and state word are text, the dot `aria-hidden`; the running step has `aria-current="step"`. State never rests on colour [MP 6.11].
- Live region: one polite `role="status"` announces each change once: "{step} done. {next step} running."; at the end "Analysis finished. {count} issues found."; "Retrying {step}". A failure is announced once, through the failed banner's `role="alert"`. Nothing on the first load, and no time is read out as it passes.
- Focus: after a confirmed cancel, focus moves to the stopping banner (`tabindex="-1"`); after Retry, to the step's name, since the button goes.
- Keyboard order: the breadcrumbs, "Cancel analysis" or "Open the results", the banner's actions, each step's actions, the side card's links. `--focus-ring` on each.
- AA in Midnight and Daylight, including the failed dot's icon on `critical-soft`; cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The eight steps show in order, each with its state word and times in the workspace zone | "E5 shows the eight steps in order" |
| 2 | A step changes only when an event or a read says so; with no event, nothing moves | "E5 moves a step only when an event arrives" |
| 3 | A failed step shows its reason; with `retry` allowed, Retry sends `POST` with an `Idempotency-Key` and the step returns to "Waiting" | "E5 retries a failed step" |
| 4 | A file that could not be read offers "Open data health" and "Open file formats and mapping", and no Retry | "E5 points a failed read to the file and its mapping" |
| 5 | Cancel opens O13's short form; on confirm the stopping banner shows, then "Cancelled", with the later steps "Not run" | Playwright: "E5 cancels a running analysis after confirming" |
| 6 | When the run ends, the success banner shows and "Open the results" opens E6 | Playwright: "E5 opens the results when the analysis finishes" |
| 7 | A run on a load that exists shows its first two steps done at the load's times | "E5 shows the steps the load already did" |
| 8 | Warnings and "Not enough data" show on their steps, while the run goes on | "E5 shows not enough data and warnings on their steps" |
| 9 | With the stream down 30 s, the paused line and "Refresh" show | "E5 says when live updates pause" |
| 10 | Step changes are announced politely, once; a failure once, as an alert | "E5 announces step changes politely" |
| 11 | A viewer sees Cancel and Retry disabled with their reason; without `analyses.read`, A8 | "E5 explains Cancel and Retry for a role that cannot run" and Playwright: "E5 shows Access denied without analyses.read" |
| 12 | No serious or critical axe violation in both themes at 1440 and 390, running, failed and done | Playwright: "E5 passes accessibility checks in both themes" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "E5 at the test widths" |

**Approved by the user on 20 Nov 2026 (02b §1):**

- **P64 (was Q6):** approved: E3's Dropzone drag-over state and E5's failed Timeline step.

**Settled by ADR 0010 (20 Nov 2026):**

- **Q1 · ADR 0010 (E5-Q1):** accepted: `stopping`, `cancelled` and `failed` with the step named; `steps[]` from the jobs; cancel and retry endpoints; retry resumes from the failed step.

**For a later step:**

- **Q3 · Contract, step 2.5:** `job.progress` names its run; the reason and warning codes and their copy.
- **Q5 · F3 spec:** a link from a run that came from an email to its email run is in no source; proposed for the F3 spec, not built here.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q2 · Cancel.** Cancel confirms with O13's short form; 06b's O13 row lists it.
- **Q4 · Capability for Retry.** Retry uses `analyses.run`; 07b's `jobs.retry` row no longer lists E5.

**Built in batch 3.3** (26 Nov 2026):

- Follows `job.progress` for its run and reads it again; cancel asks O13, retry posts with one key per press, a 409 reads the run again.
- Every state is in the switcher: running, done, failed on a file or after 3 tries, stopping, cancelled, replaced, not enough data.
- The three links that need another capability are hidden for now; P196 recommends showing them disabled with the web's reason.
- Approved on 26 Nov 2026 with the batch: "Read the files" and "Check data health", done by the load, show "Done · {time}" with the line "Loaded {date} · {time}" and no duration; the failed banner adds "Start a new analysis".

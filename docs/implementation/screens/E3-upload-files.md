# E3 · Upload files

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | E3 · Upload files |
| Route | `/w/[workspaceId]/analyses/uploads`, route group `(app)`, inside the app frame (C1); rail area Analyses [06b · E3] |
| Release | MVP (no flag). Upload and the mailbox are the MVP's intake; SFTP comes later [02 · I8] |
| Label | confirmed [INV · E3]. The size and count limits are **approved (P63)**; the file's status read and the duplicate answer are **inferred** |
| Can see it | `files.upload`: workspace admin and engineer [07b · 4] |
| Can act on it | Upload and remove a file: `files.upload`. "Check data health": `loads.read`. "Open file formats and mapping": `sources.read` [06b · J8] |

## 2. Reference

Not designed. It follows the Inputs board's "Upload" section [board inputs · Upload]:

- The Dropzone: the upload icon (24, Mist); "Drop CSV or XLSX files here, or" (500) with a small secondary "Choose files"; the Mist line "Each file is checked for type, size and duplicates."
- The file rows: a grid of a 24 column (the file icon, 20, Mist), the name (500) and its size over a Progress bar, and a 200 column for the status, such as "Checking columns · 64%"; 44 high, gap 12. A refused row: "KPI_NR_16Nov.xlsx", the line "Already loaded on 16 Nov at 06:12, so it was refused", and a warning "Duplicate" pill.
- The page sets the files card beside a side card, as E7's body does [patterns · E7]; the side card uses RuleRows [05 §10.1].
- Screenshots: `reference/screenshots/inputs--midnight.png` and `inputs--daylight.png`; `e7-approvals--midnight.png` for the body.

## 3. Purpose, entry points and exits

Upload CSV or XLSX KPI files, with each file's progress and its type, size and duplicate checks, and remove a file before CellScribe receives it [INV · E3].

- **Entry points.** E2 "Continue to upload" (`?from=new-analysis`); D1 "Upload files" [board D1]; B5's "Upload a first file" step (`?from=setup`) [06b · E3; B5 · Q6]; the address typed.
- **Exits.** A loaded file's "Check data health" opens E4 for its load, carrying `from` [06b · E4]. "Open file formats and mapping" opens J8 when a file's columns do not match [06b · J8; B5 · section 6]. "Back to setup" opens B5; "Back to Start analysis" opens E2. Any page: uploads go on, and O11 follows them [INV · O11].

## 4. Layout

Inside C1. Page header with breadcrumbs, as E6: "Analyses" › "Upload files". With `from=setup`, the crumb row holds a small tertiary "Back to setup" with a leading chevron instead (B5 · Q6); with `from=new-analysis`, "Back to Start analysis". Then the title and a Mist line [patterns · Page header].

Body: a row that wraps, gap 20, aligned to the top [patterns · E7].

- **Files card**, `flex: 2 1 600px`, padding 20, gap 12, as the Inputs board's Upload card:
  1. **Dropzone**, as drawn (kit padding 24, the dashed `--drop-edge` border).
  2. **File rows**, a list in the order chosen, each the board's grid. A row grows from 44 to fit a Mist 12/16 line under the name when it has one. The status column holds the row's state (words, a pill, or the Progress value) and its one action at the end.
  3. **Footer**, above a top hairline, padding-top 12: at the start the Mist count "{count, plural, one {# file} other {# files}} · {size} MB"; at the end the tertiary "Clear finished" (when a row has finished) and the primary "Upload {count} files".
- **Side card** `aside`, `flex: 1 1 300px`, the side card's padding 16 × 20: the title "What CellScribe checks"; RuleRows "Formats" · "CSV or XLSX"; "Size" · "Up to 50 MB a file"; "At a time" · "Up to 10 files"; "Duplicates" · "Refused: a file is known by its content, not its name" [ARCH · When things go wrong]; a Mist paragraph "After the upload, each file is read with its column mapping and scored for data health."; a small tertiary "Open file formats and mapping".

## 5. Components

- Kit [components; 05 §10]: PageHeader (crumbs), Breadcrumbs, Card, Dropzone, Progress, Pill (warning, critical, success), Button (primary; secondary sm; tertiary; tertiary sm), IconButton (sm), RuleRow, Banner (warning), Toast, Tooltip, Link, VisuallyHidden, ActionButton [06 §8].
- **Approved (P64)**: a Dropzone `active` state for a drag over it: the edge in `primary` and the fill `primary-soft`, from existing tokens, with no new value. Purpose: show where a drop lands. Extends the Inputs board's Upload section. The kit lists no state for the Dropzone [components · Kit].
- A visually hidden `input type="file" multiple` sits behind "Choose files", with `accept` set to `.csv`, `.xlsx` and their media types.
- Code home: feature `analyses` [06 §2.2]: `components/upload-files-page.tsx`, `components/file-dropzone.tsx`, `components/upload-row.tsx`, `components/upload-rules-card.tsx`; `services/files-service.ts` with `.mock.ts` and `.http.ts` (`upload(file, options, onProgress)`, `get(fileId)`); `store/uploads-store.ts`; `hooks/use-uploads.ts`; `lib/file-checks.ts` (type and size against the published limits). E3 and O11 read the one uploads store, which must outlive the page so uploads go on across pages [INV · O11; 06 §4, §6.3]; where that store and its service live is 06 Q20, not settled here (Q4).

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Chosen file | the browser's `File`: name, size, type | bytes | the name truncated with a tooltip; the size in MB with one decimal, "4.2 MB" [board inputs] | — (the browser) | Playwright test files |
| Limits | `{ media_types, max_bytes, max_files }` | bytes, files | the side card's rules | published with the contract (inferred, Q5); the values are **approved (P63)**: 50 MB a file, 10 files at a time | `features/analyses/mocks/files.fixtures.ts` · `filesFixtures.limits` |
| Upload | multipart `file`; `replaces_load_id` when E4 replaces a file | — | — | `POST /v1/workspaces/{ws}/files` with `Idempotency-Key` [DID · Endpoints, Conventions]; the body is **inferred** | — |
| Upload progress | bytes sent of the total | % | "Uploading · 64%" and the bar's value | the browser's upload progress, reported by the http service (inferred) | the mock service plays progress |
| Accepted | 202 `{ file: { id, name, size_bytes, sha256, received_at, state }, job: { id } }` | — | — | the same (**inferred** shape) [DID · Conventions: 202 with a job link] | `filesFixtures.accepted` (KPI_NR_17Nov.xlsx, 4.2 MB) |
| File status | `{ id, state, step, load_id, health_score, days, reason }`; `state` is `received`, `checking`, `loading`, `loaded` or `failed`; `days` is `{ first, last }`; `reason` is `{ code, rows_rejected, trace_id }`, with the codes `format_not_recognised`, `rows_rejected`, `attempts_exhausted`, `malware_found`, `type_not_allowed` and `archive_limits` (the last two from batch 5.2, ADR 0033 question 2) | — | the status column (section 8) | `GET /v1/workspaces/{ws}/files/{fileId}` (**inferred**: the source has `POST /files` only), read again on each `job.progress` event that names the file (inferred) [06 §6.5] | `filesFixtures.loaded` (92 of 100, 17 Nov), `filesFixtures.rowsRejected` (214 rows), `filesFixtures.formatNotRecognised` |
| Step | enum `waiting_for_scan`, `checking_file`, `mapping_columns`, `loading_rows`, `scoring_health`; final state `infected` | — | "Scanning the file", "Checking the file", "Checking columns", "Loading rows", "Scoring data health" | the job's `step` [07b · 2: `core.job.step`] | `filesFixtures.progressScript` |
| Duplicate | 409, problem type `/problems/duplicate-file`, with `existing { file_id, name, loaded_at, load_id }` | — | "Already loaded on {date} at {time}, so it was refused" [board inputs] | **inferred** [ARCH · When things go wrong: the file SHA-256] | `filesFixtures.duplicate` (KPI_NR_16Nov.xlsx, loaded 16 Nov 06:12) |
| Too large, wrong type | 413, 415 | — | as the browser's own checks | the edge proxy caps upload sizes [03 §2] | `filesFixtures.tooLarge`, `filesFixtures.wrongType` |
| Time zone | IANA zone | — | the times in the duplicate line | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineerNoApprovals` |

- **Mock rule** (Phase 3): the mock files service answers by the file's name, so every row state can be reached with test files: a name containing `16Nov` is a duplicate, `bad-rows` has rows rejected, `unknown-format` is not recognised; any other name is accepted, plays `filesFixtures.progressScript` and ends loaded [06 §7].
- **Order.** Files upload one after another, in the list's order; one file's server steps overlap the next file's upload (inferred).
- **What the list keeps.** The rows of this visit only, in memory: no file and no workspace data is kept in browser storage [ADR 0004]. After a reload the list is empty, and the files CellScribe received are on E1 and E4.
- **Malware scanning.** Whether uploads are scanned before parsing, as mail attachments are [ARCH · Email threats], is open (07 §17, item 6). This spec adds nothing for it.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Choose files | "Choose files", or a drop on the Dropzone | Each file joins the list. The browser checks its type and size against the limits: a file that passes shows "Ready"; one that fails shows its reason and is never sent. Beyond the tenth, files are not added. The files that pass start uploading at once, in order (P289) | `files.upload` | none | The rows appear; the status says "{count} files ready" | The count banner (section 8) |
| Upload | Primary "Upload {count, plural, one {# file} other {# files}}", for files ready and not sent (after a 429, or added while others upload; P289) | Sends the ready files in order, each with `POST /files` and its own `Idempotency-Key`, made once per file and reused on its retries [06 §6.4]. Opens O11 | `files.upload` | none | Each row shows its progress, then its state; O11's announcer says each result once (section 12) | Per row (section 8); the other files go on |
| Remove a file | IconButton "Remove {name}" on a row that is ready, refused, or failed before CellScribe received it | Takes the row off the list | `files.upload` | none: nothing has reached CellScribe | The status says "{name} removed" | — |
| Stop an upload | IconButton "Stop uploading {name}" while its bytes are sent | Cancels the request; the row goes | `files.upload` | none | The status says "Upload stopped · {name}" | When CellScribe received the file first, the row stays and shows its state |
| Retry an upload | Small secondary "Retry" on a row that failed in transit | Sends the file again with the same key | `files.upload` | none | The progress starts again | The row's line again |
| Check data health | Small tertiary on a loaded, rejected or duplicate row | Opens E4 for the file's load (for a duplicate, the earlier load), carrying `from` | `loads.read` | none | E4 opens | Disabled with its reason |
| Open file formats and mapping | Small tertiary on a row whose format is not recognised; the side card | Opens J8 | `sources.read` | none | J8 opens | Disabled with its reason |
| Clear finished | Tertiary "Clear finished" | Takes loaded, refused and failed rows off the list; the files stay in CellScribe | — | none | The rows go | — |
| Back to setup, Back to Start analysis | Small tertiary in the crumb row | Opens B5 or E2; uploads go on | — | none | The page opens | — |

- A file CellScribe has received is never removed here (Q3).
- Leaving CellScribe (closing the tab or reloading) while bytes are sent raises the browser's own leave warning; moving to another page stops nothing (inferred) [06 §10].

## 8. States

Rows:

| State | When | Exact copy |
| --- | --- | --- |
| Ready | chosen; passed the browser's checks | "Ready"; IconButton "Remove {name}" |
| Wrong type | not CSV or XLSX | warning pill, triangle, "Wrong type"; line "Use a CSV or XLSX file." |
| Too large | over the size limit | warning pill "Too large"; line "Larger than the 50 MB limit." |
| Uploading | bytes in transit | the bar at its value; status "Uploading · {percent}%"; IconButton "Stop uploading {name}" |
| Checking | after the 202, during the server steps | the bar full; status the step: "Checking the file", "Checking columns", "Loading rows" or "Scoring data health" |
| Loaded | the load is written | success pill, check, "Loaded"; line "Data health {score} of 100 · {day}" (or "{first} to {last}"); small tertiary "Check data health" |
| Duplicate | 409 | warning pill "Duplicate"; line "Already loaded on {date} at {time}, so it was refused" [board inputs]; small tertiary "Check data health" |
| Format not recognised | failed: no column mapping matches | critical pill, cross, "Failed"; line "CellScribe doesn't recognise this file's columns."; small tertiary "Open file formats and mapping" |
| Not a CSV or XLSX file | failed: the content is not CSV or XLSX | critical pill "Failed"; line "CellScribe can't read this file as a CSV or XLSX file."; small tertiary "Open file formats and mapping" |
| Archive too large | failed: an archive is nested too deep, holds too many files or unpacks too large | critical pill "Failed"; line "This archive holds too many files, is nested too deep or unpacks too large." |
| Rows rejected | failed: the file would not parse | critical pill "Failed"; line "The file couldn't be read: {count} rows were rejected."; small tertiary "Check data health" [ARCH · When things go wrong] |
| Scanning | every upload, before parsing; the scanner down keeps it here (fails closed) | status "Scanning the file" |
| Infected | the scan finds malware | critical pill "Not loaded"; line "This file didn't pass the security scan and was deleted. Reference {traceId}." |
| Couldn't finish | the file's job failed after its attempts | critical pill "Failed"; line "Couldn't finish checking this file. Reference {traceId}." |
| Connection dropped | the request broke in transit | critical pill "Failed"; line "The connection dropped. Try again; the file won't be loaded twice."; small secondary "Retry" |
| Server problem | 5xx on the upload | critical pill "Failed"; line "The server ran into a problem. Try again; the file won't be loaded twice."; small secondary "Retry" |

Page:

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | no file chosen | Title "Upload files". Line "Upload KPI files from your OSS. CellScribe checks each one, then scores its data health." The Dropzone's copy of section 2. Footer: the primary "Upload files", disabled with the reason "Choose files first" | default |
| Files chosen | ready rows | The primary reads "Upload {count} files"; the footer count shows the total size | default |
| Uploading | sending | The primary keeps its loading form with "Uploading {done} of {count}"; files chosen meanwhile join as "Ready" and go after | slow |
| Too many files | more than ten chosen at once | Warning banner above the rows: "Only 10 files can be uploaded at a time. The first 10 were added." | default, with eleven files |
| Rate limited | 429 on an upload | Alert toast: "Too many requests. Try again in {seconds} seconds."; the row returns to "Ready" | error, with `problemFixtures.rateLimited` |
| All finished | every row has a final state | No banner; the status says "{loaded} of {count} files loaded" | default |
| No permission | no `files.upload`, or 403 | A8 in place | no permission |
| Session ended | 401 during an upload | A6 replaces the page [06 §5]; files not yet received must be chosen again after signing in | the toolbar's "end the session" |

Loading and Error do not apply to the page as a whole: it reads nothing but the session, and failures belong to rows. Empty is the default. Partial data, Not enough data, Stale, Waiting for approval and Offline do not apply; type and size problems are row states, not form validation.

## 9. Overlays and emails

- **O11 Upload progress** opens when "Upload" starts the first file. It is hosted in the workspace frame, outside `template.tsx`, so it stays open across pages [INV · O11; 06 §4; C1 · 4.3]. It is passed nothing: it reads the uploads store. Closing it stops nothing, and E3's rows keep showing the uploads. Its form while E3 is on screen is for the O11 spec (Q6).
- **O14** at the root: an upload in transit goes on while the session lasts (above).
- No email from E3. For a file that will not parse, the API sends M10 to the workspace admin [02 · N19].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the files card and the side card side by side (they need 920) |
| Laptop, 1024 to 1279 | The icon rail; padding 24; at 1024 the side card wraps under the files card [02 · DS4] |
| Tablet, 768 to 1023 | The menu sheet; one column; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The Dropzone keeps "Choose files" as its main control, since a drop is rare on touch. Each row stacks: the icon, name and size; the bar; the status and its action at full width, aligned to the start. The footer's buttons at full width, "Upload" first. The side card follows |

## 11. Motion

| What | Motion | Reduced motion |
| --- | --- | --- |
| Progress fill | Its width follows the bytes sent, as a chart's data transition at `--dur-panel` [05 §8; 02 · DS9] | Jumps to each value |
| Dropzone over a drag | Edge and fill colours at `--dur-fast`; the aim arc from the pointer to the hoop, the rim in `primary` (P290) | Colour only; no arc |
| The court's balls (P290) | One ball per file, by its row's state (`briefs/e3-upload-shot.md` §4). In flight, its place on the arc is the bytes sent, chased by a spring that never passes the real value. Endings: received drops through the net; duplicate bounces off the rim; broken falls short and waits for Retry; refused shakes and fades | No balls |
| Received (P290) | The success burst (ADR 0039, Lottie, 1.2 s) over the hoop, "+1" rising, the counter "Uploaded {count}" | The counter only |
| Rows | Appear and go without motion; no stagger [02 · P42] | The same |
| Primary while uploading | The button's spinner | Still; the label carries the progress |
| Toasts | Slide in and out at `--dur-panel` | Fade |

O11 moves as its spec says. Page change: the template's preset; reduced motion: the fade alone.

## 12. Accessibility

- `h1` "Upload files". The Dropzone is not a focus stop: "Choose files" is the keyboard path, and everything a drop does works with it [DID · Accessibility]. The hidden file input is named "Choose CSV or XLSX files".
- The rows are a `ul` named "Files". Each Progress is `role="progressbar"` with `aria-valuemin="0"`, `aria-valuemax="100"` and `aria-valuenow`, named "Upload progress, {name}" [board inputs]; during the server steps its `aria-valuetext` is the step.
- Live region (1C, overlays): the upload announcements belong to O11, which owns a single announcer, so a file is never announced twice; E3 keeps no live region for them. O11's polite `role="status"` announces each file's milestones once, never the percentages: "{name} uploaded. Checking it now."; "{name} loaded. Data health {score} of 100."; "{name} refused: already loaded on {date} at {time}."; "{name} failed: {line}". The count banner is announced once.
- Remove, Stop and Retry are named with the file's name. After a row goes, focus moves to the next row's action, or to "Choose files" when the list is empty.
- Keyboard order: the crumb row's link, "Choose files", each row's action, "Clear finished", "Upload", the side card's link. `--focus-ring` on each. AA in both themes; the dashed edge holds 3:1 as an interface part; cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | CSV and XLSX files join as "Ready"; another type, or a file over the limit, shows its reason and is never sent | "E3 refuses a wrong type or an oversized file before sending" |
| 2 | "Upload" sends the files in order, each with its own `Idempotency-Key`, and shows each file's progress | "E3 uploads ready files in order with their own idempotency keys" |
| 3 | After the 202 the row names the server step, then shows "Loaded" with the data health and "Check data health", which opens E4 | Playwright: "E3 follows a file from upload to its data health" |
| 4 | A duplicate shows the board's line and the warning pill | "E3 shows a refused duplicate with when it was loaded" |
| 5 | A file not recognised links to J8; a file with rows rejected links to E4 | "E3 points a failed file to the page that fixes it" |
| 6 | "Remove" takes a ready row off; "Stop" cancels an upload in transit | "E3 removes a file before it reaches CellScribe" |
| 7 | Uploads go on after moving to another page, with O11 open | Playwright: "E3 keeps uploading when the person moves to another page" |
| 8 | With `from=setup`, "Back to setup" shows and opens B5; with `from=new-analysis`, "Back to Start analysis" opens E2 | "E3 shows the way back to where it was opened from" |
| 9 | More than ten files: the first ten are added, and the banner says why | "E3 keeps the first ten files and says why" |
| 10 | Each file's result is announced once, politely, with no percentages | "E3 announces each file's result once" |
| 11 | Without `files.upload`, A8 renders in place | Playwright: "E3 shows Access denied without files.upload" |
| 12 | No serious or critical axe violation in both themes at 1440 and 390 | Playwright: "E3 passes accessibility checks in both themes" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "E3 at the test widths" |

**Approved by the user on 20 Nov 2026 (02b §1):**

- **P63 (was Q1):** 50 MB a file and 10 files at a time, with the edge proxy's limit set to match.
- **P64 (was Q7):** approved: E3's Dropzone drag-over state and E5's failed Timeline step.
- **P289, P290 · ADR 0039 (14 Dec 2026, the user's request):** the upload starts on drop or choose; the Dropzone becomes the court of `briefs/e3-upload-shot.md`, with an aim arc, one ball per file flying with its bytes, an ending per outcome and a Lottie success burst. Test titles: "E3 starts the upload on drop", "E3 flies each file with its upload", "E3 ends each ball by its outcome".

**For the architect (02b §1):**

**Settled by ADR 0010 (20 Nov 2026):**

- **Q2 · ADR 0010:** uploads are scanned before parsing by the same ClamAV as mail, in Compose under a profile; fail closed (`waiting_for_scan`); an infected file is deleted and audited. ClamAV needs about 1.5 GB.
- **Q4 · ADR 0010 (06 Q20):** the uploads store lives in `analyses`; O11's host is in the workspace layout.

**For a later step:**

- **Q5 · Contract, step 2.5:** the limits, `GET /files/{id}`, the 202 answer and the duplicate problem type with its `existing` member; and whether a server step carries a percentage, as the board's "Checking columns · 64%" draws. This spec shows the step without one.
- **Q6 · The O11 spec:** O11's form while E3 is on screen. Answered by O11-Q1: collapsed while E3 is on screen, expanded elsewhere (approved, P104).

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q3 · Withdrawing a received file.** No withdrawing a received file in the MVP; a wrong file is replaced on E4; "remove a file" takes it off the list before it is sent.

**Built in batch 3.3** (26 Nov 2026):

- Files stay in the browser's memory in mock builds; checks refuse another type, an empty file and one over 50 MB before sending.
- File names are shown without direction marks (security W2). Leaving with files waiting asks through the guard.
- The status column is a subgrid auto column (P199).

# J7 · Data sources

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J7 · Data sources [INV · J7] |
| Route | `/w/[workspaceId]/settings/data-sources`, route group `(app)`, inside C1 with Settings current; "Data sources" current in the settings menu [06b · J7; C1 §4.4]. Query: `?from=setup` [B5 · Q6] |
| Release | MVP (no flag). Sources in the MVP: the hosted mailbox and uploads [02 · I8]. SFTP and scheduled pulls come later and are not drawn; their flag is named when they are planned [06b · J7]. The "Sites and cells" section is the MVP's minimal upload [02 · P27; B5 · Q5]; with `sites_and_cells` (V1) it gives way to a link to J9 (J9-Q1) |
| Label | confirmed [INV · J7: the watched mailbox, uploads, the last file and state of each; connect, test, pause]. The hosted mailbox and its address are B3's (P47) [ARCH · Integrations; 07 §12]. The site section is settled (B5 · Q5); its file and rules are approved, P78 (J7-Q3, J7-Q4). What pausing does and the usual arrival time are approved, P78 (J7-Q1, J7-Q2). The reads and the result shapes are **inferred** |
| Can see it | `sources.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4] |
| Can act on it | Test, pause, resume, set the usual arrival: `sources.manage`, WA [07b · 4]. Upload a site file: `cells.manage`, WA [07b · 4; P27]. Copy the address: anyone who can see it. The links: `agent_settings.read` (J10), `loads.read` (E4), `files.upload` (E3), `service_health.read` (J21) |

## 2. Reference

Not designed. It follows "Forms and settings", the Inputs and Cards boards [reference-design], with each source as E7's item card, as B5's steps are [patterns · E7; B5 §2]: `reference/extracted/boards/e7-approvals.html`, `cards.html` (RuleRow, IconTile, banners), `inputs.html` · Upload (the Dropzone and the file rows) and · Text fields ("Mailbox address" with "CellScribe reads the reports sent here."); `dialogs-and-feedback.html` (the stale banner). Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `inputs--midnight.png`, `inputs--daylight.png`, `cards--midnight.png`.

## 3. Purpose, entry points and exits

Show where the workspace's KPI files come from, with the last file and the state of each source, and let an admin test or pause a source and upload the site list [INV · J7; 02 · P27].

- **Connect, in the MVP.** The hosted mailbox exists from B3: email routing hands mail for its address to the edge worker [ARCH · Integrations; 07 §12]. Connecting is sending the OSS reports to that address and putting the OSS sender on J10's allowlist, which J7 links to (B5 · Q4). A connect form arrives with the V1 mailbox kinds (Graph, Gmail, IMAP) and with SFTP [04b · Values inside MVP tables] (inferred).
- **Entry.** The settings menu; B5's "Connect data" with `?from=setup`; the stale banners' "Check data sources" on D1 and F1 [D1 §7; F1 §8]; B7's "Open data sources" [B7 §7]; the address typed.
- **Exits.** J10 (allowlist), E4 (a last file's data health), J8 (a test's problems), E3 (Upload files), J21 (a disconnected mailbox), B5 ("Back to setup"); J9 in V1.

## 4. Layout

Inside C1, main as the shell gives it [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); the content column takes the rest of main (864 at 1440), a stack, gap 20, with no narrower cap. Below 1024 they stack, the menu's full-width secondary Button "Data sources" first.

1. **Settings menu**: the `SettingsMenu` column (240, from 1024) at the start; below 1024 the `disclosure` variant above the content column.
2. **Page header**, plain, first in the content column: with `from=setup`, a crumb row with the small tertiary "Back to setup" and a leading chevron, as E3; the title "Data sources"; the Mist line "Where the KPI files for {workspace} come from." [patterns · Page header].
3. **Banner slot**: the stale banner, the conflict banner, the partial banner (section 8).
4. **Sources**, a `ul` of cards 16 apart. Each card is E7's item card [patterns · E7]: wraps, centred, gap 14 × 20, padding 16 × 18; an IconTile (40: `mail`, `upload`); a text block (`flex: 1 1 300px`): the label row (`text-label` Mist: "Watched mailbox" or "Uploads"), the title (600 14/20), a Mist line; a state block (`flex: 0 1 240px`): the Mist label "State", a pill, one Mist line; the actions (`ms-auto`, gap 8). Below a hairline, RuleRows for the details, then the mailbox's compact info banner.
5. **Sites and cells**, a Card 18 × 20, gap 14: title and Mist line; RuleRows "Last import", "In CellScribe", "Columns read"; the Inputs board's Dropzone; the file row in E3's grid (24 · name and Progress · 200); then the rejected rows in E4's compact table frame with its footer.

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Card, IconTile and RuleRow (P14), Pill (success, warning, critical, neutral), Button (secondary sm, tertiary sm), IconButton (sm), Dropzone with its drag-over state (P64), Progress, Table (compact), Input (`type="time"`, the browser's own control, as E1's date input), Banner (info compact, warning, critical), StaleBanner, Toast, Tooltip, Skeleton, LoadingState, ErrorState, VisuallyHidden, `ActionButton`, `Gate` [06 §8]; `SettingsMenu` (C1 §5). No new component.
- Code home, feature `admin` [06 §2.2]: `components/data-sources-list.tsx`, `mailbox-source-card.tsx`, `upload-source-card.tsx`, `source-state-block.tsx`, `usual-arrival-row.tsx`, `site-import-card.tsx`, `site-import-row.tsx`, `rejected-rows-table.tsx`; `services/sources-service.ts`, `topology-imports-service.ts` (each `.mock.ts`, `.http.ts`); `store/sources-store.ts`, `site-import-store.ts` in the workspace registry; `hooks/use-sources.ts`, `use-site-import.ts`; `lib/site-file-checks.ts` (type and size). J9's `network` feature has its own topology service; when the section moves to J9 this one is retired (P39). Copy in `admin`.

## 6. Data

Times in the workspace zone ("18 Nov 2026 · 06:12"; "06:12" today) [05 §4.3]; a missing value is "—" with its reason.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Sources | page of `Source { id, kind, name, state, paused_at, paused_by_name, usual_arrival, last_file, last_test, mailbox, version, allowed_actions }`; `kind` is `mailbox` or `upload` in the MVP | — | one card each, mailbox first | `GET /v1/workspaces/{ws}/sources` [DID · Endpoints]; the shape **inferred** (J7-Q5) | `features/admin/mocks/sources.fixtures.ts` · `sourcesFixtures.receiving` |
| State | mailbox: `receiving`, `waiting`, `late`, `paused`, `failing`, `disconnected`; uploads: `ready`, `waiting`, `failing` | — | the pill (section 8); `disconnected` follows B7-Q2 | → `state`, computed by the API (inferred) | `.receiving`, `.waitingForFirstFile`, `.late`, `.paused`, `.failing`, `.disconnected` |
| Mailbox | `{ address, kind, last_received_at, disconnected_at }`, `kind` `routing` | — | the title (500, wraps anywhere); "Last email 18 Nov 2026 · 06:10" | → `mailbox` (`intake.mailbox` [04b]) | "kpi-reports@mail.cellscribe.example" (B3) |
| Last file | `{ file_id, name, received_at, uploaded_by_name, load_id, load_state, health_score, reason }` or null; `load_state` `partial` means loaded with some columns not mapped (batch 5.2) | points of 100 | "KPI_NR_17Nov.xlsx · loaded · data health 92 of 100"; null "No file yet" | → `last_file` [INV · J7] | mailbox: KPI_NR_17Nov.xlsx at 06:12, 92, load `019a8c3e…` (E4's); uploads: KPI_NR_16Nov.xlsx, by Muhammad Aziz, 16 Nov · 06:12, 94 |
| Last test | `{ state, checked_at, file_name, columns_mapped, columns_found, rows_rejected, reason }` or null; `state` `running`, `passed`, `problems`, `failed` | columns; rows | "Passed · 12 Nov 2026 · 09:40 · 16 of 16 columns mapped" (J8's fixture columns) | → `last_test` (**inferred**: B5 counts a passed test) | `.receiving` (passed); `.testRunning`; `.testProblems` (3 columns not mapped) |
| Usual arrival | `HH:MM` in the zone, or null | — | "06:00"; null "Not set" | → `usual_arrival` [07b · 2: `intake.source` usual arrival] (approved, P78) | "06:00" (as E1's and F1's stale fixtures) |
| Stale mark | `{ last_arrival_at, usual_at }` or null | — | the stale banner; 26 hours by default, the API's (J6) | `stale` [06 §6.4; 02 · N17] | `.late` (last file 17 Nov 2026 · 06:12, usual time 06:00) |
| Partial | kinds not read, or null | — | the partial banner | `partial` | `.partial` (`upload`) |
| Last site import | `{ id, file_name, imported_at, imported_by_name, state, sites, cells, groups, rows_rejected, totals { sites, cells, groups } }` or null | sites; cells; groups; rows | "sites-north.xlsx · 18 Nov 2026 · 07:55"; "318 sites · 956 cells · 6 groups" | `GET /v1/workspaces/{ws}/topology-imports?limit=1` (**inferred**) | `features/admin/mocks/topology-imports.fixtures.ts` · `topologyImportsFixtures.lastImport`, `.none`, `.withRejects` |
| Site upload | multipart `file` | bytes | E3's row: name, "1.1 MB", Progress | `POST …/topology-imports` with `Idempotency-Key` [DID · Endpoints]; 202 with a job (**inferred**) | `.progressScript` |
| Rejected rows | page of `{ row, column, reason }` | — | "Row 41 · Latitude · Latitude or longitude is missing" | `GET …/topology-imports/{id}` → `rejects`, `rejects_next_cursor` (**inferred**) | `.withRejects` (4 rows) |
| Limits | `{ media_types, max_bytes }` | bytes | the Dropzone's line | published with the contract; E3's 50 MB (P63) applied here (approved, P78) | `topologyImportsFixtures.limits` (E3's values, copied: features never import each other [P39]) |
| Me | zone, capabilities, flags | — | gates; the zone | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.setupAdmin`, `.workspaceAdminOnly`, `.engineerNoApprovals`, `.twoWorkspaces`, `.careAgent` |
| Error | `AppError` | seconds | section 8 | problem+json | `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.contentChanged` (412, proposed in J6) |

- **Site file columns** (approved, P78): "Site", "Cell", "Latitude", "Longitude", "Band", "Sector", "Azimuth" (optional), "Groups" (a list) [02 · P27, N5; ARCH · Integrations; 07b · 2: `net.cell.sector`]. There is no technology column: it comes from the band (`n…` NR; `L`, `B` or `E` LTE; `U` or `W` UMTS; `G`, `DCS` or `PCS` GSM; **proposed**, batch 5.2). Groups are separated by `;`, each with an optional `kind:` prefix of `region`, `cluster`, `vendor` or `custom` (`custom` when none), and a row's groups add memberships and never remove one (**proposed**). Reject reasons (**proposed**, fixed with the contract): `missing_site` "The site code is missing"; `missing_coordinates` "Latitude or longitude is missing"; `bad_coordinates` "The coordinates are out of range"; `repeated_cell` "The same cell appears twice"; `unknown_band` "The band isn't recognised" (provisional until B38, batch 5.2).
- **Mock rule** (Phase 3), as E3: a site file whose name holds `bad-rows` returns `.withRejects`; any other plays `.progressScript` and ends imported.
- **Live updates.** The sources store reads again on `job.progress` for an ingest, load or test job of a source, on `load.failed`, and on `reset` (inferred) [07 §8]; the data stays on screen meanwhile.
- Scenarios: default `.receiving`; empty `.waitingForFirstFile` with `.none`; partial `.partial`; stale `.late`; slow; error (503); no permission (403).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Copy the address | IconButton "Copy the address" in the Address row | Writes the address to the clipboard | anyone who can see it | none | Toast "Address copied" | Alert toast "Couldn't copy. Select the address and copy it." |
| Test | Secondary sm "Test" | `POST /sources/{id}/test` with an `Idempotency-Key` [DID · Endpoints]: a test parse of the source's last file with the saved mapping; the row reads "Testing · {step}" until the job ends | `sources.manage` | none: a test writes no data | Toast "Test passed · {source}"; or the row shows its problems with "Open file formats and mapping" | Alert toast "Couldn't start the test" with "Retry". Disabled: "Send a first report to the address, then test it" (mailbox) or "Upload a file first" |
| Pause, Resume | Tertiary sm "Pause" or "Resume" on the mailbox | `PATCH /sources/{id}` with `{ paused }`, `If-Match` and a key (approved, P78) | `sources.manage` | none: it can be undone | Toast "Mailbox paused" with "Undo", or "Mailbox resumed" | Alert toast "Couldn't pause the mailbox" with "Retry"; 412: the conflict banner |
| Change the usual arrival | Tertiary sm "Change" on its row; the row becomes a time Input with secondary sm "Save" and tertiary sm "Cancel" | `PATCH /sources/{id}` with `{ usual_arrival }` and `If-Match` (approved, P78) | `sources.manage` | none | Toast "Usual arrival saved · {time}" | "Enter a time, such as 06:00" under the Input; failures as above; input kept |
| Open the allowlist | Tertiary sm in the mailbox banner | Opens J10 at its allowlist (J10's anchor) | `agent_settings.read` | none | J10 opens | Disabled with its reason |
| Open data health | Tertiary sm in a Last file row | E4 for `load_id` | `loads.read` | none | E4 opens | Hidden with no load |
| Open file formats and mapping | Tertiary sm in a Last test or failed row | J8 with `?source={id}` | `sources.read` | none | J8 opens | — |
| Upload files | Tertiary sm on the uploads card | Opens E3 | `files.upload` | none | E3 opens | Disabled with its reason |
| Open service health | Tertiary sm on a disconnected mailbox | Opens J21 | `service_health.read` | none | J21 opens | Hidden when not allowed |
| Upload a site file | "Choose a file", or a drop on the Dropzone | The browser checks type and size; then `POST …/topology-imports` with an `Idempotency-Key`; the row shows Progress, then the result; the section reads the import again | `cells.manage` | none (approved, P78): nothing is deleted | Toast "Sites imported · {sites} sites, {cells} cells, {groups} groups" | A wrong type or size: the row's line, nothing sent. Upload or server failure: E3's row lines with "Retry", same key. 429: alert toast |
| Stop the upload | IconButton "Stop uploading {name}" while bytes are sent | Cancels the request | `cells.manage` | none | The status says "Upload stopped · {name}" | — |
| Show more rows | Tertiary sm in the rejected rows footer | Next page with the cursor | `sources.read` | none | Rows join at the foot | Alert toast "Couldn't load more" with "Retry" |
| Open sites and cells (V1) | Tertiary sm in place of the section | Opens J9 | `cells.read` | none | J9 opens | — |
| Back to setup | Small tertiary in the crumb row | Opens B5 | — | the guard, if the time Input is dirty | B5 opens | — |
| Retry | An error state's "Retry" | Reads that part again | `sources.read` | none | The part fills | The error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the reads answer | Title "Data sources". Mailbox card: label "Watched mailbox"; title the address; line "CellScribe reads the reports sent here." [board inputs]; rows "Address" · "Last email" · "Last file" · "Last test" · "Usual arrival"; banner "**Allowlist.** Mail from senders not on the allowlist is held in quarantine." with "Open the allowlist" [B5 §8]. Uploads card: label "Uploads"; title "Files uploaded in CellScribe"; line "Files people add on Upload files."; rows "Last file" ("KPI_NR_16Nov.xlsx · by Muhammad Aziz · 16 Nov 2026 · 06:12 · loaded"), "Last test". Sites and cells: title "Sites and cells"; line "Upload each site and cell with its coordinates, band, sector and groups. Complaints are matched to the cells that serve a place, and reports can cover a group."; rows "Last import", "In CellScribe", "Columns read" · "Site, Cell, Latitude, Longitude, Band, Sector, Azimuth, Groups"; Dropzone "Drop a CSV or XLSX file here, or" with "Choose a file", Mist line "Rows are added or updated by site and cell. Nothing is deleted." | default |
| Source pills | per state | Receiving: success `circle-check` "Receiving", line "Last file {date} · {time}". Ready (uploads): success "Ready", line "Last upload {date} · {time}". No file yet: neutral `clock` "No file yet", line "Send the daily reports to this address." (uploads: "No file has been uploaded yet."). Late: warning `clock` "Late", line "Last file {date} · {time}, usual time {usual}". Paused: neutral `circle-pause` "Paused", line "Paused by {name} on {date} · {time}". Last file failed: critical `circle-x` "Last file failed", line "{file} couldn't be read." Disconnected: critical `circle-x` "Disconnected", line "Disconnected at {time}." | the fixtures of section 6 |
| Last test row | per `last_test` | "Passed · {date} · {time} · {mapped} of {found} columns mapped"; warning "Problems · {count} columns don't map" or "Problems · {count} rows would be rejected" with "Open file formats and mapping"; critical "Failed · {reason}"; "Testing · {step}" ("Checking the file", "Checking columns"); "Not tested yet" | `.testRunning`, `.testProblems` |
| Waiting for a first file | the mailbox has no file | The compact banner reads "**Connect the OSS.** Send the daily reports to {address}, then add the sender to the allowlist. Mail from senders not on it is held in quarantine." | empty |
| Paused | `paused_at` set | Info banner in the card: "**Paused.** Mail still arrives and is kept. Nothing loads until you resume." (approved, P78) | `.paused` |
| Stale | the stale mark | StaleBanner: "**Stale data.** Last file {date} · {time}, usual time {usual}; the report will be late." [board dialogs-and-feedback] | stale |
| Partial data | `partial` names a source | Warning banner: "**Some sources couldn't be checked.** They show a dash; the rest is current." The card's state block shows "—" with "Couldn't check this source" | partial |
| Site upload rows | per file | E3's row states: "Uploading · {percent}%", "Checking the file", "Wrong type" ("Use a CSV or XLSX file."), "Too large" ("Larger than the 50 MB limit."), "Connection dropped", "Server problem". Done: success `circle-check` "Imported", line "{sites} sites, {cells} cells and {groups} groups · {rejected} rows rejected" | `.progressScript`, `.withRejects` |
| Rejected rows | the import rejected some | Frame title "Rejected rows · {file}", hint "Rows that failed the checks. Fix them in the file, then upload it again."; headers "Row" · "Column" · "Reason"; footer "Showing {shown} of {total}" | `.withRejects` |
| No site import | none yet | "Last import" · "None yet"; "In CellScribe" · "No sites yet" | `.none` |
| V1 | `sites_and_cells` on | The section holds one line, "Sites and cells have their own page.", with "Open sites and cells" | release V1, set in the test |
| Loading | first read | The header; two item cards (a 40 tile, 12, 24 and 12 lines, a pill block) and the section's rows in skeleton; `aria-busy="true"` | slow |
| Error | the sources read fails | In place of the cards: ErrorState "Couldn't load the data sources" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" | error |
| Error, one part | the import read fails alone | In the section: "Couldn't load the site import" · the cause line · "Nothing was lost." · "Retry" | error for one feature |
| Conflict | 412 on a write | Warning banner: "**This source changed since you opened it.** It now shows the latest state." The store reloads; a typed time stays in its Input | `problemFixtures.contentChanged` |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| No permission | no `sources.read`, or 403 | A8 in place. Without `sources.manage`, Test, Pause and Change are disabled with the reason from `required_roles`; without `cells.manage` the Dropzone is replaced by the line "{requiredRoles} upload the site list." | no permission; `meFixtures.engineerNoApprovals` |
| Not applicable | Not enough data, Waiting for approval, Offline | No figures to judge, no approval; offline is the field app's | — |

## 9. Overlays and emails

- No overlay of its own: Test and Pause need none, and a site upload deletes nothing (approved, P78). O14 at the root; the frame's O1 to O4. O4's help (**proposed**): "Where the KPI files come from: the workspace mailbox and uploads, with the last file and the state of each. The site list is uploaded here too."
- J7 sends no email. A late daily file and a file that will not parse reach the workspace admin as M10 [INV · M10; 02 · N19]; M10 links to J21 or E4 [06b · M10].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Menu column first, with the content column beside it, 20 apart (864 at 1440); each item card keeps its text, state and actions on one row |
| Laptop, 1024 to 1279 | Icon rail, padding 24; the menu stays at the start; the state block and the actions wrap under the text, as E7's cards do |
| Tablet, 768 to 1023 | Menu sheet; the `disclosure` menu first, then the content column; cards at full width; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. Each card stacks: tile and text, the state block, the actions at full width. RuleRows wrap their value under the label. The Dropzone keeps "Choose a file" as its main control. Rejected rows become cards: "Row 41 · Latitude" over the reason |

## 11. Motion

05 §8 only; no list stagger. Page change: the template's preset (fade alone when reduced). The Progress fill follows the bytes at `--dur-panel`, jumping when reduced. The Dropzone's drag-over colours at `--dur-fast`. Pills, rows and banners change without motion. Toasts slide at `--dur-panel` (fade when reduced); tooltips fade at `--dur-menu`; skeletons pulse (still when reduced).

## 12. Accessibility

- `h1` "Data sources". The sources are a `ul` named "Sources"; each card an `article` labelled by its title (`h2`) with its label row, so the address is read as the watched mailbox's. Pills carry icon and word.
- The RuleRows are a `dl` per card. The copy button is named "Copy the address". "Change" moves focus to the time Input; "Cancel" and "Save" return it to "Change".
- The site upload: the Dropzone is not a focus stop; "Choose a file" is the keyboard path, its hidden input named "Choose a CSV or XLSX site file" [E3 §12]. The Progress is a named `progressbar`.
- One polite `role="status"`: "Testing {source}.", "Test passed.", "Test found problems.", "{file} imported: {sites} sites, {cells} cells.", "Mailbox paused." Failures use `role="alert"`.
- Keyboard order: the crumb row, each card's actions then its row links, the banner link, "Choose a file", the row's action, "Show more rows". `--focus-ring` everywhere; AA in both themes; solid surfaces under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The mailbox and uploads cards show their label, title, pill, line and rows from the fixture | "J7 lists the mailbox and uploads with their state" |
| 2 | Each source state shows its pill with icon and word | "J7 shows each source state" |
| 3 | Copy writes the address and shows "Address copied" | "J7 copies the mailbox address" |
| 4 | Test sends one `POST` with a key, shows its steps from live events, then the result; with no file it is disabled with its reason | "J7 tests a source on its last file" |
| 5 | Pause sends `PATCH` with `If-Match`, shows "Paused" and the toast with Undo | "J7 pauses and resumes the mailbox" |
| 6 | The allowlist link opens J10; a failed test links to J8 for that source | Playwright: "J7 links to the allowlist and the mapping" |
| 7 | A site file uploads with progress and shows its counts; rejected rows list with their reasons; a wrong type is never sent | "J7 imports the site list" |
| 8 | With `sites_and_cells` on, the section is a link to J9 | "J7 hands the site list to J9 at V1" |
| 9 | With `from=setup`, "Back to setup" opens B5 | "J7 shows Back to setup when opened from the checklist" |
| 10 | Stale, partial, error and conflict show their copy | "J7 shows its stale, partial and error states" |
| 11 | An engineer sees every action disabled with its reason; without `sources.read`, A8 | "J7 explains the actions a role cannot take" |
| 12 | No serious or critical axe violation in both themes at 1440 and 390 | Playwright: "J7 passes accessibility checks in both themes" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "J7 at the test widths" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J7-Q1 · P78:** pausing the mailbox keeps arriving mail and loads nothing until it resumes, then loads in order. Uploads have no pause.
- **J7-Q2 · P78:** the admin sets the usual arrival time; with none set there is no late alert.
- **J7-Q3 · P78:** a site upload adds or updates rows by site code and cell name and deletes nothing, so it needs no confirmation.
- **J7-Q4 · P78:** the site file is CSV or XLSX up to 50 MB, with the columns of section 6.

**Settled by ADR 0010 (20 Nov 2026):**

- **J7-Q5 · ADR 0010:** (a); `mailbox_id` on `intake.source`; `GET /sources` embeds the address and status, with no credential. The spec reads one list.
- **J7-Q6 · ADR 0010:** the test is a job (202) with an optional draft map in the body; nothing is written to `kpi`; the saved map's last result lives on `intake.source`, a draft's in the job; one test per source at a time (409). B3's Q7 still covers a new address receiving at once. Batch 5.2 (decision 5): each result is kept as a test of its own for 30 days, a draft's too, and a test writes nothing to `kpi` or `net`.
- **Also · ADR 0010 (E4-Q3):** each source says whether a file is expected daily; a file is late 30 minutes past its usual arrival (J7-Q2's arrival time).

**Open after ADR 0010:** **J7-Q10** · where a person sets "a file is expected every day" on a source (a Switch beside the usual arrival time is the likely place). The spec shows no such control until decided; J12 lists only sources that have the mark.

**Settled in the group review (main thread, 20 Nov 2026):**

- The usual arrival time stays 06:00 in the fixtures, so the 07:00 report follows the file; the Dialogs board's 07:00 is sample text.

**For a later step:**

- **J7-Q7 · Contract (step 2.5):** the source shape, `state` and `last_test`; `PATCH /sources/{id}`; `GET /topology-imports` with its totals and rejects.
- **J7-Q8 · Later sources:** SFTP and scheduled pulls (I8) and the V1 mailbox kinds bring a connect form, "Reconnect" and their flags, specified when planned.
- **J7-Q9 · J10's anchor** for "Open the allowlist" comes from the J10 spec.

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`data-sources-*`). The site upload uses the kit's Dropzone and Progress. J7-Q10 stays open: no control for a daily file.

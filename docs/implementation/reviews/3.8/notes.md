# Batch 3.8 · the lead's notes

Collected while the batch is built, for the report.

## Way of working

- 10 §4 names Opus for D5, D6, D10, K13 and K14; Sonnet builds them in fast mode, with extra care asked in each brief.
- The contract keepers run one after another (they share the root file and the generated types); builders start as each part lands.
- The filter and preview overlays (O15, O16) open from D2 and D6; W82 builds them with D2 in `features/worklist`, and D6 (another feature) mounts them from its route file in a later wave.

## Contract part A (W81)

- 15 new paths, 16 operations and a PATCH on the issue path; 133 contract tests pass; nothing breaking. No new live event (D2's triage event would fail the event-fixture coverage test), so the worklist refetches after its own writes and follows `issue.created`.
- Proposed (20 in `contract.md`); the main ones:
  1. D2 has its own `/worklist` path rather than GET `/issues`, so episodes fold into rows without breaking D1's and E6's types; D3's cells and D5's issue history get their own paths likewise.
  2. Triage: a single PATCH (with If-Match) and a bulk POST; one state per issue; the assignee is set only for `assigned`.
  3. Dismiss and episode-row triage are in the contract though D2-Q1 and D2-Q4 are open; the API stops offering them if decided against.
  4. Filter values that match nothing are named in `ignored_filters`, not refused; the day menu comes as `analysed_days` on the page.
  5. The 214-cell episode's impact unit: D2 says "drops", D3 "attempts"; `failed` recommended.
  6. J9-Q4 (correction rules) and J9-Q5 (field engineers get 403 on `/cells`) written as their recommendations.

## Contract part B (W87)

- 18 new paths, 20 operations; 139 contract tests pass; additive. D11's figures carry only their `fact_id`, with value, unit and source from `facts[]`, never from the model's text. No live event added; D10 to D12 follow `job.progress` with new resource types.
- **P231 not made:** adding `compliance_pack` to `ReportKind` breaks the web typecheck (G1's `KIND_ADDRESS`) and gives G1's chips a kind with no copy; G3 does not need it. Recommended: add it with G1's word, address value and filter later.
- **The root `cellscribe.yaml` is at 199 of 200 lines.** The keeper recommends exempting it from the size rule; the lead asks part C to write each path entry on one line (a YAML flow mapping) instead, with no rule change.
- A stray file `scratchpad-root-header.txt` at the repository root, made by the keeper by mistake; deleting it needs the user's yes.
- Proposed (22 in `contract.md`); among them: G3 edits its cover note on its pack (a `Note` needs an issue); D11's budget hold is a 503 `/problems/ai-budget-used`; D12 takes files up to 20 MB; G3's submit answers 201 with the approval where the spec says 202.

## The root contract file (P260, the user's choice)

- The user chose (27 Nov 2026) to exempt `packages/contracts/openapi/cellscribe.yaml`, an index of one-line path links that OpenAPI needs as one root file, from the 200-line limit only. `scripts/checks/config.mjs` gains `SIZE_EXEMPT_PATHS`; `rule-size.mjs` skips the file limit for it; every other rule still applies. Two self-test cases prove it (36 of 36 pass).

## D3 (W83)

- 18 unit tests pass. The flow spec `e2e/d3-episode.spec.ts` is written but not run: the shared mock build failed on other builders' unfinished files four times. It runs in the final round.
- Used the contract's GET `/episodes/{id}/cells`, not the spec's `/issues?episode_id=`.
- "Add to report" (Q1, a) opens O10 from a route part (`episodes/[episodeId]/_parts/episode-add-to-report.tsx`), gated by `reports.create`; O10 takes no props for the episode's days, cells and KPIs, so it opens empty. Filling it needs a change to the reports feature.
- Cards fail alone through `PartError`, as D4 does, not `SectionBoundary`.
- Without the capability, the banner links show disabled with "Your role in {workspace} doesn't allow this." (§7); D4 hides them.
- Copy by the builder: "Times in {zone}", "No count for {kpi}", "{count} days", "None" for no groups, the chart sentence without a normal, the impact lines per unit, the title "{title} · Episode".
- `config/nav` lists only `kpi` in the episode's address state; `view` should be added (the lead).

## J9 (W86)

- 7 flow tests (1440 and 390 with axe, phone cards, address and import, A8, J7's link with the flag on, the flag off), 11 unit tests.
- Followed J9-Q1 (a), Q2 (a: CSV or XLSX up to 50 MB), Q4 (a: no hand-edited neighbours), Q5 (A8 for a field engineer).
- Open:
  1. The import reads the latest import and its skipped rows straight after the POST, not by `job.progress`.
  2. Region and cluster options come from GET `/groups` in J9's own service, not `lib/reference` (see P233).
  3. A failed search shows the list's "Couldn't load the cells" with Retry.
  4. A `?cell=` for a cell not on the loaded page opens nothing.
  5. Copy by the builder: the import prompt and rule, "Chosen: {file}", the file input's label, "Nothing matches these filters", the editor's read-only line and labels, "Couldn't open the cell editor", the filter labels, "All", "No sector in the file". "{n} sites added" has no singular, as the spec writes it.

## D5 (W84)

- 7 flow tests (1440, 390, Daylight, flag off, axe on every tab), 22 unit tests. Screenshots: `apps/web/.next-agents/d5-results/`.
- Shared changes: the `network` data source in `config/data-source.ts` (its test now counts sources instead of a fixed 11); `features/network/index.ts`, `services/index.ts`, `mocks/variants.ts`; the variants registered.
- **Kit change:** TrendChart takes optional `markers` (`components/data-viz/trend-markers.tsx`, one field in `trend-types.ts`, one line in `trend-chart.tsx`), D8 §5's proposed `marker`, which D10 also needs.
- Open:
  1. "See what is missing" goes to E1, not E4: the contract gives no load ID for a cell's series.
  2. A registered change without `changes.read` shows as plain text, not withheld with a reason (no `required_roles` on the events page).
  3. Between 768 and 1599 the full-width KPI chart scales its 640 view box, so its labels draw large, as the kit's TrendChart does on other full-width charts.
  4. D8's `projection` and `limit` chart parts are not in the kit; the projection is the dashed comparison line, the limit shows only in the figures.
  5. The Capacity tab's chart or table switch is local state (`?view=` is the KPI view).
  6. Copy by the builder: "{name} was not sure", "Not on record", "No site", "No analysis yet", "Data health", the chart and table captions, the stale line without a usual time.

## Paused by the usage limit, resumed on 3 Dec 2026

- Eight agents stopped when the usage limit was reached partway through (D2 with O15 and O16, D8, D9, D10, D11, D12, G3 and contract part C); their files were saved, and each resumed from where it stopped with its known failures named. Finished before the stop: D3, D5 and J9.
- While 3.8 was paused, step 3.6c (28 Nov 2026) set standing rules the builders were told to follow from the brief's new section: list filters are labelled dropdowns, `FilterSelect` and `FilterMultiSelect` (P257); one kit `StatCard`; 14 px page-header meta lines; the globe in Daylight too (P258). D3, D5 and J9 were built before these rules: check their filters in the final round.
- My decision number for the root contract file's size exemption was P257, which clashed with 3.6c's P257; it is now P260.

## Contract part C (W88)

- 28 paths, 33 operations; 143 contract tests pass; additive. J5 (organisation SSO, the PUT answers `MfaRequired` for 10 minutes and 409 `sso-not-tested`), J15, J16 and the field app's enrolment (`POST /v1/devices` with a new `fieldSignIn` bearer scheme), J17, J18, J19 (multipart licence upload), K13, K14. The root file grew by one line per path, under P260.
- Secrets are never returned by a read: an integration key's value and a device code come once, in the 201, with `no-store`, and are null if the same Idempotency-Key is replayed.
- Proposed (20 in `contract.md`); the main ones:
  1. Shown-once values come back null on a replay; the security reviewer confirms.
  2. Enrolment sits at `/v1/devices`, outside the workspace and organisation paths.
  3. K14 uses the source's `/sessions` path rather than `/field-sessions`.
  4. Where K13 and K14 disagree, phase is `before`/`after` and upload is `receiving`/`complete`.
  5. No live event added (`visit.changed` and `field_session.received` would fail the event-fixture coverage test).
  6. Should creating a key or connecting an integration also need the fresh two-step check? (Item 20; not required in the contract now.)

## D8 (W85)

- 7 flow tests pass on its own build (1440 and 390, phone cards, the Capacity tab link and its withheld form, the group in the address, the flag off, axe in both themes), 12 unit tests. Its group filter is a `FilterSelect`. Midnight's critical pills failed axe contrast; the pill's `ground` prop fixed it.
- Projection and limit use the existing TrendChart parts (the dashed comparison series, the shaded band) with the kit's new "Now" marker, since the proposed `projection` and `limit` parts are not approved.
- Open: the trend card renders twice in the DOM (one per breakpoint, CSS hides one); a `?cell=` not on the loaded page is dropped, so a cell on page 2 cannot be linked; "Open cell page" reads "Needs the {roles} role." from `required_roles`; fixtures use a small seeded generator, not faker; no screenshots or Daylight look taken apart from axe in both themes.
- Copy by the builder: "No forecast yet. Times in {zone}.", "Trend view", the chart sentence without a projection, the `partial` banner's plural forms.

## D9 (W89)

- 18 unit tests pass. The flow spec `e2e/d9-changes.spec.ts` is written, not run: three mock builds failed on other builders' files. Not unit-tested: criterion 1 (flag off) and criterion 9 (the unsaved-changes dialog), both in the flow spec.
- The verdict filter is a `FilterSelect` with counts (3.6c). The cell picker stays in the feature as `changes-cell-picker.tsx` (Q8, no kit proposal approved). Date and time start empty. Planned rows show a "Planned" pill; cancelled an outline "Cancelled" pill.
- Copy by the builder: "The server couldn't answer.", "The connection was lost.", "Your role no longer allows registering changes.", "Not done yet", "CellScribe" as the registrant when the agent registered.
- `config/data-source.test.ts` fails one live-build test because the field and knowledge sources were added without their lines in it (the lead fixes it when J16 and D12 finish).
- The toolbar's 403 fixture names "Reviewer, Manager" as the roles: a shared fixture, not D9's.

## D11 (W91)

- 10 unit tests pass, including one that a number in the answer's text with no fact stays plain text. The flow spec `e2e/d11-ask.spec.ts` (6 tests) is written, not run (two mock builds failed on other builders' files).
- Added the `ask` source key to `config/data-source.ts` (not on the brief's shared list; the switcher needs it). The lead added `figure` to the page's address keys in `config/nav/engineer-pages.ts`.
- Open:
  1. The chip's issue label and the note result are narrow Zod subsets of the contract's `Issue` and `Note`.
  2. The not-enough-data line is an icon with the API's reason, since the kit's `NotEnoughData` is a card with a required action.
  3. Cited links are plain text without the capability or flag; the D12 link carries no parameter (Q12 open).
  4. O4's help text for this page is not added.
  5. Copy by the builder: the labels for `cells_near` and `compliance_pack`, the add-to-note tooltip ("Adds it to the note of {cellName}."), the chip's failure label, the figure source button names.

## The map (the user's choice, 3 Dec 2026)

- D6 and K14 have a map view. It needs MapLibre (listed in ADR 0006 for V1, not installed) and a new shared MapPanel (D6-Q1, proposed). The user chose to install it and build the map.
- Installed `maplibre-gl` 6.19.0, exact (ADR 0006's version; 6.20.0 was a day old), in `apps/web` only: 22 packages, no install scripts, BSD-3-Clause. It loads only with the map, in its own chunk (06 §16); the JavaScript budget is checked in the final round.
- W100 builds `components/data-viz/map-panel.tsx` (sectors and points, buttons, keyboard, the two failure states, a local style with no tiles until the tile service exists); D6 and K14 follow it.

## D10 (W90)

- 44 unit tests pass across the changes components (26 for D10, D9's 18); the flow spec `e2e/d10-change-verification.spec.ts` (1440, 390, Daylight, a rerun, accepting with the KPI and view switch, the flag off) is written, not run: its mock build compiled and then failed the typecheck on J5's `sso-mock-state.ts` (since being fixed by its builder).
- The chart uses the kit's new `markers` part; the KPI choice is a `FilterSelect`. The legend has no "The change" swatch (the kit legend has no marker key); the marker carries its label. The Not enough data state is an outline pill and a line, not the kit's `NotEnoughData` card.
- Open: `ChangeDetailBody` is a long function (the rule check passes it); no D10 keys in `dev.json` (variants read through `changes/mocks/variants.ts`); the ticks helper is copied from D5; confidence is computed by code, accept records who and when only, a rerun keeps the windows (Q1, Q2, Q5 a); a cancelled D9 row opens as a waiting change; the K13 link passes `?change=`.
- Copy by the builder: "Show fewer", "Change reference" with "— None given", the link reason "You don't have access to this in {workspace}.", the aria-labels "Open the before session" and "Open the after session".

## MapPanel (W100)

- 8 unit tests and 3 geometry tests pass; lint and rule checks clean on 19 files. `components/data-viz/map-panel.tsx` and its parts: sectors (a null azimuth draws a circle), numbered points, a track, `form: "network" | "session"` (session draws sectors neutral); buttons (zoom, pan, fit), arrow keys with + and −, a live region, an eased camera (jumps under reduced motion), no WebGL and tile failure states, a local style with no tiles by default. MapLibre loads through `createChunk` and `useChunk` only in `map-canvas.tsx`.
- Not verified, for the final round: that `maplibre-gl.css` stays out of the first-load CSS and maplibre out of every route's first load (the budget run); no browser look. No gallery entry.
- Open: the sector length (450 m), circle radius (160 m) and fit padding are constants in `map-geometry.ts` (D6-Q3, proposed); the fit button uses the map-pin glyph; the map's height is set by the caller (`className`; no token); a tile style needs a CSP entry later (06 §16). Test doubles: `map-double.ts`.

## J17 (W99)

- 14 unit tests pass; the flow spec is written, not run (the mock build failed three times on other builders' files).
- `self_hosted` is `installOnly` in `config/flags.ts`, so it is off in every mock session, contrary to the brief's "flags are on in development". The builder added a `selfHosted` session shape (`lib/session/mocks/build-me.ts`, `variant-catalog.ts`) and `meFixtures.orgAdminSelfHosted` and `orgAdminSaas`; pick the session variant "selfHosted" to see J17. The same applies to J18 and J19 (`plans_and_licence`) if they are install-only.
- Open: a 429 shows the shared cause line, not the toast the spec names; no tooltip on the zone line (P59); the installed row's Released cell reads "Not given"; copy by the builder: "Couldn't show this part", "Not given", "Update check: {date} at {time} ({zone})".

## D12 (W93)

- 11 unit tests pass; the flow spec is written, not run. The Kind filter is a `FilterSelect`; the add panel uses the kit `Dropzone` and `Progress`; added `knowledge` to `data-source.ts` and `kind` to D12's address keys.
- Open: the mock service imports `createMockIdempotency` from `@/lib/mock/mock-idempotency` (`@/lib/mock` does not export it); skeleton rows 48, not the spec's 56 (no token); "Add a document" is enabled by `useCan("knowledge.manage")`, with the reason from the page's `withheld_actions` or the fallback "Needs the Workspace admin role."; a new document's index state stays "Indexing" in the mock (no indexing event).
- Copy by the builder: the form labels and help, "Hide where it was cited", "Needs a role that can read issues.", "Showing {count} documents".

## G3 (W92)

- 16 unit tests pass (137 in `features/reports`); the flow spec is written, not run. The cells KPI choice is a `FilterSelect`, not the spec's SegmentedControl (3.6c). E7 already carries the `compliance_packs` flag for pack rows, so `features/approvals` is untouched.
- **O7 has no `compliance_pack` subject:** `REJECT_SUBJECTS` and `reject.json` lack it, so G3 opens O7 with the report subject and reasons, and the title reads "Reject the report". Adding the subject touches `lib/approvals` and `messages/en/reject.json`.
- Open: "Show more packs" shows only when the API returns a next cursor (the fixture never does); the builder used `node -e` and `sed` for two edits against the brief; the Daylight check and 1920 to 768 widths were not done.
- Copy by the builder: the "Not chosen yet" approver line, "Nothing", "Keep it under 4,000 characters.", "Couldn't load more packs", "Figures are checked against the pack's rows when you save.", the toast and announcement lines.

## D2 with O15 and O16 (W82)

- 35 unit tests and 7 flow tests (1440 and 390, the flag off, the address, j/k/o keys, the preview, phone cards, axe) pass; the mock build passed; 126 files, 0 rule problems.
- D6 mounts them from its route: O15 as `<IssueFilters workspaceId page="network" day={mapDay} words={filtersWords} ignored={page.ignored_filters} />` in its controls row (writes its own address; `readFiltersWords()` gives the words); O16 as `<IssuePreview workspaceId words={previewWords} />` in the route, opened by `?issue=` (`readIssuePreviewWords()`).
- Per 3.6c, O15's chips became labelled dropdowns (`FilterSelect`, `FilterMultiSelect`), the component is `IssueFilters` (was `IssueFilterChips`), and the drawer stays as O15's panel behind "Add filter".
- Shared: `i18n/messages.ts` now merges `messages/en/worklist/` with `worklist.json` (one overwrote the other); `dev.json` gets 22 labels; the worklist's address keys gain `band`, `kpi`, `cause`.
- Open: pinned columns not built (kit proposal not approved: the table scrolls in its frame); the `d` key and "Sort by {column}" names not built (the kit's sort button takes only its text); O16 is 360 wide (O16-Q1 b); a bulk action on an episode row sends `episode_ids` and counts as one in the mock; links to data health, data sources and the report are not capability-gated, the empty state's "Open the report" is; group options are one flat list (the kit Select has no headings); search uses an existing 240 px width; D2-Q1 and D2-Q4 left to the API; D2-Q2 and Q3 ("Add to report", "Download as Excel") left out. A D4 note-tick test failed once in a folder run (`updateNote` called twice) and was not rechecked.
- Copy by the builder: "Any", "Issue unassigned", "Unassigned/Dismissed {done} of {total}.", "Stopped watching {count} issues", "Couldn't open the filters.", "Couldn't open the preview.", "Couldn't load the KPIs.", "No KPIs yet.", "This is the latest analysed day.", "Analysed days".

## J16 (W96)

- 13 unit tests and 6 flow tests pass (1440 and 390, the flag off, revoke through O13, phone cards, axe in both themes). The code shows once in a dialog (outside click does not close it); it lives only in the writes hook's state; closing by the button, Escape or X clears it (tested); a replayed key answers null and the page says "That code was already shown once. Issue a new code."
- Revoke goes through O13's long form with the owner's name as the typed value (J16-Q4 a). Sample fixture: four field engineers and a never-seen phone.
- Open: the `designedShell` session variant turns the `field` flag off (K13 and K14 hit the same); no Daylight look; J16-Q1 (code lifetime) and Proposed 5 (a code is never replayed) for the security review.
- Copy by the builder: "Give this code to {owner}", "Unused, it stops working on {day} · {time}.", the close label, "No one holds the field engineer role in this workspace yet.", "Couldn't load the field engineers.", "That device was already revoked.", "Showing {count} devices".

## J15 (W95)

- 11 unit tests and 7 flow tests pass (axe, keys as cards on a phone, the key shown once, O13 revoke with focus back to Revoke, Test, the flag off). The key's value never enters a store: `createApiKey` returns it once, the page's state holds it, the dialog unmounts on close; a replay gets null (tested).
- The new key shows in a dialog (the brief), where the spec says Banner. J15-Q1 Teams and Slack only; Q3 scopes from the API with `max_expiry_days` (365); Q4 no key tail or last use; Q5 no Disconnect; Q6 no cases note.
- Open: three `.http` files and two interface files were made with heredocs against the brief; both connection cards share one read; the keys card hides when its read answers 403. No screenshots or Daylight look.
- Copy by the builder: the attention banner on a row, the toast causes, "That isn't the key's name.", "Type the key's name to turn on Revoke key.", "Keep the name under 120 characters.", "Keep the name under 100 characters.", "Choose a date within {days} days."

## H1 (W101)

- 8 unit tests and 6 flow tests pass (1440 and 390, the table view in the address, the Team workload link, partial data, a failing card on a phone, the flag off). Five `StatCard` cards, each in its own `SectionBoundary`; the route composes D1's `TopIssuesCard` and `WaitingForYouCard`.
- The data source is `managerPages`, not `manager` (the lint rule bans the literal role name in app code); H2 and H3 use `MANAGER_SOURCE` from `features/manager/mocks/manager-overview-subscribe.ts`.
- Open: the side card's title reads "Waiting for you" (D1's card), not the spec's "What waits for you", and D1's card has no "Open compliance packs" link; Critical and Major cards take a severity pill and edge when their count is above 0; approve capabilities are derived in `lib/decide-capabilities.ts` (features cannot import `approvals`); criteria 4, 5, 6 and 11 belong to D1's cards and were not re-tested; criteria 12 and 13 (the six widths, an axe run) and the Daylight look not done; the builder used `python3` and `sed` for a few edits against the brief.
- Copy by the builder: "Couldn't load the manager overview", "Trend over {n} days".

## J5 (W94)

- 14 unit tests and 9 flow tests pass (1440 and 390, the flag off, axe). The secret is write-only: a saved secret shows "Secret saved" with "Replace" and is never in the page or the draft ("J5 never shows a secret after a save", tested). Save answers the 403 `MfaRequired` with the shared fresh-check banner and the 409 "Test these settings before you turn company sign-in on."; the mock enforces the real not-tested rule.
- Open: domains are one comma-separated input with a tag per domain (a chip input needs approval); each mapping has a Workspace select (the contract and J5-Q2 a); the saved-secret field is Replace-only with no cancel; a 412 shows a banner and the typed values stay, with no Reload button; the mock keeps the typed secret in memory for idempotency replays only (for the security review); no screenshot or Daylight look; the builder ran one `node -e`.
- Copy by the builder: the fresh-check line, "Choose a workspace.", the "Workspace" and "Actions" headers, the domains placeholder, the secret-kept line, row labels such as "Directory group, row 2", "Last test failed · …", "Test failed. {cause}".

## K13 (W97)

- 24 unit tests pass in five files; the flow spec `e2e/k13-field-visits.spec.ts` (port 3841) is written, not run: the shared mock build failed three times on other builders' files (K14's session page chunk, H3, D8). No screenshots.
- Kit change: `allowFuture` on `DayFilter` (the spec's proposal). Filters are labelled dropdowns.
- The contract has no signal for "no field visits ever": "No field visits yet" shows for an empty, unfiltered today; any other empty day shows "No visits on {day}"; `visitsEmptyDay` was dropped. A field engineer is recognised by `field_sessions.record`; the Engineer select shows only with `members.read`. "Show more" is one footer on the last card (the contract's per-card `person` paging unused). State pills use existing glyphs (the kit lacks `user-round-x` and `user-round-check`). The Tests column does not fold at 1024 (the table scrolls in its frame). "Open session" is hidden, not withheld with a reason, without `field_sessions.read`. The form's open and close motion, O4's help text and live reload are not built (backlog). The mock zone is fixed at Asia/Riyadh. A K13 cell picker is built in the feature (D9's is feature-private).
- Copy by the builder: the session list and button labels, "Choose the day, now {day}", the cell picker's search strings. The builder used heredocs and `node -e` against the brief.

## J19 (W103)

- 13 unit tests pass in three files (criteria 1 to 10); the flow spec `e2e/j19-licence.spec.ts` (1440 and 390, axe, install, refusal, grace banner, flag off) is written, not run (the mock build failed three times on other builders' files). No Daylight look.
- `plans_and_licence` is on in V1 and not install-only, so no session shape was needed (the flag-off case uses release MVP).
- The kit `Dropzone` has no disabled state: without the right to upload, the page draws the same dashed box with "Choose file" as a disabled `ActionButton` and the reason "Ask an organisation admin." The zone is a native `title` on each date, not a Tooltip on the page line. The unsaved-changes guard for a chosen file (§9) is not built (J19-Q4 a). The upload right comes from `allowed_actions`; "See cell usage" is enabled by `usage.read` and links to J18.
- Copy by the builder: the zone note, "Read-only from {date}", "{size} MB", the status lines "{name} ready/removed", the loading text. The builder used a `node -e` wait and a pipe against the brief.

## H3 (W106)

- 17 unit tests and 4 flow tests pass (1440 and 390, one flag-off case); 48 files, 0 rule problems. Four stat cards, Emails by type, Replies, Reports and Data health (a chart or table switch, the chart in its own chunk); each part fails alone with its own Retry. The period is a `FilterSelect` in the page header (`?period=`, left out for 14 days; `?view=table`).
- A failed period change shows the alert toast, resets the control and keeps the old figures. The store also refreshes on `approval.requested`, `approval.decided`, `report.ready`, `report.sent` and `reset` (the contract; the spec said `reset` only); the spec's refetch on focus is not built.
- Open: "Open data health" on a chart point is plain text (the contract's `DayScore` has no load ID); only the partial banner links to E4. "Open emails" links unfiltered (H3-Q3); the email type words are in H3's own file (H3-Q4 open: F1's shared list does not exist). A missing score uses `not_scored_yet` with the text "No data arrived". O4's help text not added. The dimmed state uses `opacity-(--opacity-disabled)`, the only opacity token. No screenshots.
- Copy by the builder: "Couldn't load the last 30 days. Showing the last period.", "None late", "{n} of {total}", "{count} emails · {own} on their own · {approved} approved", names such as "Analysis request, 46 emails", the chart label "Data health, 0 to 100, {from} to {to}, latest {latest}".

## H2 (W104)

- 18 unit tests (three runs in a row green) and 7 flow tests pass (1440 and 390, a reassign on both widths, the address, partial, empty, the flag off). The sort is a `FilterSelect` (`?sort=`, 12 values from the contract), so the column headers are plain, with no `aria-sort`; the live region says "Sorted by {option}". A person's queue opens under their row (`?person=`, one at a time, Escape closes); reassign sends the contract PATCH with `triage.version` as If-Match.
- H2-Q1 (open): no preset holds both `manager_views.read` and `issues.triage`, so the reassign flow cannot be reached by role: the manager preset sees View only because the mock withholds `reassign`. The builder added the variant `workloadManagerReassigns` (option a: the API lets a Manager reassign) to exercise it. H2-Q2 and Q5 still open.
- Open: the row-level "Reassign" button opens the person's queue (the reassign happens on a queue row); the partial banner's day is derived as the day before `checked_at` (no `day` field); reassign has its own service pair in `manager` (switch to D2's if it is exported later); the panel height and fade motion and the tooltip on truncated names are not built. No screenshots or Daylight look.
- Copy by the builder: the sort option labels, the phone card lines, "Reassign issues of {name}", "Open issues for {name}", "Nothing is waiting for this person.", "People list".

## Lead's fixes at this point

- `config/data-source.test.ts`: the live-build alias list gains the field and knowledge sources (it failed since J16 and D12 added them).
- `messages/en/dev.json`: 44 switcher labels for G3, J17, J9 and D10, whose builders had not added them.

## J18 (W102)

- 19 unit tests (three files, criteria 1 to 11) and 5 flow tests pass (1440 and 390, axe, a plan change, no card field, the flag off); build `j18` returned 0 and its screenshots look right. 70 files, 0 rule problems. `plans_and_licence` is on in V1 for the mock organisation admin, so no session shape was added.
- The page has no card field: "Update card" and a change that needs payment call `leaveForProvider` (http or https only) to the provider's hosted page. The mock hosted pages are fixed `https://pay.example/...` addresses; the return (`?payment=updated`, `?payment=cancelled`) is tested by putting it in the address.
- Open: only the flow spec checks the widths (1440 and 390, no Daylight look); the 1024 menu disclosure is not tested; criteria 12 and 13 not done; the table does not fold "Reports" and "Model tokens" at 1024 to 1279; the guard is active while a plan is chosen but the panel does not keep the chosen plan across navigation inside the page. No `StatCard` (the spec has no stat cards). The partial banner names the day after `counted_to`; the billing period's last day is computed in the last workspace's zone.
- Copy by the builder: "Confirm change" before a plan is chosen, "No card on file", "Not renewing", "No list price", "No usage counted yet" with "Usage appears after the first nightly count.", "Not counted", "Not counted yet", "{n} cells", "No limit"; the download button is named "Download {invoice number}".

## K14 (W98)

- 18 unit tests (two files) and 10 flow tests pass (1440 and 390, the flag off, axe in both themes); the mock build passed on the first try. The route, header and upload pill, the map card with the Map or Table switch (`?view=`), the NSA banner, results by point or by test, the change validation card, About, the arriving and nothing-yet states; the download goes through `lib/files`. A field engineer opening another engineer's session gets A8. Tile failure and no WebGL are covered through the map double in unit tests.
- **MapLibre cannot draw in the built app:** `lib/security/content-security-policy.ts` has `worker-src 'self'`, which blocks MapLibre's blob worker; D6 is affected too. The lead did not loosen the policy: W100 is asked to use MapLibre's CSP build with its worker served from our own origin (an asset under `/_next/static`).
- `networkidle` never settles on a page showing the map (cause not found), so K14's flow spec waits for `main` instead of `frame-kit`'s `openFrame`.
- A map failure does not switch the view to the table: `MapPanel` had no failure callback; W100 adds an optional `onFailure(kind)`, and K14 and D6 can then switch to the table.
- Open: no map-height token (`aspect-4/3`, `aspect-square` on phones); no faker and no xlsx library, so the mock download is a small stand-in file with the `.xlsx` name and type that Excel would not open; the verdict pill is K14's own `session-verdict-pill.tsx` (P39 not done); a missing value uses `title` plus hidden text, as J16; the not-enough-data note is plain text; "K14 loads the map library on demand" only checks the home page loads no map chunk, and no flow test covers the map view's controls (no WebGL in the headless browser); fixture times follow K13's rows; the after session has the ID `019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e06` and D10's own session IDs (`019a8e60-…`) return 404 on K14.
- **Needs the user:** `e2e/k14-debug.spec.ts` is an emptied debug file the builder could not delete.
- Copy by the builder: "Couldn't load the readings.", the "Open session" and "Open the change" denial reasons, "Nothing to draw…". The builder used `sed` and `node -e` twice against the brief.

## MapPanel follow-up (W100)

- MapLibre 6.19.0 ships no CSP build (the v5 to v6 migration guide says it is no longer needed); the documented way is to self-host the worker with `setWorkerUrl`, which needs no `blob:`. `use-map-instance.ts` calls `setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString())` once before the first map; the mock build emitted the worker as `/_next/static/media/maplibre-gl-worker.<hash>.mjs`, same-origin, so `worker-src 'self'` allows it. The CSP file is unchanged. **Not yet checked in a browser:** the final round loads a built map page and confirms the worker request succeeds and the tile-failure notice is gone.
- Added `onFailure?: (kind: "tiles" | "webgl" | "chunk") => void` to `MapPanel`, called once each time the failure kind changes (two unit tests: "tiles" and "webgl"; "chunk" has none); K14 and D6 pass it to switch to the table. `map-double.ts` fakes `setWorkerUrl`. The geometry tests were not re-run after the change.

## D6 (W105)

- 14 unit tests (60 in `features/network`) and 8 flow tests pass (1440 and 390, axe in both themes over the heatmap, table and map views). Views, group, band, severity, KPI, cause, period and `issue` are in the address; O15 mounts in the controls row and O16 in the route; "webgl" or "chunk" failures switch to `?view=table` ("Showing the table"), "tiles" keeps the map with its notice.
- `_parts/network-health-screen.tsx` beside the route (O15 needs the page's day and ignored filters, which a server route cannot pass as a function), as in `analyses/[runId]/_parts`.
- Open: Q9 groups are D1's six (North to Airport), not D8's "North cluster"; the heatmap grid is the feature's own (the kit `Heatmap` wraps everything in one `role="img"`, so it cannot hold clickable names), reusing the kit's classes and legend, so `components/data-viz/heatmap.tsx` now exports `dayClasses` and `legendItems`; rows 24 high for the target size; square tooltips use the native `title`; the map draws cell sectors only (no site markers in `MapPanel`; a site's state shows in the list); the map height is `aspect-4/3` (square on phones), Q3 open; the tile style is a constant `/tiles/style.json` in the http twin (the contract has no tiles endpoint, Q5); the `style` prop is passed by object spread (the lint rule flags any JSX prop named `style`); criterion 11 (MapLibre loads only with the map view) has no flow test; the builder used one python heredoc and a few `sed` against the brief.

## The final round (3 Dec 2026) and where the batch stands

All 23 pieces and the shared map component are built; the contract is complete (parts A, B and C); the short security review is saved (`security-review.md`: 0 failures, 6 warnings, 5 notes). The user paused the batch here ("stop for now"). Nothing is committed.

Final round (`apps/web/.next-agents/lead-pw/final38.sh`, logs `t-*.log` in that folder):
- Pass: typecheck, lint, the mock build, the rule checks (7914 files), the live build, the contract tests (143), the emails (510), and the browser run's 283 passed.
- **Unit: 3268 of 3269 pass.** The one failure: `episode-page.test.tsx` "D3 switches the chart's KPI and shows it as a table" finds "24 Mbps" twice (the headline and the table cell); the test needs a more specific query.
- **Browser: 16 failed**, on specs that had not run on a passing build before: D10 "runs the comparison again"; D12 "opens a citation" and "keeps the search in the address"; D3 accessibility at 1440 and 390 and "switches the KPI and shows the table view, 1440"; D9 "keeps a half-typed change" and the accessibility check; J18 "changes the plan and shows the waiting change"; J19 "installs a licence and shows a refusal at 390"; K13 "at 1440 and 390" and its accessibility check; and four routes tests (episodes, cells, changes/[changeId], field-sessions: the `BUILT` headings in `e2e/routes.spec.ts` need these pages' own titles).
- **Budget fails on 44 routes.** The cause is shared: the redesign's globe loads a script of about 9 KB on every page (the budget counts every script until the network is quiet), so even long-built pages crossed 300 KB (Profile 300.5, Roles 300.6) and sign-in is 311.6 of 305 (was 302.4 before the redesign; ADR 0023 noted the gate had not been rerun). Separately, the new routes are over 300 KB on data pages: `network-health` is 396.8 KB (far over: its chunk needs trimming, likely the overlays or the heatmap pulling the worklist feature in), `ask` 303.4 and `episodes` 302.3. The new routes are not yet in `scripts/checks/data-routes.json` (360 KB for pages with data, P169 and P175).

Still to do, in this order:
1. **The user's two decisions** (the question was interrupted): (a) the budget: load the globe when idle (recommended), raise the limits by 10 KB, or shrink the coastlines; (b) security review S3: whether creating an integration key and connecting an integration need the 10-minute fresh two-step check (recommended yes).
2. **The security fixes:** S1 (J15's replayed create must say "revoke it and create another"), S2 (a typed secret must not stay in the store's request key: use a fingerprint), S5 (D11 and D12 text through `displayName`), S6 (K13's link to J9 gated by `sites_and_cells`), S7, S8, S10, and the contract wording S4 and S11; S9 is an open question.
3. **Fix the 16 browser failures and D3's unit test**, and trim `network-health`; add the new data routes to `data-routes.json` as 3.4 did for the email routes.
4. **Recheck only what changed**, then a short design look at the new pages in both themes, then the report (`reviews/3.8/report.md`), ADR 0025 and the decisions list (02c §20 or the next section after 02c §19; P-numbers continue after P260), PROGRESS and the traceability matrix, and the "Built in batch 3.8" notes on the 23 specs.
- Needs the user (deletions): `e2e/k14-debug.spec.ts`, an emptied debug file.

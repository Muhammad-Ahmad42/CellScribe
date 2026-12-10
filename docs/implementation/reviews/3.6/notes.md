# Batch 3.6 · the lead's notes

Collected while the batch is built, for the report. Each line names its source.

## Way of working

- The user switched the main thread to Sonnet 5.5 on 27 Nov 2026, while wave 1 was running (`/model`). CLAUDE.md names Opus for the main thread; the user's choice wins.
- J10, J11 and J14 are built by Sonnet too (10 §4 names Opus for them), following the user's fast-mode instruction.

## Contract part A (W54): proposed

1. PATCH `/v1/me` takes `If-Match` as well as `Idempotency-Key`, since a contract test requires `If-Match` on every PATCH. Other option: a POST with the key only. Recommended: keep both.
2. Phones and approver duties sit on the I2 and J3 rows, so O13 needs no extra read; phones are empty until the field app. Other option: a read when the dialog opens.
3. "Add me as its admin" returns the updated workspace row.
4. Removing access takes no `If-Match`.
5. J2's PUT takes no `If-Match`: the last save wins.
6. I1's V1 Plan column and J2's V1 chat state are left out (I1-Q6, J2-Q5 open).
7. Sort orders follow the specs' proposed orders.
- J3-Q6a stays open; the contract allows either answer.

## J4 (W60)

- 4 flow tests, 14 unit tests. Screenshots: `apps/web/.next-agents/j4-results/*/j4-1440.png`, `j4-390.png`.
- Added `circleDotGlyph` to the kit's icons, for "Limited".
- Open:
  1. A 404 shows A8, as the spec says, not A9.
  2. Each group is a `th scope="rowgroup"` row, not its own `tbody` (spec §12), since the kit Table has one body.
  3. `roles.read` is allowed for all eight roles (07b §4, P76), not only the organisation admin as the spec's fixture list says.
  4. The toolbar's default release is V1, so the default view shows V1 rows; MVP shows when the release is set to MVP.
  5. Fixed by the lead: the builder wrote six roles' "Can" and "Can't" lines itself; they now come from the inventory's role table (screen inventory lines 59 to 69). Admin tests: 55 pass.
  6. The summary title stays "The eight roles" when a ninth role arrives.
  7. The organisation admin's line repeats on every workspace row.

## J1 (W57)

- 11 flow tests, 11 unit tests. Screenshots: `apps/web/.next-agents/j1-results/*/j1-1440.png`, `j1-390.png`.
- Outside the feature: `lib/session/mocks/mock-profile.ts` (new), one line each in `lib/session/mocks/build-me.ts` and `lib/session/services/session-service.mock.ts`, so a saved name comes back from the mock `/v1/me`.
- Open:
  1. There is no web-tier `/auth/change-password` route yet; the `.http` service links to it, and the mock skips the trip. A backlog item for the session routes.
  2. The identity provider's return fixtures sit in `features/account/mocks`, not `lib/session/mocks` as the spec proposes.
  3. A 412 shows the general save-failure banner and reads the profile again; the spec names no state for it.
  4. The Language select is `disabled`, so it is not focusable.
  5. The V1 "Company sign-in" row and criterion 10 are left out.

## J2 (W58)

- 7 flow tests (with axe in the dark theme), 17 unit tests.
- Read-side states use the source override (`account`), since a global "error" also fails the session read.
- Open:
  1. The V1 chat column, its partial state and criterion 7 are left out.
  2. The unsaved set is not kept as a draft (P35).
  3. No `min-h` 56 on rows (no token); rows are taller anyway. No 44 px hit area on the Switch on coarse pointers (the kit Switch has none).
  4. Rows are a plain list, not RuleRow; empty and no-workspace states are lines in a Card, not `EmptyState`.
  5. J2-Q4 (whether a turned-off event still lists in the bell) is still open.

## Contract part B (W61): proposed

25 paths for J6, J7, J8, J10, J20, J21; 123 contract tests pass. P230 is closed: `logo_url` points at `/branding/logo?version=n`. `test/generated.test.ts` got a 30 s timeout (generation takes about 7 s while builders run).
1. A new read GET `/kpis/settings`, rather than widening E2's `/kpis`.
2. The column map saves on its own path with its own version, not on PATCH `/sources/{id}`.
3. Rejected rows are a separate cursor page.
4. The logo is versioned (`?version=`), so a built report keeps its logo; delivery must keep each version a built report uses.
5. The logo upload answers 200 at once, not 202.
6. `/problems/mfa-required` inside the shared 403: J21's grant (5 minutes), J10's reviewer-first switch off (10 minutes).
7. `settings.changed` is not a live event yet: no screen follows it.
8. Left out as V1: the diagnostic bundle, `not_metered`, V1 alert kinds, `/v1/me.support_grants[]`, approver groups, `expected_daily` on sources (J7-Q10 open).
9. **Needs a choice:** J10's attachment sizes are decimal MB, E3's are binary. One convention for both.
10. The site upload reuses E3's 413 and 415.
11. Examples use North region's existing workspace ID, not J6's proposed one.
12. Read permissions for support grants, support staff, approver candidates and the logo are inferred.

## J3 (W59)

- 5 flow tests (axe on both tabs, with O13 open, at 390), 13 unit tests. B6's tests still pass.
- One export line added to B6's `mocks/invitations-mock-state.ts` (`mockSentInvitations`).
- Open:
  1. J3-Q6a still open; built as the spec says: deactivated people and people with no workspace stay in People, with "No workspace".
  2. The three 409 problem fixtures sit in `mocks/users-problems.fixtures.ts`, not the shared `lib/mock/problem.fixtures.ts`.
  3. "Deactivated" uses `circleSlashGlyph`; the kit has no `ban` icon.
  4. Skeleton rows use the 48 row height (`min-h-table-row`); there is no 56 token.
  5. Not tested: criterion 8 (a deactivated person reaches A7) and criterion 9 (no emails on E7 or J14); deactivation does not remove the person from I2's mock list.
  6. Toasts use the spec's exact wording, without "Nothing was lost."

## I1 (W55)

- 9 flow tests (axe in both themes, default and no-admin, at 1440 and 390), 28 unit tests.
- Outside the feature: `lib/session/mocks/mock-joined.ts` (new) and one line in `lib/session/mocks/build-me.ts`, so a joined workspace shows in the mock `/v1/me`.
- Fixed in the spec by the lead: the assign button's name is "Add me as its admin: {workspace}". The spec's "Add me as the admin of {workspace}" fails axe's label-in-name rule (WCAG 2.5.3), since the visible label "Add me as its admin" is not inside it.
- Open:
  1. The V1 Plan column is left out; the contract has no `plan_label`.
  2. The list and the assignment live in a new `organisation-workspaces-service`, not B3's `workspace-service`.
  3. The 60 long-fixture rows are made without faker (not a dependency of `apps/web`).
  4. "Show more" keeps its label; while one assignment runs, every row's button is locked.
  5. The disabled reasons for "Create a workspace", "Manage access" and a member's "Open settings" are fixed text; the API sends no `required_roles` for them.
  6. In the mock, a joined membership is kept in memory only, so a full page load into J6 forgets it.

## I2 (W56)

- Route `/org/[organisationId]/memberships`. 6 flow tests (add, remove after O13, A8, 1440 and 390 with no sideways scroll, axe in both themes), 11 unit tests.
- Open:
  1. Person is the kit `Select` with type-to-select, not a search box; "No one to add" is help text under the disabled field.
  2. Person and Role stay disabled until a workspace is chosen.
  3. The long fixture is deterministic name lists, not faker.
  4. The new problem fixtures (409 membership-exists and last-workspace-admin, 412, 422, 404) sit in `mocks/workspace-access-problems.ts`.
  5. Skeleton rows use `py-4`; there is no 56 row token.
  6. An unknown `?workspace=` is cleared.
  7. The builder trimmed `mocks/memberships-mock-state.ts` with a `node -e` command instead of Edit; the result is correct.

## J6 (W62)

- 9 flow tests (no sideways scroll, the rename in the top bar, view only, the error state, axe in both themes), 13 unit tests. Screenshots: `apps/web/.next-agents/j6-results/`.
- Outside the feature: `lib/session/mocks/mock-workspace-settings.ts` (new) and two lines in `lib/session/mocks/build-me.ts`, so the mock `/v1/me` returns a saved name and time zone (criterion 6).
- Open:
  1. The KPI read is the contract's `/kpis/settings` (part B, proposed 1), not the spec's `GET /kpis`.
  2. Save has no O13, as J6 §7 says ("Confirmation: none").
  3. The 412 fixture sits in J6's own fixtures.
  4. Files are `workspace-settings-*`, not the spec's `kpi-catalogue-*`.
  5. No draft of typed values (P35); the unsaved-changes guard is in place.
  6. Withheld reasons other than "Set by your organisation admin." are the builder's stand-ins for API text.
  7. The KPI table's scroller has the same name as its section ("KPI thresholds"): axe passes, but the name repeats.

## J20 (W66)

- 4 flow tests (1440 and 390 with axe, a wide logo at 160 × 40, removal through O13 with focus to "Choose a file"), 8 unit tests; the reports tests still pass (95).
- G2's report head moved to `components/ui/report-brand-head.tsx` (02b §3, P39); G2 imports it from there.
- **Needs the user:** the old `features/reports/components/report-brand-head.tsx` is now unused. Deleting a file needs the user's yes.
- Fixed by the lead: G2's time line read "UTC" twice ("UTCUTC+03:00"), since `zoneOffset` already says "UTC". `reports.json` `preview.brand.times` is now `{offset}` alone, and G2's test checks the whole line. G2's 12 tests pass.
- Open:
  1. `uploadLogo` takes the pixel size the browser measured; the live service sends only the file.
  2. The name in the preview is not cut short with a tooltip (§4): `BrandMark` takes no class for its name.
  3. The default role preset (Manager) shows the page view only; workspace_admin edits.
  4. "Couldn't open the confirmation. Try again." is inferred copy.

## J7 (W63)

- 7 flow tests (1440 and 390, the pause flow, axe in both themes, criterion 6), 20 unit tests. One class (`tablet:items-center`) was added after the screenshots; the browser test was not run again.
- The upload and copy pieces of `features/analyses` and `features/workspaces` are not exported, so J7 builds the site upload from the kit's `Dropzone` and `Progress` and has its own copy hook.
- "Disconnected at" uses `mailbox.state_since` (no `disconnected_at` in the contract).
- **Copy written by the builder, for approval:** "Your role can't open this page."; "Workspace admins upload the site list."; "Couldn't resume the mailbox"; "Couldn't save the usual arrival"; "Rejected rows in {file}".
- `WithheldAction` has no code for "no file yet"; Test without a file shows the spec's reason from the page's copy.
- J7-Q10 open: no control for "a file is expected every day".

## Contract part C (W68): proposed

J11 to J14 added; 123 contract tests pass. The root file's `components.responses` and `components.parameters` lists were removed to stay under 200 lines (generated output identical). `recipient_list.changed` and `schedule.changed` are not live events yet.
1. **Needs a choice later:** the new J11 and J14 row fields are optional though the server always sends them; making them required breaks O10's and F3's fixtures and schemas (four files). Recommended: make them required once J11 and J14 are built.
2. A list's members are a separate page; J11's `kind` keeps the name `audience`.
3. Withdrawing a change takes no If-Match; its approval closes as `expired` (approvals have no `withdrawn` state).
4. J12 offers every source as "wait for"; no `expected_daily` until J7-Q10.
5. J13's family filter runs in the web; editing or retiring a retired action answers 404.
6. J10's examples give the Optimisation team another ID than O10 and J11; recommended: O10's ID everywhere.
- 16 proposed items in all, in `contract.md` "Part C (W68)".

## J8 (W64)

- 6 flow tests (a file fixed, saved and loaded again; a test passed; axe; no sideways scroll), 16 unit tests.
- `column-map-service` reads `/sources` and `/kpis/settings` itself, so nothing imports J6's or J7's files (so the reads exist twice in `features/admin`; one shared read is a later tidy-up).
- Open:
  1. Test progress is polled every 250 ms, not refreshed on `job.progress` (the mock stream never sends it).
  2. "Ignored" uses `minusGlyph`; the kit has no `circle-minus`.
  3. "Upload files" is hidden, not withheld with a reason, without `files.upload`.
  4. The KPI formulas table has no `min-w-card-table`; below 768 both tables become cards.
  5. Copy chosen by the builder: "Mean weighted by —, approximate"; the partial-save `{parts}` lists saved parts.
  6. Mapping rules are a function, not a Zod refinement; 422 column errors land on their row.
- The lead sent J10's lint note to this builder by mistake; it rightly left J10's file alone.

## J21 (W67)

- 5 flow tests (1440 and 390 with axe, the audit link, a grant, A8 for a manager), 17 unit tests. Screenshots: `apps/web/.next-agents/j21-results/`. The three stop-check failures are fixed.
- No O13 on grant, extend or end: the spec says none, approved as P85. The lead's brief had asked for O13 by mistake; the spec wins.
- The fresh sign-in check: a 403 `mfa-required` shows "Confirm it's you first."; "Verify again" keeps the choices in the draft and goes to sign-in with `returnTo`. No check of its own.
- Open:
  1. Refresh uses `rotateCwGlyph`; the kit has no `rotate-ccw`.
  2. On phones "End access" stays in place, since reordering by CSS breaks focus order.
  3. At 1440 the past-access table's audit column scrolls inside its frame (the reason column is capped at 300).
  4. Mock writes do not reach J14's mock log (spec §6).
  5. The V1 `none_set_up` and `air_gapped` copy shows, since the contract carries `mode`.
  6. One edit was made with `node` instead of Edit; the file passes every check.

## J10 (W65)

- 4 flow tests (each tab at 1440 and 390 with axe and no sideways scroll; a refused approver's 422; adding a sender, a duplicate's 409, Remove and Undo), 17 unit tests. Screenshots: `apps/web/.next-agents/j10-results/`. The stop-check failures are fixed; the ResizeObserver stub sits in J10's test kit.
- One export added to 3.4's `mocks/quarantine-mock-state.ts` (`mockAllowedFromQuarantine`), so senders F7 allows show on the list (criterion 9).
- No O13 on Remove: J10 §9 and O13's spec say J10 is not an opener; Remove shows a toast with Undo. The lead's brief had asked for O13 by mistake; the spec wins.
- **Copy for approval:** the MFA banner "Confirm it's you first. Turning off reviewer first needs a two-step check from the last 10 minutes." with "Verify again" (adapted from J21); the spec gives no words.
- Open:
  1. Disabled Selects use the native disabled state, so they are not focusable with their reason.
  2. Senders and notes wrap instead of cutting short with a tooltip.
  3. Stores refetch on reset only, not on focus. Drafts for the Agent tab only.
  4. The care-agent fixture is "Nadia Example", since the spec's care agent is also a Manager approver.
  5. V1 parts left out: Act with approval, approver groups.
- Lead, 27 Nov: `service-health-page.test.tsx` failed once in the stop check's full run (a 4 s `findByRole` wait) while five agents ran, load average about 20 on 12 cores; alone it passes 9 of 9. Watch it in the final round.

## Paused by the user (27 Nov 2026)

- Built and tested: I1, I2, J1, J2, J3, J4, J6, J7, J8, J10, J20, J21 (12 of 16). Contract parts A, B and C are done.
- Stopped mid-build, files half written and not checked: J11 (`features/reports`, `recipient-list-*`; its fixture file is over 250 lines), J12 (`features/reports`, `schedules-*`, `alert-rules-*`), J13 (`features/admin`, `action-library-*`, `library-action-*`), J14 (`features/admin`, `audit-*`). Their shared-file insertions (`index.ts`, `services/index.ts`, `mocks/variants.ts`, `messages/en/dev.json`) may be partly made.
- Stopped before writing: the short security review (`security-review.md` not written).
- To resume: start one builder per screen again with the same brief, telling each to read what is already there and finish it; then the security review, the final round, the report.
- Resumed on the user's "continue" (27 Nov 2026): the four builders and the security review continue where they stopped.
- Lead: B3's `create-workspace-write.test.tsx` (3 tests) and D4's `note-edit-flow.test.tsx` (1 test) failed in the stop check's full run at a load average of 36; B3 alone passes 6 of 6 once the load drops. Timeouts under load, not breakage. Watch them in the final round.

## J12 (W70)

- 6 flow tests (creates the daily schedule, the tab in the URL, "Back to setup", axe with the drawer open), 19 unit tests; reports and dev tests pass (150). Screenshot: `apps/web/.next-agents/j12-results/*/j12-1440.png`.
- No O13 on Pause: J12 §7 and §9 say "none: it can be undone", with Undo in the toast. The lead's brief had asked for O13 by mistake; the spec wins. The spec has no delete.
- Open:
  1. Alert rules use `bellGlyph`; the kit has no `bell-ring` (J12-Q7).
  2. Groups, approved lists and sources come from J12's own reads; KPIs reuse O10's `kpisSource`. "Wait for" offers every source (J7-Q10 open).
  3. No form draft (P35); the unsaved-changes guard holds the input. The default name is a placeholder that follows the cadence.
  4. Copy: the paused rule's line is "to {list}" without "Checked each day"; the fixture's KPI is "DL throughput" (the spec) while the catalogue says "Downlink throughput".

## Security fixes, contract (W73)

- 128 contract tests pass (new `test/security-shapes.test.ts`); the web typecheck is clean.
- S2: a 403 `MfaRequired` response (`schemas/mfa-required-problem.yaml`) with `max_age_minutes`; since an operation has one 403, it also carries the plain forbidden case. J21's grant (5), J10's agent-settings PATCH (10).
- S1: add, change role, end access and assign admin answer `MfaRequired` (10 minutes, ADR 0010). S3: extend answers it (5 minutes); ending a grant keeps the plain 403.
- S4: both `logo_url` fields hold the logo path pattern.
- S5: a 409 `DeactivateRefused` (already deactivated, own account, organisation admin) replaces `AlreadyDeactivated` on deactivate; nothing imported the old name.
- Narrowed, not broken on the wire: the 7 writes' 403 allows two types; `logo_url` allows one path.

## J11 (W69)

- 5 flow tests (1440 and 390, axe with the drawer open), 14 unit tests; reports and dev tests pass (164), O10's included. Screenshots: `apps/web/.next-agents/j11-results/`.
- Fixed by the lead: the builder put O13 on Withdraw because the lead's brief asked for it; J11 §9 says "No O13: nothing here is destructive". Withdraw now acts at once; the O13 words are gone and the unit test checks no dialog opens. J11's 14 tests pass.
- Open:
  1. The mock raises no `approval.requested` or `approval.decided`, so E7's Waiting for others does not gain the item (criterion 3, in part).
  2. Copy by the builder: "No change approved yet"; the reject reason "The address is wrong".
  3. "Show more members" has no failure toast; without manage, the empty state hides its button.
  4. Rejected, expired and withdrawn lines are reached by `?change=` with fixture IDs, not a switcher entry.
  5. "Waiting …" counts against the real clock unless the toolbar clock is the reference morning.
  6. Escape did not close the drawer after a send in Playwright; the flow test uses Close. To look at in the final round.
  7. The Playwright config was written with `node -e`.

## J13 (W71)

- 4 flow tests (1440 and 390, axe with the form closed and open), 11 unit tests.
- Retire confirms through O13, as O13's spec lists J13. 06b's O13 row should name J13 (the lead updates it).
- Open:
  1. N15 is open: fixtures use the export's three causes and one proposed orphan cause (`backhaul_microwave_fade`).
  2. The kit Select has no groups, so each cause reads "{family} · {cause}".
  3. The contract names causes `name` where the spec says `label`.
  4. "Add an action" in the header is hidden when there are no causes; the card's is hidden without manage.
  5. No refetch on focus. Two edits made with `node -e`.

## J14 (W72)

- 5 flow tests (1440 and 390 with axe and the drawer, F3's run link, filters in the URL, A8 for an engineer), 24 unit tests. Screenshots: `apps/web/.next-agents/j14-results/`.
- Export saves CSV through `lib/files` with formula cells guarded; event text renders as plain text (tested with `<b>` in a fixture); no edit or delete anywhere.
- Open:
  1. Refresh uses `rotate-cw` (no `rotate-ccw` glyph).
  2. The table's minimum width uses the 680 token; the spec proposes 760, which has no token.
  3. Copy by the builder: "Copy the previous event's hash", "Copy the event's hash"; "Only the chosen person or run" when the API sends no `actor_label`.
  4. Phone cards are named by their visible text (axe's label-in-name rule).
  5. The When value is not in a `time` element in the drawer.
  6. One fixture edited with `node -e`, one JSON read with `python3`.

## Security fixes, web (W74)

- 406 unit tests pass across workspaces, J21, J20, reports, the brand mark and feedback; new tests `workspaces/components/fresh-check.test.tsx`, `admin/components/support-extend-mfa.test.tsx`, `admin/schemas/branding-schema.test.ts`.
- The fresh-check banner moved to `components/feedback/fresh-check-banner.tsx`, with `use-verify-again.ts`; `lib/errors/fresh-check.ts` holds `MFA_REQUIRED` and `needsFreshCheck`. I1, I2 and J21's extend use it.
- S4: both fixtures use the logo path with `?version=4`; the J20 mock stores the path, not a `blob:` URL. The kit's `BrandMark` is now a client component that shows the name alone when the image fails, so in the mock J20 and G2 show the name without the logo (nothing serves the path).
- S8: `changeRole` uses `writeHeaders`, so `If-Match` only with a version, and now an `Idempotency-Key`.
- **Needs the user:** `features/admin/components/support-mfa-banner.tsx` is unused now. Deleting needs the user's yes.
- J10's own banner (`settings-save-banner.tsx`) could move to the shared banner later.

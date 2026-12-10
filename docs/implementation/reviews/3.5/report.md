# Batch 3.5 report · reports

**Approved by the user on 27 Nov 2026** ("Approve all"), with ADR 0021 and P229 to P234 as recommended.

Built on 27 Nov 2026, on the user's "go", in the same session as 3.4, in the fast mode the user asked for (`brief.md`): one Sonnet builder per screen, each testing at 1440 and 390, and one final round by the lead. It covers G1 Reports, G2 Report preview and O10 New report, plus the four small fixes carried from 3.4. The decisions are [ADR 0021](../../adr/0021-batch-3-5-reports.md) (accepted) and 02c §15. Nothing is committed.

## 1. What was done

- **Fixes carried from 3.4 (W50):**
  - P227's web side: F7's "Allow sender" confirms through O13 and is withheld when the sender's authentication failed.
  - F4's first row: the secondary line no longer wraps.
  - New tests: F1's "Act with approval" and F8's draft clearing.
- **The contract (W49):**
  - `GET reports` filters by kind, state and day, and carries the stale mark.
  - `POST reports` answers 202 with the report, schedule and job, or 422 with one of three codes.
  - New: `GET reports/{reportId}/sheets/{sheetId}` and `GET recipient-lists?purpose=reports`.
  - The report read gains its run, load, cells, branding and sheets.
  - Every change is additive, and the 123 contract tests pass.
- **G1 Reports (W51):** the list with filters in the address (`kind`, `state`, `day`), cursor paging over 76 fixture reports, every report state, the dash with its reason, the partial mark, the stale banner and the New report button.
- **G2 Report preview (W52):** sheet tabs in `?sheet=`, typed cells, "Show more rows", the brand header, O9 from "Export PDF" and O5 for figure sources. Approve and Reject are not on the page; it shows "Open approvals" instead (P232).
- **O10 New report (W53):** a drawer loaded through `useOpenedPart`, with React Hook Form, a draft and the unsaved-changes guard; the groups, KPIs and recipient lists come from their own services; five switcher variants.
- **The lead's final round:** three test fixes and two comment lines (§2).
- **Documents:** ADR 0021, P229 to P234, the README line, built notes in G1, G2 and O10, the traceability line and this report.

## 2. Evidence

The one final round (`apps/web/.next-agents/lead-pw/final35.sh`, logs `q-*.log` in that folder):

| Check | Result |
| --- | --- |
| Typecheck | Pass |
| Lint | Pass |
| Unit tests | 405 files, 2631 tests, all pass |
| Mock build | Pass |
| Browser specs (G1, G2, O10, F1, F4, F7, F8, O9, routes) | 268 passed, 3 failed, then fixed and rechecked (below) |
| Rule checks, whole repository | 5161 files, 2 problems, then fixed |
| Live build | 1981 modules, 0 problems |
| JavaScript budget | Every route within its limit |

The failures, each fixed and rechecked on its own, without another full round:
- **F7 "releases a held email" and O10 "creates a report at 390":** the toast's text is also in its live region, so the text matched two elements. The specs now pick the toast's own text (`exact: true`, `.first()`). Rechecked: pass.
- **The routes test for G2:** the test had no `reportId`, so G2 answered "Page not found". It now uses the fixture's ID and expects G2's own heading. Rechecked: all four report routes pass.
- **Two closing comments over 140 characters** (`reply-send.tsx`, `report-schema.ts`): shortened; the rule checks on those files pass.

F4's no-wrap row: F4's spec checks for no sideways scroll at every test width and at 320, and it passed.

Per screen: G1 has 4 browser tests and 12 unit tests; G2 has 2 browser tests and 12 unit tests; O10 has 5 browser tests and 5 unit tests.

## 3. Definition of done

Not every line holds, by the user's choice of fast mode:
- **Specs, states and tests:** each screen is built to its spec except G2's Approve and Reject (P232). Every state can be reached through the switcher. Typecheck, lint, unit and flow tests pass.
- **Rules:** the comment, size and token rules pass on every file.
- **Not done, by design:**
  - The breakpoints were tested at 1440 and 390 only, not all six.
  - Axe ran only where an older spec already runs it (F4, O9); the new screens have no axe spec.
  - There was no design or security review: reports hold no email HTML, sign-in or uploads.
- **Updated:** the specs, `PROGRESS.md` and the traceability matrix.

## 4. Decisions for you

All six are in 02c §15. Each has option (a) recommended:

| ID | Decision | Recommended |
| --- | --- | --- |
| P229 | A sheet page's items are named `data`, as on every other page, not G2's `rows` and `notes` | Keep `data` |
| P230 | `logo_url` points to a logo path the contract lacks | Add the path with the branding settings |
| P231 | V1 adds two report kinds, `compliance_pack` and `verification` | Record it as a planned V1 contract change |
| P232 | G2's Approve and Reject | "Open approvals" for now; add the buttons once a shared decision service exists (3.6 if it needs it) |
| P233 | O10 reads groups and KPIs through its own `catalogue-service` | Move both reads to one shared place in a later batch |
| P234 | G1's fixtures hold 76 reports; G1 §6 says 75 | Keep 76 and correct G1 §6 |

Also ADR 0021, proposed.

## 5. Problems found in the sources

- G1 §6 counts 75 reports, but its own ranges give 76 (P234).
- G2 §6 names the sheet items `rows` and `notes`, against the paging rule used everywhere else (P229).

## 6. Next step

Batch 3.6, workspaces, account and administration (MVP), on your "go", in the same fast mode:
- I1, I2, J1 to J4, J6 to J8, J10 to J14, J20 and J21, with O13.
- The plan sizes it at 2 to 3 days, its largest MVP batch.
- Roles and support grants call for a short security review (10 §4); the rest stays light.

## 7. Files

- **Contract:** `packages/contracts` (the reports paths and schemas, `recipient-lists`, the regenerated `generated/schema.ts`).
- **Reports feature:** `apps/web/src/features/reports/`, with:
  - `components/`: G1, G2 and the `new-report-*` parts;
  - `services/`: `reports-service`, `catalogue-service`, `recipient-lists-service` and their mocks;
  - `schemas/`: `report-schema.ts`, `report-sheet-schema.ts`;
  - `mocks/`: `report-list.fixtures.ts`, `new-report.fixtures.ts`, `new-report-mock.ts`, the test kits;
  - the stores, hooks and tests.
- **Routes:** `src/app/(app)/w/[workspaceId]/reports/page.tsx` and `reports/[reportId]/page.tsx`.
- **Messages and switcher:** `messages/en/reports.json` and `dev.json`, plus `variants.ts`.
- **Fixes from 3.4:** `held-allow.tsx`, `held-allow-dialog.tsx`, `held-access.ts`, `job-row.tsx`, and the F1 and F8 tests.
- **Browser specs:**
  - new: `g1-reports.spec.ts`, `g2-preview.spec.ts`, `o10-new-report.spec.ts`;
  - changed: `f7-quarantine.spec.ts` and `routes.spec.ts`.
- **Lead fixes:** `reply-send.tsx`, `report-schema.ts`.
- **Docs:**
  - new: `reviews/3.5/brief.md` and this report, and `adr/0021-batch-3-5-reports.md`;
  - changed: `02c` §15, `00-README.md`, `PROGRESS.md`, `12-traceability.md`, and the G1, G2 and O10 specs.

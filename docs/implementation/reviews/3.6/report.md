# Batch 3.6 report · workspaces, account and administration

**Approved by the user on 27 Nov 2026** ("Approve all"), with ADR 0022 and P235 to P242 as recommended.

Built on 27 Nov 2026, on the user's "go", in the same session as 3.5, in fast mode (`brief.md`). It was paused once by the user and resumed on "continue". It covers 16 MVP settings pages: I1, I2, J1 to J4, J6 to J8, J10 to J14, J20 and J21, with O13's new openers. The decisions are [ADR 0022](../../adr/0022-batch-3-6-administration.md) (accepted) and 02c §16. The builders' open points are in `notes.md`, the contract choices in `contract.md`, and the review in `security-review.md`. Nothing is committed.

## 1. What was done

- **The contract, in three parts (W54, W61, W68):** every read and write of the 16 pages, all additive. The contract tests grew from 123 to 128.
- **16 pages, one Sonnet builder each, in three waves:**
  - **Wave 1:** I1 Workspaces, I2 Workspace access, J1 Profile, J2 Notification preferences, J3 Users, J4 Roles and permissions.
  - **Wave 2:** J6 Workspace settings, J7 Data sources, J8 File formats and mapping, J10 Email agent settings, J20 Branding, J21 Service health and support.
  - **Wave 3:** J11 Recipient lists, J12 Schedules and alert rules, J13 Action library, J14 Audit log.
- **A short security review** of roles, support access and uploads: 1 failure, 4 warnings, 3 notes. The failure and the warnings are fixed in the contract (W73) and the web (W74); two notes went to the backlog (B78, B79).
- **The lead's fixes:**
  - J4: six roles' "Can" and "Can't" lines now come from the inventory's role table; the builder had written its own.
  - I1's spec: the assign button's name is now "Add me as its admin: {workspace}". The spec's name failed axe's label-in-name rule.
  - G2, from 3.5: its time line read "UTCUTC+03:00"; it now reads "UTC+03:00", and its test checks the whole line.
  - J11: Withdraw no longer asks for confirmation, as J11 §9 says. My brief had asked for one by mistake.
  - One J10 browser test matched its toast twice; it now matches the visible text exactly.
- **Shared pieces:**
  - G2's report head moved to `components/ui/report-brand-head.tsx`, and J20 previews with it.
  - The fresh-check banner moved to `components/feedback/fresh-check-banner.tsx`, used by I1, I2 and J21.
  - `BrandMark` shows the name alone when its image fails.
- **A build lock** (`.next-agents/lead-pw/builder-build.mjs`): builders' production builds ran one at a time.
- **Documents:** ADR 0022, P235 to P242, the README line, a "Built in batch 3.6" note on each of the 16 specs, the traceability section, backlog B78 and B79, and this report.

## 2. Evidence

The one final round (`apps/web/.next-agents/lead-pw/final36.sh`, logs `r-*.log` in that folder):

| Check | Result |
| --- | --- |
| Typecheck | Pass |
| Lint | Pass |
| Unit tests | 445 files, 2889 tests, all pass |
| Mock build | Pass |
| Browser specs (the 16 pages, G2, F7, every route) | 281 passed, 1 failed; fixed and rechecked (below) |
| Rule checks, whole repository | 6140 files, 0 problems |
| Live build | 2600 modules, 0 problems |
| JavaScript budget | Every route within its limit |

The one failure: J10's "adds and removes allowlist senders" found each toast's text twice, once in the toast and once in its screen-reader copy. The test now matches the visible text exactly. Rechecked on its own: it passes.

Per page (browser tests at 1440 and 390, then unit tests):

| Page | Browser | Unit |
| --- | --- | --- |
| I1 | 9 | 28 |
| I2 | 6 | 11 |
| J1 | 11 | 11 |
| J2 | 7 | 17 |
| J3 | 5 | 13 |
| J4 | 4 | 14 |
| J6 | 9 | 13 |
| J7 | 7 | 20 |
| J8 | 6 | 16 |
| J10 | 4 | 17 |
| J11 | 5 | 14 |
| J12 | 6 | 19 |
| J13 | 4 | 11 |
| J14 | 5 | 24 |
| J20 | 4 | 8 |
| J21 | 5 | 17 |

Every browser spec runs axe with no serious violations at 1440 and 390, in both themes where the builder checked them. Screenshots are in `apps/web/.next-agents/<page>-results/`.

The security fixes add three web tests (`fresh-check.test.tsx`, `support-extend-mfa.test.tsx`, `branding-schema.test.ts`) and one contract test (`security-shapes.test.ts`).

**Tool directives:** none.

## 3. Definition of done

Not every line holds, by the user's choice of fast mode:
- **Specs, states and tests:** each page is built to its spec, with every state in the switcher. Typecheck, lint, unit and flow tests pass. The V1 parts are left out, as each spec marks them.
- **Rules:** the comment, size and token rules pass on every file.
- **Not done, by design:**
  - The breakpoints were tested at 1440 and 390 only, not all six.
  - No design review was run.
- **Not covered by a test:**
  - J3: a deactivated person reaching A7 (criterion 8), and no emails on E7 or J14 (criterion 9).
  - J11: E7's Waiting for others gaining the change (criterion 3, in part), since the mock raises no approval events.
  - J21: its writes reaching J14's mock log.
- **Updated:** the specs, `PROGRESS.md` and the traceability matrix.

## 4. Decisions for you

All eight are in 02c §16. Each has option (a) recommended:

| ID | Decision | Recommended |
| --- | --- | --- |
| P235 | The contract's choices where the specs were silent: 7, 12 and 16 in parts A, B and C of `contract.md` | Approve them as recorded |
| P236 | Attachment sizes: J10 counts decimal MB, E3 counts binary | Decimal everywhere; E3's labels change later |
| P237 | J11's and J14's new row fields are optional though the server always sends them | Make them required in the next batch that touches reports or the email agent (four files) |
| P238 | Copy the builders wrote where the sources give none (J6, J7, J8, J10, J11, J14, J20; listed in 02c §16) | Keep it; the copy check passes |
| P239 | Two files left unused: `features/reports/components/report-brand-head.tsx` and `features/admin/components/support-mfa-banner.tsx` | Delete both |
| P240 | J4 lets every role read the roles page (07b §4, P76) | As built |
| P241 | In the mock, nothing serves the logo path, so J20 and G2 show the name without the logo | Accept for the mock |
| P242 | The fresh two-step check applied to I1 and I2, whose specs were silent (ADR 0010) | Keep it and note it in their specs (done in the built notes) |

Also ADR 0022, proposed.

Still open from the specs, built as each spec recommends: J2-Q4, J3-Q6a, J7-Q10, J12-Q7 and N15 (J13's fixtures).

## 5. Problems found

- **My brief asked for O13 where four specs say none** (J10's sender removal, J11's withdraw, J12's pause, J21's grant actions). Three builders followed their spec. J11's builder followed the brief, and I removed it.
- **The settings pages sit at about 294 KB of their 300 KB budget.** The frame takes most of it: even unbuilt pages are at 293. That leaves a thin margin for later settings work. If one goes over, the rule already approved for data routes (P169, P175) can admit it at 360 KB.
- **Several builders ran a command the brief does not allow** (`node -e`, once `python3` to read a file). Each result was checked; nothing else was touched.
- **The specs disagree with ADR 0010 on the fresh check** for I1 and I2 (P242), and J6's spec names `GET /kpis`, while the contract uses `/kpis/settings` (P235).
- **J11:** Escape did not close the drawer after a send in Playwright, so its flow test uses Close. This is not looked into yet.

## 6. Next step

Batch 3.7: email templates M1 to M10 in `packages/emails` on 05c's frame (10 §4), about 1 day. It runs in the same fast mode, with a short design look, on your "go".

## 7. Files

- **Contract:** `packages/contracts/openapi` (about 60 new path files, new schemas, `responses-settings.yaml`, `responses-delivery.yaml`, the `MfaRequired` response), the regenerated `generated/schema.ts`, and the tests `conventions.test.ts`, `generated.test.ts` and `security-shapes.test.ts`.
- **Web features:**
  - `features/workspaces`: I1, I2.
  - `features/account`: J1, J2.
  - `features/admin`: J3, J4, J6, J7, J8, J13, J14, J20, J21.
  - `features/email-agent`: J10.
  - `features/reports`: J11, J12.
- **Shared web code:**
  - `components/ui/report-brand-head.tsx` and `components/ui/brand-mark.tsx`;
  - `components/feedback/fresh-check-banner.tsx`;
  - `lib/errors/fresh-check.ts`;
  - `lib/session/mocks` (`mock-profile.ts`, `mock-joined.ts`, `mock-workspace-settings.ts`, `build-me.ts`).
- **Routes:** the 16 pages' `page.tsx`.
- **Messages:** `messages/en/settings/*.json` (16 files), `dev.json`, `reports.json`.
- **Browser specs:** `e2e/i1-*`, `i2-*`, `j1-*` to `j21-*` (16 files).
- **Docs:**
  - `reviews/3.6/` (`brief.md`, `notes.md`, `contract.md`, `security-review.md`, `report.md`);
  - `adr/0022-batch-3-6-administration.md`;
  - `02c` §16, `00-README.md`, `PROGRESS.md`, `12-traceability.md`, `backlog.md` (B78, B79), and the 16 specs.

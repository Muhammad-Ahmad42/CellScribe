# Finish fast · wave 3

1. **Security pass.** Four read-only Opus runs reported high and critical findings only.
   - S1 (tenancy), S2 (sign-in and sessions) and S3 (mail sent outside) found none.
   - S4 (uploads) found three high findings, all fixed in wave 4:
     - PDF and Word parsing had no budget;
     - the field session's Excel export wrote phone text as formulas;
     - the phone could attach a session to another person's visit.
   - S3's two below-the-bar notes are B178 and B179. S1's writes across modules are added to B174.
2. **E1, smoke flows on the live stack** (`apps/web/e2e/live-*.spec.ts`, `playwright.live.config.ts`): 26 tests, 21 passed, 2 failed, 3 skipped.
   - The morning flow and approvals pass.
   - The email agent and report delivery are blocked by the dev stack, not by a defect: the dev users cannot give the fresh two-step sign-in that the sender allow-list and recipient lists need (B180).
   - The V1 screens show no error state and no failed call on the live API.
   - E1 found one contract defect: `createReport` answered `period.from_`. It is fixed in wave 4.
3. **B159** passes: `test_loaded_day_to_evidence.py` goes from real uploads through the real `analyse` job to `getIssue`'s evidence and its file rows (2 tests).
4. **A1.** 246 axe specs pass in both themes, with no serious or critical violation. 72 of 84 routes are within budget. 12 signed-in settings and report pages are 0.8 to 1.7 KB over the plain 300 KB because they are not classed as data routes (B182).
5. **Environment.** With the user's yes, Playwright's pinned Chromium 1255 is installed. The dev database is at `p59_12`, and the API, worker and scheduler run today's code with the model in scripted mode, because the Gemini key is only in `infra/.env`.

<!-- The finish-fast wave 3 report: the security pass, the live smoke flows, B159, accessibility and size, and the environment. -->

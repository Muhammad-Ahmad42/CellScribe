# Release backlog · report

14 Dec 2026, after the user's "next". Brief: `briefs/release-backlog.md`. Six parallel parts on Sonnet, integrated on Opus.

1. **Built:**
   - Sends are at most once (B178). Links are stripped from cover-note and reply edits (B179).
   - SSO settings live in `core.org_sso` with an encrypted secret (B169, `p59_13`).
   - A support-grant extension counts from now. `identity_sync` is audited, and branding writes named audit events (B165, `p59_14`).
   - Workflow owns the change, verification and issue-state writes, and field reads cell places through normalisation (B174). A queued change job announces progress, and D8 reads forecasts through analysis (B172).
   - J10's Agent tab has the company domains (B166).
2. **Not closed:**
   - B171's document citation list stays empty until D12-Q5 is decided.
   - B168 did not reproduce.
   - Analysis's read joins on `workflow.issue_state` remain (B174).
   - Some files are now re-exports only and can go with a yes (B183).
3. **Checks:**

   | Check | Result |
   | --- | --- |
   | API ruff, format, mypy | Clean (1,537 files) |
   | API unit tests | 899 passed |
   | API database tests | 1,155 passed, 2 failed under load; both files pass alone (10 of 10) |
   | Web typecheck and lint | Clean |
   | Web unit tests | 3,414 passed |
   | Rule checks | 59 files, 0 problems, no tool directives |
   | Live smoke flows (dev stack at `p59_14`) | 24 passed, 2 skipped for missing data |

4. **Built as recommended, to confirm:**
   - **The at-most-once rule.** A send cut off midway ends `failed` with `interrupted` and is not resent.
   - **Replies are claimed through an audit mark** under the reply's row lock, because `agent.reply` has no `queued` state. A state column would need a migration.
   - **Branding's audit moved from a row trigger to service-written events.** Their names are proposed.
   - **J10's copy is proposed.**
5. **Next:** B167's per-batch reviews (the other session's `reviews/b167-security/report.md`) found 0 critical, 2 high and 16 medium findings. AD-1 needs the user's decision. The rest can be one fix wave.

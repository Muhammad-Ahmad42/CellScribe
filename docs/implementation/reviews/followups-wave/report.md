# Follow-ups wave · report

15 Dec 2026, after the user's "continue" naming B186 and B164. Brief: `briefs/followups-wave.md`. A security review of commit `7d90769` on Opus (UR), five parts on Sonnet (UA to UE), three fix parts on Sonnet (VA to VC), integrated on Opus.

1. **Built:**

   | Part | Items | Result |
   | --- | --- | --- |
   | UR | Security review of the leftovers wave | 0 high, 3 medium (M1, M2, M3), saved in `reviews/leftovers-security/report.md` |
   | UA | B186 | The `send_org` ticket checks the invitation workspace's suppression list (`p59_25`). A suppressed address mints no token and sends nothing. Its row ends `failed` with `suppressed`, and the event is audited. On the last attempt, a temporary failure ends the row `failed` instead of leaving it `queued` |
   | UB | B164, the M7 answer | A reply to M7 in its thread, from the same sender, authenticated and not automatic, starts a child run (`p59_26` stores the question's message id). The parent closes as `answered`, so the 24-hour expiry no longer hands it to a person. An answer after the expiry is treated as a new email |
   | UC | B188 | listRuns orders by start time, then day, then id, and the cursor carries the day. D3's live test walks the done runs to one with episodes |
   | UD | P33 and P40 over HTTP (B162) | Four new test files. They found that every care agent got 404 from `decideApproval` and empty approval lists, against E7-Q4 (a) and P40 |
   | UE | Care-agent scope | A care agent sees and decides the complaint replies of their own complaints. Anything else stays 404 |
   | VA | M1 | A cell, site or KPI name goes into a note only when it is a plain identifier. Otherwise the fallback words are used ("the site"). The same rule applies to edits |
   | VB | M2, answer context | Mailed attachments load only after classification, for a KPI report the agent may act on. The child run gets the earlier email and the two offered types as quoted context. A bug found on the way: a null classification wiped the stored one when a run moved |
   | VC | M3 | The secondary model needs its own regions and training flag in production. It serves only workspaces in its regions; otherwise the call is held for 60 s. Only 5xx errors, timeouts and network errors count towards failover. Endpoints that are not local need `https` in production. Numeric and hex hosts are no longer taken as local |

2. **Integration (Opus):**
   - **Migration chain.** `p59_25` and `p59_26` follow `p59_24`. The shared head test moves to `p59_26`, with the new definer `delivery.send_org_attempts(bigint)`.
   - **New variables.** `CELLSCRIBE_MODEL_SECONDARY_REGIONS` and `CELLSCRIBE_MODEL_SECONDARY_TRAINING_EXCLUDED` are added to both example files, empty.
   - **Directives.** Two type ignores in older code (`agent/repository.py`, `test_agent_complaints.py`) were replaced with clean code, and a mypy error in `p59_25` was fixed. None are left.
   - **Test order.** A test that depended on running order (agent routes before complaints) now drains other workspaces' jobs first (`drain_others`).
3. **Checks:**

   | Check | Result |
   | --- | --- |
   | API ruff, format, mypy | Clean (1,642 files formatted, mypy 1,640 files) |
   | API unit tests | 1,025 passed, 1 xfailed |
   | API database tests | 1,263 passed, 1 skipped (the large-load test), 1 failed: `test_issue_speed_day_view_first_page_is_fast_and_capped`, a timing test that failed under the full suite's load. Rerun alone: 6 of 6 passed |
   | Web unit tests | 3,422 passed. A second run had one failure, `issue-note-panel.test.tsx` (retry after a failure), in the other session's folder. It passes alone (8 of 8) |
   | Web lint | Fails in the other session's new `filter-sheet.tsx` and `filter-toolbar.tsx`. Not touched by this wave |
   | Rule checks | 58 files, 0 problems, no directives |
   | Live smoke flows (dev at `p59_26`) | 24 passed, 2 skipped (D10 and K14 have no records). D3 passes now |
   | Not done | The three security fixes are covered by tests but were not re-reviewed by the security reviewer |

4. **Built as proposed (please confirm):**
   - **Suppressed send:** the row ends `failed` with `suppressed`, and is not retried.
   - **M7 answers:** the parent closes as `closed` with outcome `answered`. An answer after the expiry starts a new run.
   - **Care-agent scope:** outside their scope a care agent gets 404, not 403, as E7-Q4 does for other hidden rows. The scope uses the approval's `requested_by`, which is the complaint's assignee today (B162).
   - **Old run cursors:** refused with 422.
   - **Names in notes:** letters, digits and `_ . - /`, no spaces, at most 64 characters (B189).
   - **Unhealthy primary with no allowed secondary:** the call is held for 60 s rather than kept on the primary.
5. **Decisions for the user (unchanged from the last wave):**
   - **SSO domain proof (B184).**
     - (a) A DNS TXT record, recommended. It needs a DNS library, which is a new dependency.
     - (b) A platform operator confirms each domain.
     - (c) Keep today's refusal of held and public domains only.
   - **Production in `openai` mode (B187).**
     - (a) Keep requiring the training flag, regions and budget, recommended until a self-hosted install is sold.
     - (b) Relax them for a model on a local address.
   - **B183 deletions.** These still need your yes.
6. **Left:**
   - Vertex (B161).
   - M6's analysis link and extra lines, and M7's link for a member sender (B164).
   - M9's hourly digest and the `quarantine_held` resolver (B163).
   - Weekly `retrain` and the retention values (B162).
   - The seed's runs pile up on each apply (B188).
   - Names with spaces in notes (B189).
7. **Process notes:**
   - UB left a scratch git worktree registered under the session scratchpad. Removing it was blocked as a deletion; `git worktree prune` clears it once the folder is gone.
   - UD's tests found the care-agent bug before UE fixed it, so the HTTP tests were written against the rule, not the code.

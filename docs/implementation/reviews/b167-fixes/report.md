# B167 fixes · report

14 Dec 2026, after the user's "go". Brief: `briefs/b167-fixes.md`; findings: `reviews/b167-security/report.md`. Seven parallel parts on Sonnet, integrated on Opus.

1. **Fixed: both high findings and 15 of the 16 medium ones.**

   | Finding | Fix |
   | --- | --- |
   | AD-1, AD-3 | `users.manage` has the 10-minute fresh check on all five writes, in the API, the contract and the web's "Verify again" path |
   | AD-2 | The user-management secret reaches only the worker; the operator password reaches only `migrate`; the API refuses either in production |
   | AD-4 | `p59_15` replaces two `FOR UPDATE` locks on `core.workspace` with `FOR NO KEY UPDATE` |
   | AD-5 | A support login is refused on the bare workspace context |
   | WF-1 to WF-6 | Decisions lock their subject and match the hash (412); an expired approval is refused (409); audit rows carry the hash and version; a guard trigger stops decided rows changing (`p59_16`); J10 keeps other types' approvers; rejection comments stay out of labels |
   | AI-1 | Model text holding any numeral or number word is refused |
   | AI-2 | The workspace budget is applied through a definer (`p59_18`), with an output cap per purpose and a per-workspace call limit |
   | AI-3 | Production refuses to start without the training-excluded flag and served regions; Vertex stays in B161 |
   | AG-1 | Checkpoints are read with a strict serializer, and tracing is forced off |
   | AG-2 | A sixth run per thread and sender in 24 h closes as a loop; run budgets are enforced |
   | AG-3 | Model calls carry the agent run id |
   | AG-4 | A 14-day checkpoint purge that honours holds (`p59_17`) |

   AI-3 is the one partly fixed: its Vertex adapter and contracted region are not.
2. **Also fixed:**
   - "28 days" passes its own number check.
   - Gemini's `responseFormat` is confirmed as current against the reference, so it is unchanged.
   - The three delivery approval ports now lock their subject too.
3. **Checks (all from integration):**

   | Check | Result |
   | --- | --- |
   | API ruff, format, mypy | Clean (1,559 files) |
   | API unit tests | 949 passed |
   | API database tests | 1,181 passed; the 2 failures asserted the old behaviour (the limits query blind in jobs; the isolation probe expecting row security, not the approval guard, to refuse a move). Both were updated, and the 7 edited files rerun 48 of 48 |
   | Live smoke flows (dev stack at `p59_18`) | 24 passed, 2 skipped for missing data |
   | Web typecheck and lint | Clean |
   | Web unit tests | 3,419 passed |
   | Contract tests | 245 passed |
   | Rule checks | 101 files, 0 problems; three tool directives replaced by clean fixes |

4. **Built as proposed:**
   - Output caps: note 1,500 tokens, summary 1,000, classify 300, the rest 1,000 or 1,500.
   - Call limits: 30 a minute and 400 an hour per workspace.
   - The agent's token estimate: 4 characters a token.
   - `CELLSCRIBE_MODEL_TRAINING_EXCLUDED` and `CELLSCRIBE_MODEL_REGIONS` are required in production.
   - A model answer with a raw number now falls back to its facts with no mismatch list.
5. **Left:**
   - B184: the low findings.
   - B185: the email agent's gaps.
   - The web's "Verify again" path is unit-tested only; no browser round was run.

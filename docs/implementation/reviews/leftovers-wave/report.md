# Leftovers wave · report

15 Dec 2026, after the user's "continue". Brief: `briefs/leftovers-wave.md`. Six parallel parts on Sonnet (TA to TF), integrated on Opus.

1. **Built:**

   | Part | Items | Result |
   | --- | --- | --- |
   | TA | B184, `send_org` | Invitation mails go through the platform `send_org` job. Raw tokens reach only `cs_scheduler` (`core.invitation_send_ticket`), and a resend queues a send. The Keycloak subject is checked and quoted. SSO refuses a domain another organisation holds or a public mail domain, with an advisory lock (`p59_19`) |
   | TB | B185, attachment ingest | A released hold starts a run only when its message passed authentication. The agent's automatic-mail check reads the stored underscore keys. An inside sender's clean KPI attachments go to intake's load |
   | TC | M6, M7, J10's daily list | Approved replies go out in M6's thread form (text and HTML). A low-confidence type asks once with M7 and hands over after 24 hours. J10 can set and clear `kpi_report_list`, and the daily reply copies that list. `hand_over` and `reply_send_failed` notices are queued. A reply that keeps failing now ends `failed` instead of staying `sending` |
   | TD | B161 except Vertex | An OpenAI-compatible adapter; a secondary model with failover; per-provider limits; the air-gap refusal; one `notify` at the first 100 % crossing; `held_jobs` and `passed_at` on the meter; names filled after the model answers; a recording writer; a 10-case golden set; edits stored as segments (`p59_22`) |
   | TE | B162 | `retrain` and a Naive Bayes cause model in plain Python, joining the rules once ready, with evidence for and against (`p59_23`). The six missing tests. Decided approvals are hidden from care agents, a gap the new test found |
   | TF | B163 except `send_org` | M8 with a 5-minute digest and its reminder; `admin_assigned`, `hand_over` and `reply_send_failed` notices; schedule scope in report content; the XLSX attached beside the PDF (`p59_24`) |

2. **Integration (Opus):**
   - **Migration chain.** TB and TC needed no migration, so `p59_22` now follows `p59_19`. The shared head test moves to `p59_24`, with `analysis.cause_model` and four new definers.
   - **Contract.** `kpi_report_list_id` may be null to clear the list (proposed), and the generated types are updated.
   - **J21's AI spend card.** It uses the workspace's own budget, as the calls do, and shows the meter's held jobs instead of 0.
   - **New variables.** Nine optional model variables go in the example files: `ENDPOINT`, four `SECONDARY_*`, `AIRGAPPED`, `RECORD`, and two `RATE_*`. `RECORD` goes in the dev example only, because production refuses it.
   - **Module rule.** The new cross-module imports go through `service.py`: delivery to workflow's `Waiting` and `waiting_for`, and agent to delivery's `agent_mail`.
   - **Directives.** Six type ignores were replaced with clean code, so none are left.
   - **Shared test.** The job-rules test counts `send_org` as event-driven.
   - **Correction to the brief.** It said the gate read the wrong header keys. The gate was right; TB found and fixed the real mismatch, in the agent's automatic-mail check.
3. **Checks:**

   | Check | Result |
   | --- | --- |
   | API ruff, format, mypy | Clean (1,624 files) |
   | API unit tests | 1,014 passed, 1 xfailed |
   | API database tests | 1,235 passed, 1 skipped (the large-load test, which runs only with `CELLSCRIBE_LOAD_TEST=1`). After the last directive fixes, the M7 and notify files were rerun: 6 of 6 |
   | Contract | Typecheck clean, 245 tests passed |
   | Web typecheck | Clean. No web file changed in this wave |
   | Rule checks | 139 files, 0 problems, no directives |
   | Live smoke flows (dev at `p59_24`) | 23 passed, 3 skipped. D10 and K14 have no records, as before. D3 is new: listRuns' newest run is a day with no episodes, after the worker re-analysed 30 days with one start time (B188, seen since 14 Dec) |

4. **Built as proposed (please confirm):**
   - **Public mail domains refused by SSO:** 15 names in `modules/admin/platform/sso/domains.py`.
   - **Failover:** a 15-minute window, at least 20 calls, more than 5 % failed or slower than 20 s.
   - **Cause model:** joins the rules at 30 labels, at least 3 per cause and 2 causes, with half weight.
   - **M8:** a 5-minute digest window, at most 20 items, and subjects such as "{type} waits for your approval: {title}".
   - **M7:** asks only when the runner-up type scores at least 30 and is within 15 points (the ADR 0010 values).
   - **Nulls:** a null `kpi_report_list_id` clears J10's daily list.
5. **Decisions for the user:**
   - **SSO domain proof (B184).**
     - (a) A DNS TXT record, recommended. It needs a DNS library, which is a new dependency.
     - (b) A platform operator confirms each domain.
     - (c) Keep today's refusal of held and public domains only.
   - **Production in `openai` mode (B187).**
     - (a) Keep requiring the training flag, regions and budget, recommended until a self-hosted install is sold.
     - (b) Relax them for a model on a local address.
   - **B183 deletions.** Three more files became unused this wave and are added to B183's list. They need your yes.
6. **Left:**
   - Vertex (B161).
   - The child run when a sender answers M7 (B164).
   - M9's hourly digest and the `quarantine_held` resolver (B163).
   - Suppression and a final-failure hook for `send_org` (B186).
   - P33 and P40 over HTTP (B162).
   - Weekly `retrain` (B162).
7. **Process notes:**
   - TD and TE used a few heredoc or `python` edits on their own files, against the brief's rule 2; both re-checked the files afterwards.
   - TA, TB, TD, TE and TF ran integration tests in scratch copies under the scratchpad while the chain was incomplete. Nothing from those copies reached the repository.

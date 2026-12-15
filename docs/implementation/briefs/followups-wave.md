# Follow-ups wave: B186, M7 answers, B188, B162's HTTP tests, and a security review

Written on 15 Dec 2026 after the user's "continue", which also asked to resolve B186 and the unanswered M7 gap (B164). Finish-fast's rules apply (`briefs/finish-fast.md`): parallel parts with file ownership, each gated by its own checks; a short report, a PROGRESS update and a local commit at the end; never a push, a deletion or a `.env` read.

## Parts (all start at once)

| Part | Items | Agent | Owns |
| --- | --- | --- | --- |
| UR · security review | The leftovers wave, commit `7d90769` | `security-reviewer` (Opus, read only) | Nothing: the report goes to `reviews/leftovers-security/report.md` through the orchestrator |
| UA · invitation send | B186: suppression, and a final failure | `backend-builder` (Sonnet) | `modules/delivery/sending/send_org.py`, `modules/delivery/sending/outbound.py`, migration `p59_25_send_org_suppression`, their tests |
| UB · M7 answers | B164: a sender's answer to M7 starts a child run, and the expiry leaves an answered question alone | `backend-builder` (Sonnet) | `modules/agent/` (`jobs.py`, `resume_jobs.py`, `resume_repository.py`, `question*.py`, `ask_flow.py`), `modules/intake/for_agent.py`, migration `p59_26_agent_answers` if needed, their tests |
| UC · runs order and the D3 smoke test | B188 | `backend-builder` (Sonnet) | `modules/analysis/runs/`, `apps/web/e2e/live-v1-screens.spec.ts`, the seed only if the cause is there, their tests |
| UD · approval refusals over HTTP | B162: P33 and P40 over HTTP | `qa-engineer` (Sonnet) | New integration test files only |

## What each part builds

- **UA.**
  - `send_org` skips an address on the suppression list of the invitation's workspace, as the old M1 path did. The row ends `failed` with a reason, and no mail is sent.
  - The suppression table is per workspace with forced row security, and a platform job has no workspace set. Find how existing definers read a tenant table for a given workspace, and follow that pattern. If none exists, stop and report the options.
  - On the job's last attempt, a temporary failure ends the row `failed` instead of leaving it `queued`. `agent/reply_jobs.py`'s `_last_try` with `job_attempts` is the existing pattern.
- **UB.**
  - When a reply in the thread of an M7 question arrives (matched by `In-Reply-To` or `References` against the question's Message-ID) from the same sender, start a child run (`parent_run_id`) carrying the answer, and move the parent run out of `clarifying`.
  - `clarification_expiry` then finds the question answered and does nothing.
  - An answer from another address, or one that failed authentication, starts nothing and still lets the expiry hand over.
  - Read the M7 spec (`screens/M7-clarifying-question.md`) and ADR 0010 for what the answer does.
- **UC.**
  - Find why starting the dev worker re-analyses about 30 days at once, all with one `started_at`. If it is a bug (duplicate `analyse` jobs on start, for example), fix it.
  - Make listRuns' order deterministic and meaningful when start times tie, for example by day.
  - Make the D3 live smoke test pick a run that has episodes, so it no longer skips on data luck.
  - Report what the cause was.
- **UD.**
  - Over HTTP (`decideApproval`):
    - the author of a recipient-list change is refused with `/problems/author-cannot-approve` (P33);
    - only the named care agent, or a manager when nobody is named, may approve a complaint reply; anyone else gets `/problems/assigned-elsewhere` (P40).
  - Seed the subjects through the existing ports (`delivery/lists/subject.py`, `agent/reply_subject.py`).
  - Report any bug found rather than fixing code.
- **UR.**
  - Review commit `7d90769` (`git show 7d90769`), with high and medium findings only. Focus on:
    - the token path and `send_org`;
    - SSO domain claims;
    - outgoing agent mail (M6 and M7 headers, Cc lists);
    - attachment ingest;
    - the model gateway (adapters, failover, air-gap, placeholders);
    - the cause model's use of labels;
    - M8's recipients.
  - The report names the file and line, the risk and the fix.

## Rules

1. Read before writing; search before adding. Change files only through Write and Edit. Bash runs single plain commands, with no heredocs, pipes, `&&`, `python -c` or `sed`.
2. Gate each part with ruff, ruff format, mypy, its unit tests and its own integration tests. The migration chain is complete (head `p59_24`), so integration tests run in the real tree.
3. Stop and report on a contract change, a new dependency, a decision, or a file another part owns.
4. Migrations: `p59_25` (UA) → `p59_26` (UB). Each part tests its migration in a new test file. A part that needs no migration says so.
5. No deletions. The report lists what was built, the checks with numbers, proposed values and every file touched.

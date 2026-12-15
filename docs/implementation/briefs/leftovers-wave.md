# Leftovers wave: B184, B185 and what is left of B161 to B164

Written on 15 Dec 2026 after the user's "continue" on the proposed next wave. Finish-fast's rules apply (`briefs/finish-fast.md`): parallel parts with file ownership, each gated by its own typecheck, lint and tests; a short report, a PROGRESS update and a local commit at the end; never a push, a deletion or a `.env` read.

## Parts (all start at once)

| Part | Items | Builder | Owns |
| --- | --- | --- | --- |
| TA · invitations and sign-in | B184's four low findings; B163's `send_org` | `backend-builder` (Sonnet) | `modules/admin/invitations/`, `modules/admin/sso/`, `integrations/keycloak/client.py`, `modules/delivery/sending/invitations.py`, `modules/delivery/sending/outbound.py`, a new `send_org` handler, migration `p59_19_invitation_tokens`, their tests |
| TB · the gate and agent intake | B185 (released holds, the header keys); B164's attachment ingest | `backend-builder` (Sonnet) | `modules/intake/gate/`, `modules/intake/for_agent.py`, `modules/intake/loads.py`, `modules/agent/jobs.py`, a new `modules/agent/attachments.py`, migration `p59_20_agent_intake`, their tests |
| TC · agent replies | B164's KPI-report list reply, M6 and M7 | `backend-builder` (Sonnet) | `modules/agent/` except `jobs.py` and `attachments.py`, `modules/delivery/outside/`, the M6 and M7 templates under `modules/delivery/emails/`, migration `p59_21_agent_replies`, their tests |
| TD · the model gateway | B161 except Vertex | `backend-builder` (Sonnet) | `integrations/model_gateway/`, `modules/ai/`, `tests/golden/`, migration `p59_22_gateway_failover`, their tests |
| TE · cause model and workflow tests | B162 | `backend-builder` (Sonnet) | `modules/analysis/`, `modules/workflow/` except `jobs.py` and `reasons.py`, migration `p59_23_cause_model`, their tests |
| TF · notifications | B163 except `send_org` and XLSX | `backend-builder` (Sonnet) | `modules/delivery/` except TA's and TC's files, `modules/workflow/jobs.py`, `modules/workflow/reasons.py`, migration `p59_24_notification_kinds`, their tests |

## What each part builds

- **TA.**
  - Invitation mails stop opening workspace transactions for an admin who may not be a member: they go through the platform `send_org` job that `p58_04` already enqueues, which gets its handler.
  - The definers that return a raw token (`core.reissue_invitation_token`, `core.member_invitation_for_send`) are no longer granted to `cs_app`. Only the login that sends gets them, and a resend queues a send instead of returning a token.
  - `integrations/keycloak/client.py` checks the stored subject (a UUID) and quotes it before it goes in a URL path.
  - SSO domains: refuse a domain another organisation has saved, and a short list of public mail domains (the list is **proposed**). Proof of ownership is a decision for the user, not built.
- **TB.**
  - A released hold starts its run when the message passed authentication. A From that failed authentication never counts as an inside sender, released or not.
  - The gate reads the header keys the hook stores (`reply-to`, `auto-submitted`).
  - Attachments of an inside sender's message that hold KPI files go to intake's load, under the attachment rules.
- **TC.**
  - The KPI-report list reply.
  - M6 (the agent's reply) and M7 (the clarifying question), to their specs in `docs/implementation/screens/M6-agent-reply.md` and `M7-clarifying-question.md`.
- **TD.**
  - An OpenAI-compatible adapter on `httpx2`.
  - A secondary model with failover and failover counts.
  - Per-provider rate limits beside B167's per-workspace ones.
  - The air-gap refusal.
  - `notify` at the first 100 % crossing of a workspace's daily budget.
  - `held_jobs` and `passed_at` on the meter.
  - The `{cell}`, `{site}` and `{kpi}` placeholders filled after the model answers, so names never reach the prompt.
  - A recording writer for the recorded gateway, and the golden set in `tests/golden`.
  - A person's edit stored in segments, not one text segment.
- **TE.**
  - `retrain` and a Naive Bayes cause model over High, Normal and Low KPI levels, in plain Python with no new dependency, retrained on engineers' accepts and rejects through ai's published label view.
  - Rules stay the answer until the model has enough labels; the threshold is **proposed**.
  - The missing tests: concurrent decisions, the P33, P40 and P61 refusals, the care-agent list, midnight in the zone, a 10,001-row export and 429 on verify.
  - A test that finds a bug in code TE does not own reports it to the orchestrator.
- **TF.**
  - M8 (approval request) and its reminders.
  - The notification kinds of other modules.
  - Schedule scope in report content.

## Rules for every part

1. Read the spec, the ADR of the batch (5.4: ADR 0029 and later; 5.5 to 5.7: the batch briefs and reviews) and the existing code before writing. Search before adding.
2. Change files only through Write and Edit. Bash runs single plain commands, with no heredocs, pipes, `&&`, `python -c` or `sed`.
3. Gate each part with `uv run ruff check`, `uv run ruff format --check`, `uv run mypy` on its files, its unit tests and its own integration tests (`-m integration -k ...`).
4. **Stop and report** instead of guessing when:
   - an item needs a contract change (the orchestrator makes it);
   - an item needs a new dependency or a decision;
   - an item needs a file another part owns.
5. Any job-side read of `core.workspace` goes through a definer (`p52_09`, `p59_18`); definers use `hand_to_definer`.
6. New variables are reported to the orchestrator, who adds them to `infra/env.example` and `infra/deploy/settings.example`.
7. No deletions. A file that becomes unused is reported.
8. The report lists what was built, what was not and why, the checks with numbers, any proposed values, and every file touched.

## Migrations

`p59_19` (TA) → `p59_20` (TB) → `p59_21` (TC) → `p59_22` (TD) → `p59_23` (TE) → `p59_24` (TF). Each one's `down_revision` is the one before. A part that needs no migration says so, and the orchestrator re-chains. Each part tests its migration in its own new test file. The shared head checks (`test_p59_v1_migrations.py`) are the orchestrator's.

## Not in this wave

- B161's Vertex adapter and contracted region: they need the user's cloud project to verify.
- B162's retention values: they stay constants until a source says they can be configured.
- B183's deletions: they need the user's yes.
- SSO domain proof of ownership: a decision for the user.

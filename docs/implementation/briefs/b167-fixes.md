# B167 fixes: the per-batch security findings

Written on 14 Dec 2026 after the user's "go" (with AD-1's recommended 10-minute fresh check). The findings are in `reviews/b167-security/report.md` (2 high, 16 medium, by the other session's four read-only Opus reviews). Finish-fast's rules apply (`briefs/finish-fast.md`): parallel parts with file ownership, each gated by its own typecheck, lint and tests; a five-line report, a PROGRESS update and a local commit at the end; never a push, a deletion or a `.env` read.

## Parts (all start at once)

| Part | Findings | Builder | Owns |
| --- | --- | --- | --- |
| SA · access and administration | AD-1, AD-3, AD-4, AD-5 | `backend-builder` (Sonnet) | `core/authz/registry.py`, `core/access/`, `core/events/router.py`, `modules/admin/invitations/`, `modules/admin/users/`, migration `p59_15_membership_lock`, their tests |
| SB · approvals | WF-1 to WF-6 | `backend-builder` (Sonnet) | `modules/workflow/`, `modules/ai/notes/decision.py`, `modules/agent/reply_subject.py`, `modules/agent/reply_jobs.py`, migration `p59_16_approval_guard`, their tests |
| SC · AI notes and the gateway | AI-1, AI-2, AI-3's production refusals, the 5.4 defects ("days" as a unit, Gemini's `responseFormat`), AG-3's call side | `backend-builder` (Sonnet) | `modules/ai/` except `notes/decision.py`, `integrations/model_gateway/`, their tests |
| SD · the email agent | AG-1, AG-2, AG-3's run side, AG-4 | `backend-builder` (Sonnet) | `modules/agent/` except `reply_subject.py` and `reply_jobs.py`, `core/jobs/upkeep_kinds.py`, migration `p59_17_checkpoint_purge`, their tests |
| SE · deployment secrets | AD-2 | `backend-builder` (Sonnet) | `infra/deploy/`, `integrations/keycloak/settings*` or a new `core/worker_secrets.py`, their tests |
| SF · contract | AD-1, AD-3 in the contract | `api-contract-keeper` (Sonnet) | `packages/contracts/` |
| SG · web step-up | AD-1, AD-3 in the web | `frontend-builder` (Sonnet) | `apps/web/src/features/admin/` |

## Decisions

1. **AD-1 and AD-3 (the user's "go"):** `users.manage` gets the 10-minute fresh-check window, as `members.manage` has, so every write route under it (send, resend and withdraw invitations, deactivate and reactivate users) needs a fresh two-step check. The route walk enforces it.
2. **Interfaces between parts:**
   - `CallRequest` gains `agent_run_id: UUID | None = None`; SC writes it and the actor `agent:<run_id>`, SD sets it.
   - SE writes a function the API's start calls; the orchestrator wires it into `main.py`.
   - New variables are reported to the orchestrator, who adds them to `infra/env.example` and `infra/deploy/settings.example`.
3. **Migrations:** `p59_15` (SA) → `p59_16` (SB) → `p59_17` (SD), each after the one before. Each part tests its migration in its own new test file. The shared head checks (`test_p59_v1_migrations.py`, `test_p59_migrations.py`, `test_p55_p58_migrations.py`) are the orchestrator's.
4. **Production only:** a refusal to start applies only when `CELLSCRIBE_ENVIRONMENT=production`, so the development and test stacks keep working.

## Not in this wave

AI-3's Vertex adapter and contracted region (B161), the low findings and the 5.7 gate-release gap (to the backlog), the `{cell}`, `{site}` and `{kpi}` placeholders (B161).

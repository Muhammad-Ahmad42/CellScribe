# ADR 0034 · Phase 5 execution protocol and two-model routing

- **Status:** accepted, 11 Dec 2026. The user asked for a faster multi-agent way of working for Phase 5 ("from now on onward we will develop like this", 11 Dec 2026), was given an audit with three choices, and answered "continue faster" to the recommended options.
- **Replaces:** the three-model rule of ADR 0002 and section 9.9 of the master prompt (Fable is no longer used), and the "one builder run after another" habit of Phase 4.

## Decisions

1. **Two models.** Opus 5.5 is the orchestrator (the main thread): plans, sets the contracts between parts, integrates, runs the security review of the security batches, decides whether a batch is done. Sonnet 5.5 runs the specialists. Fable is not used; the `architect` agent file is deleted.
2. **Specialists** (agent files in `.claude/agents/`, each naming its model):

| Specialist | Agent | Model | Owns |
| --- | --- | --- | --- |
| Database and migrations | `database-specialist` (new) | Sonnet | The migration gate: ordering, apply and roll back, schema, constraints, indexes, row-level security, isolation, grants, definers; writes a batch's migrations when the brief says so |
| Module backend | `backend-builder` | Sonnet (was Opus) | One part of a module: routes, services, repositories, jobs, tests |
| Mail edge and other non-API code | `backend-builder` with a scoped brief | Sonnet | `apps/mail-edge` and similar |
| Contract | `api-contract-keeper` | Sonnet (was Opus) | `packages/contracts` and its tests |
| QA | `qa-engineer` | Sonnet | Verifies behaviour itself: contract, regression, isolation, uploads; does not trust reports |
| Security review | `security-reviewer` | Opus, read-only | Batches 5.1, 5.4, 5.5, 5.7, 5.8 (the security batches of 10b §2) |
| Web | `frontend-builder` | Sonnet | Web parts when a batch needs them |

3. **Gates per batch.**
   1. *Brief:* the orchestrator writes `docs/implementation/briefs/<batch>.md` once (scope, database, jobs, contract items, parts, file ownership, open decisions with recommendations). Specialists read the brief, not the whole document set.
   2. *Migration gate:* the database specialist proves the batch's migrations on throwaway databases and records `reviews/<batch>/migrations.md`. Parts that build on the migrations wait for it; parts that do not (for example the mail edge) start at once.
   3. *Contract gate:* the contract keeper settles the brief's contract items first; the orchestrator owns every cross-part decision.
   4. *Parallel parts:* independent parts run at the same time.
   5. *Integration:* the orchestrator wires the shared files, runs every check (unit, database, contract, web, rule checks).
   6. *Independent check:* the QA engineer (and the security reviewer in a security batch) verifies behaviour by running it; the orchestrator weighs the evidence, writes the report and decides.
4. **One working copy with file ownership, no worktrees.** The repository's last commit is batch 4.2 and everything since is uncommitted; a worktree would not see it, and merging worktrees back needs commits the user makes. So parallel parts share the working copy and each owns its files, named in the brief. Shared files are add-a-line only: the route list in `main.py`, `job_kinds.py`, `core/events/registry.py`, `infra/env.example`, `pnpm-workspace.yaml`; from 11 Dec 2026 also `core/jobs/schedule.py`, `core/jobs/upkeep_kinds.py`, `core/jobs/catalogue.py`, `core/db/values.py`, `core/db/audit.py`, `worker.py`, `tests/integration/test_isolation.py` and `tests/integration/samples.py` (the Phase 5 overview's order note 6). Migrations form one chain with one gate at a time, and the seed export has one writer at a time. Only the part the brief names may add migrations. Only the orchestrator edits the batch ADR, `apps/api/CLAUDE.md`, `PROGRESS.md`, the backlog, the board and the reviews. Worktrees become an option once the user commits a checkpoint and approves branch commits.
5. **Shared state** lives in `docs/implementation/phase-5-board.md`: per batch, its parts, owner, files, state and evidence. Handoffs are short: what was built, the checks with counts, what the next part must know, open questions.
6. **Git safety.** No commit or push without the user; never reset, clean or discard; deletions only with the user's yes.

## Consequences

- Batches with separable parts (5.1, 5.6, 5.8) should take about half the elapsed time; batches that are one chain (5.2, 5.3, 5.4) gain mainly from Sonnet's speed.
- Two parts editing the same shared file can collide; the add-a-line rule and re-reading before each edit keep that small, and the orchestrator's integration step catches the rest.
- A new agent file is available only from the next session; until then a run uses `backend-builder` on Sonnet with the new file as its role.
- 10b §2's builder column reads as this ADR says from 5.1 on.

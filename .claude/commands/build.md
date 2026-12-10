---
description: Build one approved CellScribe batch
argument-hint: <batch>
disable-model-invocation: true
---

Build batch `$ARGUMENTS`.

1. Find the batch in `docs/implementation/10-build-plan.md`. If it is missing, not approved, or depends on unfinished work, stop and say so.
2. Check that no open decision in `docs/implementation/PROGRESS.md` blocks it. If one does, ask before building.
3. Mark the batch as in progress in `PROGRESS.md`.
4. Build it, routed by the three-model policy (ADR 0002):
   - a frontend batch goes to the `frontend-builder` subagent (Opus 5.5), following the `build-screen` skill;
   - a backend module goes to the `backend-builder` subagent (Opus 5.5), following the `backend-module` skill;
   - one routine screen, component or standard endpoint with a clear spec may go to the same subagent with the model set to `sonnet`;
   - contract changes go through the `api-contract-keeper` subagent first.
   The main thread, on Opus 5.5, writes each brief and keeps the integration. An open architectural question goes to the `architect` subagent (Fable 5.2) in one short consultation. If a model is unavailable, stop and tell the user.
5. Ask before adding any dependency that the batch entry does not list.
6. When the build is finished, run `/review $ARGUMENTS`.
7. Write the report with the `batch-report` skill, update `PROGRESS.md`, and stop. Commit only after the user approves the batch.

---
description: Run the reviewers on a built CellScribe batch
argument-hint: <batch>
---

Review batch `$ARGUMENTS`. The reviewers change no files.

1. Read the batch entry in `docs/implementation/10-build-plan.md` and the specs it lists.
2. Run the checks and keep the output:
   - `node scripts/checks/run-checks.mjs --all --directives`
   - typecheck, lint and unit tests of every package the batch touched.
3. Run these subagents in parallel, each with the batch ID, the list of files changed and the specs:
   - `design-reviewer` for any batch with screens or kit components;
   - `qa-engineer` for tests, flows, visual captures and accessibility;
   - `security-reviewer` when the batch touches the API, sign-in, the session, email handling, uploads or dependencies.
4. Check their findings against the code before reporting them; a reviewer's report is a claim, not proof.
5. Write the result to `docs/implementation/reviews/$ARGUMENTS/review.md`: one table of screen, check, result, evidence and fix needed, then the verdict and the count of open failures.
6. Report the open failures. Do not fix them without being asked.

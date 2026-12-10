---
name: batch-report
description: The CellScribe report written at the end of every step and batch. Use whenever a step or a batch is finished, before stopping and waiting for the user.
---

# The report

Every step and every batch ends with this report, then a stop. Start from [template.md](template.md). Write for a reader who has not followed the work.

## Before writing

1. Run the checks and keep their output:
   - `node scripts/checks/run-checks.mjs --all --directives`
   - typecheck, lint and unit tests of every package touched;
   - flow, visual and accessibility checks when the batch has screens.
2. Update `docs/implementation/PROGRESS.md`: the step or batch is done, the next step, new or settled decisions. Keep its Snapshots section last.
3. Update the specs and the traceability matrix if the work changed them.
4. Move anything deferred to `docs/implementation/backlog.md`.

## Rules

- Report outcomes as they are. A failing test is shown with its output; a skipped step is named as skipped; unverified work is called unverified.
- Evidence is a path or a number, not a claim: screenshot and diff paths, counts of tests passed and failed, the share of differing pixels.
- Each decision has its options and one recommendation.
- List every tool directive used (lint or type ignores) with the file, the line and why there was no clean fix.
- Name the model that did each part of the work and who reviewed it. Only Fable 5.2, Opus 5.5 and Sonnet 5.5 may appear; a missing model is reported, never replaced.
- Propose the next step with its scope and size. Do not start it.
- Do not commit before the user approves the batch. Never push.

## Definition of done for a batch

- Every screen matches its spec; the six designed screens match their reference screenshots in both themes.
- Every applicable state can be reached through the scenario switcher.
- The breakpoints 1920, 1440, 1280, 1024, 768 and 390 behave as specified.
- Typecheck, lint, unit tests, flow tests and accessibility checks pass with no serious violations.
- The comment, size and token rules pass on every file.
- The specs, `PROGRESS.md` and the traceability matrix are updated.
- The design reviewer, and the security reviewer where relevant, have no open failures.

If any line is not true, the batch is not done: say which line and why.

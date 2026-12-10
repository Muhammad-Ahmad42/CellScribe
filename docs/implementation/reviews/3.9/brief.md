# Batch 3.9 · the brief: V2 screens behind flags

Started on 7 Dec 2026, on the user's "go". It builds D13 (energy-saving advisor) and D14 (change proposal) on mock data, behind `energy_advisor` and `change_proposals`.

## Way of working: fast, light testing (the user, 7 Dec 2026)

- One Sonnet builder per screen, both at once.
- Each builder runs only: typecheck, lint on its files, its own unit tests, the rule checks. **No browser specs, builds, accessibility scans or screenshots.**
- Acceptance criteria marked "Playwright" in the specs are written as unit tests where that is cheap; otherwise list them as not tested.

## Rules

- Read `docs/implementation/reviews/3.8/brief.md`: "Rules", "Files other builders share", "The look" and "Commands" apply, without the build and flow-spec lines.
- Change files only with Write and Edit; Bash only as single plain `node node_modules/...` commands from `apps/web`. Install, commit and delete nothing.
- Feature home: `features/changes` (06b). Your own files only; shared files (`index.ts`, `services/index.ts`, `mocks/variants.ts`, `messages/en/dev.json`) one small Edit at a time, reading just before.
- Flags are V2: the toolbar's release must be `v2` in your tests.
- The contract and types: `reviews/3.9/contract.md`.
- Models to copy: D9 and D10 (`features/changes`) for lists, the detail view and stores; F5 and E7 for the decision card and O7.

## Open questions: follow each spec's recommendation

- D13: no saving figure (Q1); a rail item in Analysis under the flag (Q2 a); sort by cell name only (Q3); placeholder guardrails (Q4); one proposal per candidate (Q5).
- D14: approve or reject only (Q1 a); return to E7 or D13 by `?from=` (Q2 a); a sleep-mode switch and its window as parameters (Q3); no confirmation (Q4 a); the shared reject reasons plus a note (Q5); status only after approval (Q6).

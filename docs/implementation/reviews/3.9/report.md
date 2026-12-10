# Batch 3.9 report · V2 screens behind flags

Built on 7 Dec 2026, on the user's "go", with light testing (`brief.md`). It is the last batch of Phase 3. The decisions are in 02d §22. Nothing is committed.

## 1. What was done

- **D13, the energy-saving advisor,** behind `energy_advisor`, with a new rail item "Energy savings".
- **D14, the change proposal,** behind `change_proposals`: the change, its rollback, the KPIs that must hold, and approve or reject. The reject dialog now knows change drafts.
- **The contract:** three new operations, all additive (`contract.md`).
- **The licence page** now refuses a licence older than the one in force (P264, accepted earlier).
- **One demo-data fix:** the change draft in Approvals now names the same cell and action as the proposal it opens.

## 2. Evidence

| Check | Result |
| --- | --- |
| Web: typecheck, lint | Pass |
| Web: unit tests | 507 files, 3308 tests, all pass (259 s) |
| Contract: typecheck, tests | Pass; 147 tests |
| Rule checks, whole repository | 0 problems |

**Tool directives:** none added.

**The check that runs before a turn ends** can report a failure here although the code passes: the full unit tests take longer than its 240-second limit per command.

## 3. Definition of done

- **Done:** both screens sit behind their flags with their states in the scenario switcher; the specs, the traceability matrix and `PROGRESS.md` are updated.
- **Not done,** on your instruction to keep testing light:
  - No browser tests, accessibility scans, size budget or design look; no width was checked in a browser.
  - The two new entries in the browser route list were not run.
  - No security review; nothing here changes sign-in, tenancy or secrets.
  - No real API.

## 4. Decisions for you

All are in 02d §22. The recommendation is (a) in each.

| ID | Decision | Recommended |
| --- | --- | --- |
| P270 | A new rail item "Energy savings" | Keep |
| P271 | After approve or reject, the proposal page stays and shows the result | Keep |
| P272 | The candidate list loads everything, up to 2,000, with no "Show more" | Keep |
| P273 | A candidate links to its proposal only while one waits for approval | Keep |
| P274 | Reject reasons for a change draft | Keep the three |
| P275 | The copy the builders wrote | Keep |

Still waiting for your yes: deleting `stat-card.tsx` and `report-stat-card.tsx` (P259), `ambient-video-chunk.tsx` and `e2e/k14-debug.spec.ts`.

## 5. Problems in the sources

- D13 and D14 have very little source material: no saving figure, no guardrail KPIs or limits, no real network parameters. The demo uses placeholders. A senior RF engineer should agree them (B13, B14).
- D14's spec says both "return" and "show the result" after a decision (P271).

## 6. Proposed next step

**Phase 4, the backend** (`10b-build-plan-backend-and-release.md`), starting with its first batch only. It adds Python dependencies, so I will list them and ask before installing anything. Each batch starts in a new session.

## 7. Files

- `apps/web/src/features/changes/`: the services, stores, components, mocks and tests of both screens.
- `apps/web/src/app/(app)/w/[workspaceId]/energy-savings/` and `change-proposals/[proposalId]/`.
- `apps/web/src/lib/approvals/`, `features/approvals/mocks/`, `features/admin/` (licence), `config/nav/`, `messages/en/`, `e2e/routes.spec.ts`.
- `packages/contracts/`.
- `docs/implementation/`: this folder, the two specs, `02d-decisions-phase-3-end.md`, `00-README.md`, `12-traceability.md`, `PROGRESS.md`.

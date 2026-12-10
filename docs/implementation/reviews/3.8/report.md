# Batch 3.8 report · V1 screens behind flags

Built from 27 Nov to 7 Dec 2026, on the user's "go" and "continue", in fast mode (`brief.md`). The usage limit, a pause on 3 Dec, a restart and a network error each stopped agents partway; they resumed from their files. The decisions are [ADR 0025](../../adr/0025-batch-3-8-v1-screens.md) (proposed) and 02c §21. The builders' points are in `notes.md`. Nothing is committed.

## 1. What was done

- **23 pieces behind their flags, on mock data:** D2 with O15 and O16, D3, D5, D6, D8 to D12, G3, H1 to H3, J5, J9, J15 to J19, K13 and K14.
- **One shared map** (`MapPanel`) for D6 and K14, with MapLibre 6.19.0, installed with your approval.
- **The contract, in three parts:** 61 new paths, all additive.
- **A short security review** (`security-review.md`): 0 failures, 6 warnings, 5 notes. S1, S2, S5 to S8 and S10 are fixed; S4 and S11 are in the contract's wording; S3 is built as recommended (P263); S9 is in the contract (P264).
- **Your alignment request:** filter rows share one line with 40 px controls (`FilterBar`), card values line up, and the Worklist's Severity column is no longer cut off.
- **Your readability request:** a scrim behind headers and filters, legible disabled buttons, and a Critical pill that passes contrast. A check of the real pixels behind each text found 67 texts below the minimum before and 0 after (12 pages, both themes).
- **The JavaScript budget:** the globe and D6's filter chips load after the page settles; `network-health` went from 396.8 KB to about 300 KB (P261).

## 2. Evidence

The final round (`apps/web/.next-agents/lead-pw/final38.sh`, logs `t-*.log` in that folder), 7 Dec 2026:

| Check | Result |
| --- | --- |
| Web: typecheck, lint | Pass |
| Web: unit tests | 503 files, 3280 tests, all pass |
| Contract, emails | 144 and 510 tests, all pass |
| Web: mock build and live build | Pass |
| Browser: the new screens and every route | 298 of 299 pass; the one failure fixed and passed alone |
| Rule checks, whole repository | 7931 files, 0 problems |
| JavaScript budget | 78 of 79 routes pass; `/sign-in` is 305.1 KB of 305 (P262) |

- **The one browser failure** was J5's test-and-save: the test's lookup also matched the screen-reader copy of the "saved" message. The lookup is now exact.
- **No design look at the end:** on your instruction of 7 Dec 2026 to cut testing, the lead's screenshot pass over the new pages was not run.

**Tool directives:** none added.

## 3. Definition of done

- **Done:** each screen sits behind its flag and has its states in the scenario switcher; the specs, the traceability matrix and `PROGRESS.md` are updated; the security review has no open failure.
- **Not done:**
  - Widths 1920, 1280, 1024 and 768 were not checked; only 1440 and 390.
  - No design reviewer run, and no look by eye at the new pages as a set, including whether the two map views draw as intended.
  - The alignment check (`align.mjs`) was not rerun after the last header and Worklist edits.
  - `/sign-in` is about 100 bytes over its size limit.
  - Some acceptance criteria have no test, and some spec details were built differently; both are listed per screen in `notes.md`.
  - The specs' own open questions are not settled; the build follows each recommendation.
  - No real API and no map tiles: both come with the backend.

## 4. Decisions for you

All are in 02c §21. The recommendation is (a) in each; for P261, (b) can follow later.

| ID | Decision | Recommended |
| --- | --- | --- |
| P261 | The budget passes because the globe and D6's chips load later. People still download them | Keep for now; load D6's chips on first use in a later batch |
| P262 | Sign-in's budget | Trim to fit rather than raise the limit |
| P263 | Fresh two-step check for J15's new key and connect | Keep it |
| P264 | J19 refuses a licence older than the one in force | Refuse |
| P265 | The readability changes to the redesign's look | Keep them |
| P266 | Every filter control 40 high | Keep |
| P267 | Compliance packs in G1's list | Add in a later batch |
| P268 | New kit parts: `FilterBar`, `MapPanel`, chart markers, an optional action on `NotEnoughData` | Keep |
| P269 | The contract's proposed choices and the builders' copy | Keep |

**Deletions that need your yes:**

- `apps/web/src/components/media/ambient-video-chunk.tsx` (unused, from a failed try)
- `apps/web/e2e/k14-debug.spec.ts` (an emptied debug file)
- `features/analyses/components/stat-card.tsx` and `features/reports/components/report-stat-card.tsx` (P259, unused)

## 5. Problems found

- **The budget gate counts only what loads before the network goes quiet,** so code fetched 2 s later is not counted.
- **Builders broke the editing rule** (Write and Edit only) several times, with `sed`, heredocs or small scripts: D6, G3, J15 and the alignment and budget agents.
- **The dev server does not start on this machine now:** the operating system's file watch limit is reached. A built copy of the app runs instead.
- **Two contrast failures (D3 and D9) stopped appearing** on a fresh build with no change aimed at them; the cause is not proven.
- **Unit tests with long forms time out on a loaded machine** (20 s); they pass when the machine is quiet.
- **The stop gate allows the web tests 4 minutes,** and the suite took 8 with two workers. It now reports a failure when the machine is busy.
- **From 7 Dec 2026, testing is lighter on your instruction:** unit tests, typecheck, lint and rule checks per batch; browser tests, the size budget and design looks only when you ask or before a release.

## 6. Next step

Batch 3.9, the two V2 screens D13 and D14 behind flags (10 §4), about half a day. It ends Phase 3; Phase 4, the backend, follows (10b).

## 7. Files

- **Web, new screens:** `apps/web/src/features/` (`worklist`, `network`, `changes`, `ask`, `knowledge`, `reports`, `manager`, `admin`, `field`), their route files under `src/app/(app)/`, their messages in `messages/en/` and their specs in `apps/web/e2e/`.
- **Web, shared:** `components/data-viz/map-panel.tsx` and parts, `components/ui/filter-bar.tsx` and `filter-slot.tsx`, `components/media/` (deferred globe), `lib/store/write-fingerprint.ts`, `styles/scrim.css`.
- **Tokens:** `packages/tokens/src/tokens.json` and `docs/design/tokens.json`.
- **Contract:** `packages/contracts/openapi/`, `generated/`, `test/`.
- **Checks:** `scripts/checks/data-routes.json`, `config.mjs`, `lib/rule-size.mjs`, `self-test.mjs`.
- **Docs:** `reviews/3.8/`, `adr/0025-batch-3-8-v1-screens.md`, `02c` §21, `00-README.md`, `12-traceability.md`, `PROGRESS.md` and the 24 screen specs.

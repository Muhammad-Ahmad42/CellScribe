# Batch 2.3 report · the kit and its gallery

21 Nov 2026. Phase 2, frontend foundation. The record of decisions is [ADR 0013](../../adr/0013-batch-2-3-kit-and-gallery.md). **Approved by the user on 21 Nov 2026,** with ADR 0013, P138 to P143 as recommended ([02c §6](../../02c-decisions-step-1c-emails.md)) and the reference's 1 px quirks accepted; P138, P139, P141 and P143 are applied first in batch 2.4 (backlog B51). Nothing of 2.3 is committed; you commit 2.1 and 2.2 yourself.

## 1. What was done

- **The kit** (05 §10 and §10.1; P57, P64, P65, P95, P104) in `apps/web/src/components/`: about 100 parts in `ui`, `data-viz`, `layout`, `overlays`, `feedback` and `media`, each with its variants and states, and unit tests beside it.
  - Behaviour from Radix through the one `radix-ui` package; native checkboxes (P44); charts on d3-scale and d3-shape.
  - Every part spreads its remaining props onto its root and merges a caller's class.
  - Not built, by plan: AppShell (C1, batch 2.4) and SafeEmailBody (F5, P131).
- **The icons:** 58 board icons under one `Icon`: 21 drawn by lucide exactly, 37 with the export's own shapes. `eye-off` is added from lucide for the show-password button (inferred).
- **Styling helpers:** `tv` with a merge that knows the token names, so `text-label` (a size) and `text-text-muted` (a colour) both survive.
- **Pinned states:** `hover:`, `active:` and `focus-visible:` also match `data-demo`, so the gallery pins a state without demo code in the kit.
- **Copy:** next-intl with one locale; each message file's path is its namespace; client parts take their words as props. The loader takes only listed locales.
- **The gallery:**
  - `/gallery/<board>` redraws each of the ten foundation boards from kit parts and gallery tokens (`--doc-*`, one file per board), and `/gallery/additions` shows the parts no board draws.
  - The `(dev)` layout answers 404 unless the build was set to mock data (fail closed).
- **The visual diff:** `scripts/reference/capture-gallery.mjs` captures every board in both themes with the reference's own Playwright and Chromium and compares it with the export's screenshot (tolerance 0.1 %, P13).
- **Security:**
  - Runtime style elements (Radix's scroll lock) carry the request's nonce.
  - The proxy now runs on every page request: prefetches skipped it before, so a forged `x-nonce` got a page without a policy.
- **Two reviews.**
  - **Security:** 1 medium and 3 low findings, all fixed; the licence note is on ADR 0006's list for the lawyer's review.
  - **Design:** 22 findings; after the fixes and a re-review, everything is closed except the decisions in §3 and one low finding that is a quirk of the reference (§4).
- **Documents:** ADR 0013, 05 §10 and §10.1, 11 (the gallery's build), 12 and 12b, 02c §6, the backlog (B43 to B50), `PROGRESS.md`.

## 2. Evidence

- **Visual diff,** all 20 captures, fresh build, `reviews/2.3/gallery/` (captures; `diff/` red-marked differences; `results-all.json`):

  | Board | Midnight | Daylight |
  | --- | --- | --- |
  | Colour | 0.008 % | 0.007 % |
  | Type | 0.089 % | 0.087 % |
  | Spacing, shape and layout | 0.000 % | 0.000 % |
  | Glass | **1.998 %** (P138) | 0.027 % |
  | Buttons | 0.000 % | 0.000 % |
  | Inputs | 0.008 % | 0.018 % |
  | Cards | 0.031 % | 0.032 % |
  | Tables | 0.007 % | 0.011 % |
  | Dialogs and feedback | 0.046 % | 0.045 % |
  | Navigation | 0.044 % | 0.044 % |

  Glass Midnight's difference is only the text the export draws pale on white (now readable) and the blurred dialog above it, which shifts by at most 4 levels.
- **Unit tests:** `apps/web` 332 passed, 0 failed (96 files); `packages/tokens` 11 passed.
- **Browser tests** (production build, this machine's Chrome, **not the pinned image**): 37 passed, 1 failed.
  - Axe on the 11 gallery pages in both themes: 21 of 22 pass. The failure is P139 (one Critical pill, 4.31:1).
  - Keyboard: dialog, confirm dialog, drawer and menu take focus in, Escape returns it; no policy violation when a dialog opens.
  - The 2.1 and 2.2 tests, and the new forged-prefetch test.
- **Rule checks:** 1,103 files, 0 problems, no tool directives. Self-test 31 of 31 (one new case: a pixel size after an underscore); hook proofs 54 of 54.
- **Typecheck, lint, Prettier:** clean in `apps/web` and `packages/tokens`; the build passes.
- **First-load JavaScript (gzip):** `/` 181 KB against the 200 KB budget. The gallery route loads about 280 KB; it is development-only (B47).
- **Audit:** `pnpm audit --prod`: no known vulnerabilities.
- **Reviews:** security, 0 open; the security fixes are checked by the forged-prefetch browser test and unit tests of the gate and the locale list.
- **Design re-review:** 20 of 22 findings closed; it found the new clickable Card had no focus ring (fixed afterwards: a focus ring, and its demo is now a link; unit test and axe pass, not re-reviewed). The low finding on 1 px offsets is explained in §4 as quirks of the reference and is left for your approval.

**Definition of done.** Not every line is true yet:
- Accessibility: one serious violation remains until P139 is decided.
- Reference match: Glass Midnight is over the tolerance until P138 is decided.
- Design reviewer: its last open finding (the 1 px offsets) waits for your acceptance as a quirk of the reference.
- The captures ran on the reference's own Chromium, not in the pinned image (approved; B49).
- Screens, the scenario switcher and the five breakpoints do not apply: this batch has no screens.

## 3. Decisions needed

| Decision | Options | Recommendation |
| --- | --- | --- |
| **P138 · The export's light stage on the Midnight Glass board** draws its text in Midnight's pale colour on white (1.13:1), in the reference capture itself. The gallery fixes it, so Glass Midnight reads 2.0 % | (a) Keep the fix; judge Glass Midnight without that text.<br>(b) Match the export; skip the contrast check on that stage | (a) |
| **P139 · The Critical pill on a selected Midnight row** reaches 4.31:1: its soft fill is see-through, so the selection tint shows under it. The export draws the same | (a) A pill in a selected row keeps the panel colour under its tint (existing tokens).<br>(b) A brighter critical text for Midnight (a new value).<br>(c) Accept 4.31:1 | (a) |
| **P140 · Kit parts beyond 05's list:** the Menu choice item (the theme choice in a menu) and the chart parts shared by the three charts | (a) Approve as built.<br>(b) Fold them into their users | (a) |
| **P141 · Values with no token:** every overlay and the skip link share `--z-dialog`; four chart sizes are constants in code; LoadingState's 40 block borrows `h-control` | (a) Add them to the tokens at the start of 2.4.<br>(b) Keep them | (a) |
| **P142 · The select-all checkbox's mixed state** (E6); P44 named Radix for it | (a) The native checkbox's `indeterminate`, same look.<br>(b) Radix for that one box | (a), built with E6 |
| **P143 · Status pills without an icon.** Rule 9 wants icon and word; the Glass board's list draws pills without, as the export does | (a) Require the icon by type; Glass moves further from its capture.<br>(b) Keep it optional; the review keeps the rule | (a) |
| **The reference's 1 px quirks** (§4): the export's uncentred icons in narrow buttons and its overflowing laptop rail | (a) Accept them; the kit centres the icons and keeps a full-height rail.<br>(b) Copy them | (a) |
| **The batch itself** | Approve batch 2.3 and ADR 0013 | Approve |
| **Docker access** (a step for you) | `sudo usermod -aG docker $USER`, then sign in again, so the captures can re-run in the pinned image (B49) | When convenient |

## 4. Problems found in the sources or the reference

- The export's Glass board puts a Daylight stage in the Midnight board without resetting its text colour (P138).
- The export's selected table row lowers the Critical pill below 4.5:1 (P139).
- The export's Glass status list draws status pills without icons (P143).
- The export's account button names itself "Your account" while showing initials, which fails "label in name"; the gallery names the avatar instead.
- The export never resets a button's inline padding, so the icon in its 20 px chip remove and 24 px small icon buttons sits 3 px off-centre; the kit centres it (Inputs and Tables boards, inside the tolerance).
- The export's laptop rail overflows its stage by about 2 px and Chromium shrinks every item slightly; the kit's icons sit 1.75 px higher there (Navigation board, inside the tolerance).
- The export has no placeholder rule for `cs-textarea`, so its placeholder takes the browser's colour; the kit keeps the muted placeholder.
- D1 and D4 draw partial data as a warning banner, 05 §11 and the Cards board as a strip item; the kit has the strip item, and the banner is composed from `Banner`.
- D4 puts the trend chart's period switch in the card head, 05 §10 in the chart; the chart's switch is optional.
- A8 says its card holds `EmptyState`; in the kit the card is the caller's.
- 05 §10.1 named no theme choice inside a menu, which the Glass board draws (P140).

## 5. Proposed next step

Batch 2.4, the app frame C1, on "go" (not started). Opus, with a design review; about 1 day (10 §3). Scope:

- P141's tokens first, if approved.
- AppShell with the rail, top bar, sheet and bottom bar; the settings menu (P71); O1 to O4 and O14; page transitions; every route of 06b stubbed, so navigation works end to end.
- The shell parts the boards drew around the kit (B43): the rail tooltips, the IconButton's rail and account forms, the top bar's scrolled glass, one root Tooltip provider, SessionEnding's mount.
- Contrast of text over the image ground under each panel (B48).

## 6. Files created or changed

- **`apps/web/src/components/`** (new): `ui/` with `icons/`, `data-viz/`, `layout/`, `overlays/`, `feedback/`, `media/responsive-image.tsx`, and their tests.
- **`apps/web/src/dev/gallery/`** (new): the board registry, the frame, one folder per board and `additions/`.
- **`apps/web/src/app/`:** `layout.tsx`; `(dev)/layout.tsx`, `(dev)/gallery/[board]/page.tsx` and `(dev)/gallery/additions/page.tsx` (new).
- **`apps/web/src/` other:** `proxy.ts`; `config/data-source.ts` and its test (new); `i18n/` (new: `messages.ts`, `request.ts`, a test); `lib/styling/variants.ts` and its test (new); `lib/security/style-nonce.tsx` and its test (new); `lib/theme/appearance.ts`; `styles/globals.css`.
- **`apps/web/` config:** `package.json`, `next.config.ts`, `eslint.config.mjs`, `playwright.config.ts`, `vitest.setup.ts`, `env.example` (new), `lint/` (`bans.mjs`, `boundaries.mjs`, `restrictions.mjs`, `syntax-bans.mjs`, `tailwind.mjs`); `messages/en/` (new); `AGENTS.md` (written by `next dev`).
- **`apps/web/e2e/`:** `gallery-a11y.spec.ts`, `gallery-keyboard.spec.ts` (new); `scaffold.spec.ts`.
- **`packages/tokens/`:** `src/source.ts`, `src/outputs.ts`, `src/tokens.json` (`--spacing-rail-items`), `src/gallery/` (new, 12 files), `package.json`, `generated/`.
- **Root and scripts:** `.gitignore`; `pnpm-lock.yaml` (generated); `scripts/reference/capture-gallery.mjs` (new); `scripts/design/map-icons.mjs`; `scripts/checks/config.mjs`, `lib/rule-styling.mjs`, `self-test.mjs`.
- **`docs/`:** `implementation/adr/0013` (new), `adr/0006`; `05-design-system.md`, `05b-component-tokens.md`, `11-test-plan.md`, `12-traceability.md`, `12b-…`; `02c-…` (§6); `00-README.md`, `backlog.md`, `PROGRESS.md`; `reviews/2.3/` (the briefs, the gallery captures, this report); `design/icons.md`.

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Plan, core parts, icons, styling helpers, copy, the gallery frame and the visual diff; the review fixes for the menus, overlays, accessibility and the proxy; ADR and documents | Opus 5.5 (main thread) | Design and security reviewers |
| Component families (inputs, tables, charts, layout, overlays) and the ten boards | Opus 5.5 (agents, one family or board each) | Main thread; design reviewer |
| The parts no board draws; props and class pass-through; the missing variants | Sonnet 5.5 (agents) | Main thread; design re-review |
| Design review and re-review; security review | Opus 5.5 (`design-reviewer`, `security-reviewer`) | Main thread checked each finding |

## Tool directives used

None.

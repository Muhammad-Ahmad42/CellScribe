# Batch 2.2 report · tokens, fonts and themes

20–21 Nov 2026. Phase 2, frontend foundation. The record of decisions is [ADR 0012](../../adr/0012-batch-2-2-tokens-and-themes.md) (proposed). Nothing of 2.2 is committed; batch 2.1's commit waits for a Git author identity.

## 1. What was done

- **`packages/tokens`** (P31): one JSON source of 542 tokens, holding:
  - both themes and the image ground;
  - solid surfaces and reduced motion;
  - keyframes, gallery values and script keys.

  A generator writes the Tailwind theme, the gallery variables, a TypeScript object, and the Daylight values for emails and both themes for the phone, resolved to plain values.
- **The Tailwind 4 theme**:
  - `@theme static` with every default switched off, so only token classes exist;
  - a zero spacing step (inferred);
  - shadows outside the namespace, so only `shadow-(--shadow-…)` exists and follows the theme.
- **Four stored appearances** (Midnight or Daylight, glass or solid surfaces, P43), set before first paint by next-themes with the document's nonce. The image ground and the theme sit on `<html>`.
- **Fonts** (P15, Fontsource) served from our own origin with the export's unicode ranges:
  - Inter and JetBrains Mono, Latin and Latin Extended;
  - Noto Sans Arabic, which leads the stack.
- **The ground and `AmbientBackground`:**
  - MED-1 through next/image, fixed behind the page;
  - hidden in Daylight, under solid surfaces and under reduced transparency;
  - an optional video gated by width, motion, transparency, data saver and theme, and paused on a hidden tab.
- **Motion:**
  - presets of 05 §8 and their reduced forms, picked by `useMotionPreset`;
  - Motion's features load after first paint, saving 34 KB on every route.
- **The policy** for P133 (`data:` images) and P134 (style attributes only).
- **Rule L16** (`eslint-plugin-better-tailwindcss`) refuses unknown classes, board-only colours, bare numbers and named shadows; it works from the repository root.
- **Boundaries:**
  - every element is anchored at the repository root;
  - styles and the token package are elements;
  - new bans on inline styles, `next-themes` outside `lib/theme`, and other workspace packages.
- **The icon table** `docs/design/icons.md`: 58 icons, 21 exact lucide matches; the filled and dashed status marks stay local.
- **Two reviews:**
  - the design review found 1 blocking issue and 6 to fix;
  - the security review found 5 to fix and 6 notes.

  All are fixed, except three decisions for you (§3) and S5, which P129 already settled.

## 2. Evidence

- **Rule checks:** `run-checks.mjs --all --directives`: 658 files, 0 problems, no tool directives. The self-test passes 30 of 30, and the hook proofs 52 of 52.
- **Typecheck and lint:** both pass in `apps/web` and `packages/tokens`.
- **Unit tests:**
  - `packages/tokens`: 11 passed, 0 failed. They cover the 84 tokens of each theme and the three image overrides against `tokens.json`, every 05b name, no negative spacing, the generated files current, and the colour mixes.
  - `apps/web`: 27 passed, 0 failed. They cover the Tailwind compile (stray classes produce nothing, token classes read variables), the appearance names, the provider's nonce after a re-render, the ground, the video's conditions and pause, the motion presets, and the policy.
- **Browser tests:** 10 passed, 0 failed, on the production build:
  - the default ground;
  - Daylight and solid surfaces set before hydration;
  - reduced transparency and reduced motion;
  - Inter from our own origin;
  - the 2.1 header, nonce and no-violation tests.

  They ran on this machine's Chrome, **not in the pinned image** (Docker access).
- **Lint cases:** 109 of 109 as expected:
  - 36 from 2.1's first review;
  - 46 follow-up probes;
  - 14 boundary cases on real files, including a `packages` folder inside a feature;
  - 13 new probes for 2.2.
- **First-load JavaScript:** 188 KB with gzip, 163 KB with brotli, against the 200 KB budget; CSS 7 KB.
- **Audit:** no known vulnerabilities.
- **Screens, pixel diffs, accessibility:** none in this batch; the gallery is 2.3.
- **Reviews:** `reviews/2.2/design.md` and `reviews/2.2/security.md`.

## 3. Decisions needed

| Decision | Options | Recommendation |
| --- | --- | --- |
| **P135 · How the ground is served while it is the export's file.** next/image re-encodes it, so 3.1's exact diffs would fail on the ground and every glass panel | (a) The original file (`unoptimized`) until G1 replaces it; phones download 279 KB.<br>(b) Optimised widths, with the ground masked in the diffs | (a) |
| **P136 · The ground stays put while the page scrolls**; the export's scrolls and is scaled to the page | (a) Fixed, as built.<br>(b) Scroll, as the export does | (a) |
| **P137 · The after-edit hook's lint budget.** One file now takes 4.2 s and the hook allows 1.8 s, so the hook stopped linting; the stop-gate still does | (a) 8 s, with a visible note when lint is cut off.<br>(b) Leave it | (a) |
| **The batch itself** | Approve batch 2.2 and ADR 0012; then the local commit, after 2.1's | Approve |
| **Git identity** (a step for you) | Set `user.name` and `user.email` for this repository; 2.1's 450 files are staged, and 2.2's changes stay out of that commit | Then say "commit" |
| **Docker access** (a step for you) | `sudo usermod -aG docker $USER`, then sign in again; 2.3's gallery diffs need the pinned image | Before 2.3 |

## 4. Problems found in the sources or the reference

- 05b writes negative margins as negative values in the rows of the tokens they negate. My first draft copied the signs (the review's blocking finding); the source now holds positives, and a test guards them.
- 05 §2.2 expected `p-0` and `min-w-0` to survive the token-only theme; they need a zero token.
- 05 §2.2's shadow utilities copy Daylight's values, as the section foresaw, so 05 §10 and 05b named classes that cannot switch theme. Both now name the variable form.
- 05 §9 counted 60 icons; there are 58 by shape on the 24 grid.
- next-themes' pre-paint script ignores its own value mapping for data attributes; the design avoids the mapping.
- The export's ground scrolls with the page (P136).

## 5. Proposed next step

Batch 2.3, on "go" (not started). Opus for the complex parts (Table, Dialog, Drawer, Menu, charts), Sonnet for the simple ones; design review; 1½ to 2 days (10 §3). Scope:

- The kit of 05 §10 and §10.1 (P57, P64, P65, P95, P104).
- The `grid-fit` and figure recipes.
- `tailwind-variants` in `lib/styling`.
- Each icon checked by render against its lucide candidate (B1).
- A gallery page that redraws each foundation board, compared with its capture in both themes, which needs the pinned image.

## 6. Files created or changed

- **`packages/tokens`** (new):
  - `package.json` and `tsconfig.json`;
  - `src/` (`tokens.json`, `source.ts`, `css.ts`, `colour.ts`, `resolve.ts`, `outputs.ts`);
  - `scripts/generate.ts`, `generated/` (five outputs) and `test/` (three files).
- **`apps/web` config:** `package.json`, `next.config.ts`, `postcss.config.mjs` (new), `eslint.config.mjs`, `vitest.setup.ts`; `lint/bans.mjs`, `lint/syntax-bans.mjs`, `lint/restrictions.mjs`, `lint/boundaries.mjs`, `lint/tailwind.mjs` (new).
- **`apps/web/src`:**
  - `app/layout.tsx`;
  - `styles/` (`globals.css`, `fonts.ts`, `motion.ts`, `theme.test.ts`);
  - `lib/theme/` (four files and two tests);
  - `lib/motion/` (three files and a test);
  - `components/media/` (the ground, the video, its hook, the image and three tests);
  - `lib/security/content-security-policy.ts` and its test.
- **`apps/web/e2e`:** `theme.spec.ts` (new) and `scaffold.spec.ts`.
- **Root:** `pnpm-lock.yaml` (generated); `scripts/design/map-icons.mjs` (new).
- **`docs`:**
  - `design/icons.md` (new) and `design/README.md`;
  - `implementation/adr/0012` (new) and `adr/0005`, `0006`, `0011`;
  - `05-design-system.md`, `05b-component-tokens.md`, `06-frontend-architecture.md`;
  - `02c-decisions-step-1c-emails.md` (§5), `backlog.md`, `00-README.md`, `PROGRESS.md`;
  - `reviews/2.2/` (this report and the two reviews).

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| The token package, theme, fonts, ground, motion, lint, fixes, ADR 0012, this report | Opus 5.5 (main thread) | `design-reviewer` and `security-reviewer` (Opus 5.5) |
| Design and security reviews | Opus 5.5 (agents) | Main thread, by the tests and lint cases above |

## Tool directives used

None.

## Definition of done

- Screens, states and breakpoints: not applicable, since this batch has none.
- Typecheck, lint, unit and browser tests pass. The browser tests ran on the local Chrome, **not in the pinned image**.
- Comment, size and token rules: pass on every file.
- Specs, PROGRESS and backlog are updated. No row of the traceability matrix names the foundation, so 12 is unchanged.
- Reviewers:
  - The design reviewer's blocking finding and five of its six fixes are closed. The sixth (S3) is P135.
  - The security reviewer's findings are closed (S5 by P129).
  - Neither has re-reviewed the fixes. They are verified by the 38 unit tests, 10 browser tests and 109 lint cases.

# Batch 2.3 · the brief for kit builders

Read this before writing any kit component. The project rules are in `CLAUDE.md` (short) and `CELLSCRIBE_MASTER_PROMPT.md` (full); the kit rules are in `.claude/skills/ui-kit/SKILL.md`. Where they differ from this brief, they win.

## Where things are

- **The source of every look:**
  - the export's stylesheet, `reference/extracted/cs-foundation.css`;
  - the clean boards in `reference/extracted/boards/*.html`;
  - their screenshots in `reference/screenshots/<board>--midnight.png` and `--daylight.png`.

  `reference/` is read-only.
- **The token utilities per component:** `docs/implementation/05-design-system.md` §10 and §10.1. Every value's token is in `05b-component-tokens.md`; the token source is `packages/tokens/src/tokens.json`.
- **Core parts, already built and tested** in `apps/web/src/components/ui/`:
  - `Icon` (names in `icons/glyphs.ts`);
  - `Button` and `IconButton`;
  - `Card`, `CardHead` and `Divider`;
  - `Pill`, `Tag`, `Kbd`, `TextLink`;
  - `Banner`, `Skeleton`, `Avatar`, `Confidence`, `VisuallyHidden`.

  Also `components/data-viz/meter-fill.tsx`. Use them; do not rebuild them. If one needs a change, say so in your report instead of editing it.

## How a component is written

- **Folder:** `components/ui`, `data-viz`, `layout`, `overlays`, `feedback` or `media` (05 §10).
- **File:** one component per file, kebab-case, under 150 lines (200 at most), functions under 40.
- **No comments,** except exactly one closing line at the end of the file saying what it does.
- **Styling:** Tailwind utilities only, composed with `tv` from `@/lib/styling/variants`; merge a caller's `className` through `tv` or `mergeClasses`.
  - **Tokens only.** No literal colour, size or duration in a class, not even inside `[...]`; `var(--…)` and `(--…)` forms are fine.
  - **Shadows:** written `shadow-(--shadow-name)`.
  - **Logical utilities only:** `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`.
  - **No new values.** A value with no token stops you: report it with where it is used. Never invent a token.
- **Pinned states:** the export's `is-hover`, `is-focus` and `is-pressed` become `hover:`, `focus-visible:focus-ring` and `active:`. Those variants also match `data-demo="hover"`, `"focus"` and `"pressed"`, which the gallery sets to pin a state.
  - Every component spreads its remaining props onto its root element, so `data-demo` reaches it.
  - `.is-error` is `aria-invalid`, `.is-disabled` the `disabled` attribute, `.is-selected` `aria-selected`.
- **Behaviour:** dialog, dropdown menu, popover, tooltip, tabs, switch, select, scroll area and toast come from Radix, through the one package: `import { Dialog } from "radix-ui"`, then `Dialog.Root` and so on. Checkboxes are the native input tinted with `accent-primary` (P44).
- **Copy:** components take every word as a prop. No string literal in JSX (lint rule); the gallery passes words from `apps/web/messages/en/`.
- **Icons:** `<Icon name="…" size="sm|md|lg|xl|pill" />`. An icon-only control has a label.
- **Accessibility:**
  - a visible focus ring;
  - full keyboard use;
  - the right role and name;
  - status as icon plus word;
  - targets of 24 with a mouse;
  - reduced motion respected: use `useMotionPreset` from `@/lib/motion/use-motion-preset` for Motion animations; CSS transitions read the duration tokens, which drop to 0 under reduced motion.
- **The image ground:** a component never checks the ground. The tokens swap under it: use `bg-panel`, `border-border`, `bg-control-fill`, `border-control-edge`, `bg-table-head` and the like, as 05 §10 says.
- **Imports:** `@/…` only.
  - A component may import `@/components`, `@/lib`, `@/config`, `@/styles` and `@cellscribe/tokens`.
  - It may not import `features`, `app` or `dev`, or `next-themes`.
  - No inline `style` except computed geometry in `components/data-viz`.
- **Tests:** a `*.test.tsx` beside each component, covering behaviour, states and roles with Testing Library. Words in tests may be literals.

## Checks to run before you report

From `apps/web`:

- `node node_modules/eslint/bin/eslint.js <your files>`
- `pnpm run --silent typecheck`
- `pnpm exec vitest run <your folder>`

From the repository root: `node scripts/checks/run-checks.mjs <your files>`. The after-edit hook also formats and lints each file you write; fix what it reports at once.

Never run `npx`, `curl`, `wget`, `pnpm add` or `pnpm dlx`: the project's settings make each of them stop and ask the user. Use `pnpm exec <tool>` or `node node_modules/<tool>/...` instead, and Node's `fetch` for HTTP.

## Never

- Install anything.
- Commit, push, or edit `reference/`, `docs/sources/`, lock files or `.env` files.
- Edit files outside the ones your task names.

If you need a decision, stop and put it in your report with options and a recommendation.

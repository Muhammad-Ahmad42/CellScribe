---
name: ui-kit
description: How to add or change a component in the CellScribe kit. Use when porting a class from the design export, adding a variant, or proposing a component the kit lacks.
---

# Adding or changing a kit component

The kit lives in `apps/web/src/components/`: `ui/`, `data-viz/`, `layout/`, `overlays/`, `feedback/` and `media/`. Every component comes from a class in the export; the map is in `docs/design/components.md`.

## Before you start

- Search the kit. Never create two components that do the same thing under different names.
- A component the export does not have is a **proposal**: name, purpose, variants, and the board it extends. It needs the user's approval, and it joins the gallery before any screen uses it.

## Steps

1. **Read the class** in `reference/extracted/cs-foundation.css` and its board in `reference/extracted/boards/`. Look at the board's screenshot in both themes.
2. **Tailwind utilities** (ADR 0008). The component's own classes reproduce the export class exactly; there is no stylesheet beside it:
   - the same properties, through theme tokens; variants and sizes composed with the variant helper, conflicts settled with the merge helper;
   - logical utilities in place of left and right (`ms-`, `pe-`, `end-`, `text-start`);
   - no literal colour, size or duration, in a utility or inside an arbitrary value; `var(--…)` is fine. A value with no token is a decision for the user (see `docs/design/literal-values.md`);
   - no important modifier. The export's hover, focus and pressed demo classes become `hover:`, `focus-visible:` and `active:` variants.
3. **Component.** One component per file, PascalCase, typed props, no `any`. Variants and sizes are props that pick classes; they match the export's modifier classes exactly. Presentational components take props and raise events; they fetch nothing.
4. **Behaviour.** Dialog, dropdown menu, popover, tooltip, tabs, switch, select, scroll area and toast come from Radix UI, styled to match the export. Checkboxes are the browser's own input tinted with the accent colour, as the export draws them (P44).
5. **Ground.** On the Midnight image ground the component turns to glass through the ground provider, not through its own rules (see the `motion-and-effects` skill).
6. **Icons.** lucide-react at stroke 1.75, sizes 14, 16, 20 and 24.
7. **Accessibility checklist.**
   - A visible focus ring from the `--focus-ring` token, 2 px with a 2 px offset.
   - Full keyboard use; the right role and label; icon-only buttons are labelled.
   - Contrast of 4.5:1 for text and 3:1 for interface parts, in both themes.
   - Targets of at least 24 px with a mouse and 44 px on touch.
   - Status never by colour alone: an icon plus a word.
   - Reduced motion and reduced transparency respected.
8. **Gallery entry.** Add the component to the gallery page with every variant, size and state, laid out like its foundation board.
9. **Tests.** A unit test for behaviour and states, and an axe check on the gallery entry.
10. **Visual diff.** Compare the gallery section with the foundation board's screenshot in both themes (see the `visual-qa` skill).

## Done when

The component matches its board in both themes, every state in the catalogue exists, the checks pass, and the catalogue in `docs/design/components.md` still describes it.

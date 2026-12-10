# ADR 0008 · Tailwind CSS for all styling

- **Status:** accepted (the user's instruction of 19 Nov 2026).
- **Replaces:** the master prompt's first styling rule: "component styles as CSS Modules ported 1:1 from the export's classes; Tailwind CSS for page layout and spacing only".

## Decision

- Tailwind CSS (version 4, ADR 0006) styles everything: pages, layout and every component.
- There are no CSS Modules and no hand-written component CSS.
- Plain CSS exists only in `apps/web/src/styles/`:
  - the Tailwind entry;
  - the design tokens as theme variables, for both themes and for the on-image ground;
  - the few recipes Tailwind cannot express directly, written as Tailwind `@utility` definitions.
- The export's tokens become the Tailwind theme. Tailwind's default palette, and any value that is not a token, are switched off, so a class can only produce a token value. The exact Tailwind 4 syntax is confirmed against its documentation at step 2.2.
- Theme switching stays on `data-theme`, with Midnight the default and Daylight the option. The theme tokens are custom properties redefined per theme, so colour utilities need no `dark:` variants.
- Each `cs-` class of the export becomes a component whose Tailwind classes reproduce its declarations through tokens. Variants and sizes are composed with a variant helper, and class conflicts are settled with a merge helper; both libraries are chosen at step 2.1, after the documentation check.
- The export's demo states (`is-hover`, `is-focus`, `is-pressed`) become `hover:`, `focus-visible:` and `active:` variants.
- An arbitrary value may reference a token (`var(--…)`) but never hold a literal colour, size or duration.
- Logical utilities only: `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`.
- No `!important` and no Tailwind important modifier.
- No inline styles, except computed chart geometry.

## Beyond the web app

- **Emails** (React Email) use its Tailwind support with the same tokens; this is checked when the emails are built.
- **The field app** (Phase 7): NativeWind, chosen with group K and approved as P94 on 20 Nov 2026: NativeWind 5 on Tailwind 4, the web's major version, if it is stable when Phase 7 starts, and NativeWind 4 on Tailwind 3 if not. The shared token source (decision P31) feeds its theme, and the web's styling rules apply (06c §2, §8).

## Enforced by

- The rule checks in `scripts/checks/`, which the after-edit hook runs on every write. In the UI packages they refuse:
  - a CSS file outside `src/styles/`;
  - a literal colour, size or duration in a class string, which includes arbitrary values;
  - physical utilities;
  - the important modifier.
- ESLint rules for Tailwind (class order, unknown classes), chosen at step 2.1.
- Review: the design reviewer compares computed styles with the tokens and the reference screenshots.

## Consequences

- A component's look lives in its own file, in its classes; `docs/design/components.md` maps each export class to its component, and the design system spec (05) gives the utility mapping.
- The pixel match with the reference stays the test: the Tailwind classes must reproduce the export's computed values exactly.
- Decision P7 still applies: every literal value of the export gets a named token, now as a theme variable.
- Fewer files: no stylesheet beside each component.

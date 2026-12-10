---
name: build-screen
description: The step-by-step way to build a CellScribe screen from its spec, from reading the spec to the batch report. Use whenever a screen, overlay or page of an approved batch is implemented in apps/web.
---

# Building a screen

Build only screens in an approved batch. Work through the steps in order; do not skip one.

1. **Read the spec** in `docs/implementation/screens/`. Stop and ask if a section is empty or contradicts a decision.
2. **Reuse the kit.** Search `apps/web/src/components/` first. A component used by two features lives in `components/`. A missing kit component needs an approved proposal (see the `ui-kit` skill).
3. **Feature folder.** `apps/web/src/features/<feature>/` with `components/`, `hooks/`, `store/`, `services/`, `mocks/`, `schemas/` and `lib/`. One component per file, kebab-case file names.
4. **Contract, services, store, fixtures.** Follow the `mock-api` skill: add what the screen needs to the contract, generate the types, write the mock service and the fixtures, then the store.
5. **Route file.** Under `app/(app)/w/[workspaceId]/…` (organisation screens under `app/(app)/org/[organisationId]/…`, account screens under `app/(app)/account/…`), as `docs/implementation/06b-route-map.md` gives it. It only composes feature components. Add the screen to `config/navigation` (the one source for the rail, routes, breadcrumbs, capabilities and flags).
6. **All states.** Every state in the spec, with its exact copy, reachable through the scenario switcher. Loading is a skeleton in the page's own layout. An error says what failed, whether anything was lost, and offers a retry.
7. **Permissions and flags.** Hide or disable by capability as the spec says, never by comparing role names (ADR 0007, F3); a disabled action explains itself with the roles that hold it (`required_roles`). Put the release behind its flag.
8. **Responsive.** 1920, 1440, 1280, 1024, 768 and 390, as the spec says.
9. **Motion.** Presets only (see the `motion-and-effects` skill), each with a reduced-motion version.
10. **Copy.** Strings go in the message files (next-intl), in sentence case.
11. **Tests.** Unit tests for components, the store and the services; a flow test when the screen is part of a flow; an accessibility check. Titles carry the screen ID.
12. **Visual check.** Follow the `visual-qa` skill. For the six designed screens, compare with the reference in both themes.
13. **Report.** Use the `batch-report` skill.

## Rules that the hooks enforce

- No comments except one closing line per file. Files under 200 lines, functions under 40.
- Tailwind utilities only, no CSS Modules (ADR 0008). No hex values, pixel sizes or durations outside the token files, including inside arbitrary values. No inline styles except computed chart geometry. No important modifier. Logical utilities only.
- No `any`. Generated contract types are never edited.
- The two forbidden copy words never appear.

## Things that are easy to get wrong

- Components never import a service, Axios or a fixture; they read the store through selector hooks.
- Filters live in the URL (nuqs), not in a store. Form input lives in React Hook Form.
- Times show the workspace time zone with the zone named. Figures carry units and tabular numerals.
- Status is an icon plus a word. Confidence is a word with its percentage, such as "High · 82%".
- A note keeps facts computed by code apart from sentences written by the model, and shows its number check, "Data used" and "Not checked".
- Destructive actions confirm with O13; external sends confirm with O6. Typed input is never lost.

---
name: screen-spec
description: The CellScribe spec template and checklist for a screen, an overlay or an email. Use when writing or updating any file in docs/implementation/screens/.
---

# Writing a spec

One file per screen, overlay and email in `docs/implementation/screens/`, named `<ID>-<kebab-name>.md`. Start from [template.md](template.md) and fill all 13 sections in order. A builder must be able to build from the spec alone.

## Before writing

1. Read the item's row in the Screen Inventory, then the functions, rules and data behind it in the Product plan, the System Architecture and the Database and Interface Design.
2. Read the decisions in `docs/implementation/02-conflicts-and-decisions.md` and `PROGRESS.md`.
3. For a designed screen, read its clean board and look at its screenshots. For any other, pick the designed pattern it follows (see the `reference-design` skill).

## Rules

- **Labels.** confirmed (named in a source), inferred (a confirmed function cannot work without it), or decision (needs the user). Nothing is invented.
- **Roles.** Eight roles plus integration keys. Say who can see the screen and who can act, per action.
- **Release.** MVP, V1 or V2, as a feature flag. Parts of a screen can have a later release than the screen.
- **Data.** Every field has a type, a unit, a display format, an endpoint and a fixture. Times are in the workspace time zone with the zone named. Figures use tabular numerals. Missing is a dash with its reason, never zero.
- **Actions.** Each has a trigger, a result, a permission, a confirmation if needed, and success and failure feedback. Destructive actions confirm with O13; external sends confirm with O6.
- **States.** Pick from the eleven shared states and write the exact copy for each: loading, empty, error, no permission, partial data, not enough data, stale, waiting for approval, offline (field app), validation, success.
- **Copy.** Plain, short, sentence case. Buttons start with a verb and name the result. No "please", no "successfully".
- **Components.** Kit components only. A missing one is flagged as a proposal.
- **Acceptance criteria** are testable statements, each mapped to a test.

## Checklist before handing in

- [ ] All 13 sections are filled; nothing says "to be decided" without an open question at the end.
- [ ] Every data field names its endpoint and its fixture.
- [ ] Every action names its permission and its feedback.
- [ ] Every applicable state has its exact copy.
- [ ] Overlays (O IDs) and emails (M IDs) are listed.
- [ ] Behaviour is given for desktop, laptop, tablet and phone.
- [ ] Motion and accessibility notes are specific to this screen.
- [ ] The file is listed in `screens/INDEX.md` and is under about 400 lines.

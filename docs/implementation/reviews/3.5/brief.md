# Batch 3.5 · the brief: reports

Started on 27 Nov 2026, on the user's "go", in the same session as 3.4. The plan's row is 10 §4. It builds G1 Reports, G2 Report preview and O10 New report, plus four small fixes carried from 3.4 (P227's web side, F4's first row, two tests).

## The user's instruction for this and later phases (27 Nov 2026)

Move fast and test lightly.
- One Sonnet run per screen, run in parallel.
- Each builder tests at two widths, 1440 and 390, with unit tests and one flow spec per screen. Not the six-width and two-theme grid.
- The lead runs the full browser round once, at the end.
- Fixes are rechecked where they are made, not by a new full round.
- No deep reviews: a short look only where the batch needs one.

## Read first

- `CLAUDE.md`; your spec in full; `reviews/3.3/brief.md`, section "Built in wave 0".
- Models:
  - O9 and E6's report cards in `features/reports` (`reports-service`, the download store, `lib/save-file` now in `lib/files`);
  - E1 for a list with filters in the address;
  - O12 for a dialog with a form, a draft and the guard;
  - F6 for a list with an export.

## Rules

- B69: dialogs load through `useOpenedPart`.
- B70: `FailedInPlace` for 403 and 404.
- B73: glyph exports.
- `pathSegment` for paths, `displayName` for names from outside.
- Filters in the address. Only mock data.
- Install, download, commit and delete nothing. Use the Edit and Write tools, and single commands.
- If a command needs a permission prompt, do not wait: do it another way.

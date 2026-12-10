---
description: Write or update the spec of one CellScribe screen, overlay or email
argument-hint: <screen-id>
---

Write or update the spec for `$ARGUMENTS` (a screen A1 to K14, an overlay O1 to O16, or an email M1 to M10).

1. Find the item in the Screen Inventory (`docs/sources/markdown/screen-inventory-and-page-map.md`). If the ID does not exist, or the item waits for a decision, stop and say so.
2. Use the `screen-spec` skill and its template. For a designed screen, read its clean board and screenshots first.
3. Write `docs/implementation/screens/<ID>-<kebab-name>.md` and keep `docs/implementation/screens/INDEX.md` current. When updating, keep what is still true and say what changed.
4. Report: the file written, components proposed, the endpoints and fixtures the spec needs, and the open questions.

Write no application code.

---
description: Shortlist candidates for one CellScribe media slot
argument-hint: <slot>
---

Shortlist candidates for the media slot `$ARGUMENTS`. Download nothing.

1. Read the slot in `docs/implementation/09-media-plan.md`: purpose, mood words, size and format. If the slot is not in the plan, stop and say so.
2. Hand the search to the `media-curator` subagent, following the `media-pipeline` skill.
3. Return three candidates. For each: the source page, the author, the licence and whether it allows commercial use inside a product, the size, and why it fits the content rules (dark and calm, green-teal or neutral, no logos, no readable text, no recognisable faces).
4. Add the candidates to the slot's entry in the media plan.
5. Stop. A download needs the user's approval of a named candidate.

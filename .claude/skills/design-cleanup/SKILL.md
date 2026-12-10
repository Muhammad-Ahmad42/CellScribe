---
name: design-cleanup
description: Audit and clean up CellScribe screens for generic AI-made styling, weak icons, poor colour use, hard-to-read text, confusing workflow and extras that can go. Use when reviewing or tidying any UI in apps/web.
license: Apache 2.0 (reference files from pbakaus/impeccable, see LICENSE and NOTICE.md)
---

# Design cleanup

CellScribe is an operating tool: engineers come to finish a task. Scanning, consistency and clear next actions matter more than decoration.

The files in `reference/` come from `pbakaus/impeccable` 4.13.1, copied on 7 Dec 2026 with small wording changes. Its launcher, scripts and hooks are not installed: ignore any instruction there to run `impeccable` commands.

The project's rules in `CLAUDE.md` win over anything in `reference/`: tokens only, Tailwind utilities, WCAG 2.2 AA in both themes, plain copy. A change to the approved look (palette, type, layout of a designed screen) is proposed to the user first and recorded as a decision.

## Always read

- `reference/operate.md`: how task screens should behave.
- `reference/craft-floor.md`: the quality floor and the patterns that read as generated. Read it before any UI edit.

## Read for the job

| Job | File |
| --- | --- |
| Review a screen as a person would | `reference/critique.md`, `reference/critique-rubric.md` |
| Check contrast, keyboard, small screens | `reference/audit.md`, `reference/adapt.md` |
| Remove extras | `reference/distill.md`, `reference/quieter.md` |
| Colour | `reference/colorize.md` |
| Readability and hierarchy | `reference/typeset.md`, `reference/layout.md` |
| Labels, messages, workflow words | `reference/clarify.md` |
| Empty, error and edge states | `reference/harden.md` |
| Final pass | `reference/polish.md` |

## Order of work

1. Look at the rendered screen in both themes before judging it.
2. List findings with the file and line, grouped: icons, colour, readability, workflow, extras.
3. Fix shared tokens and kit parts first, then single screens.
4. Look again.

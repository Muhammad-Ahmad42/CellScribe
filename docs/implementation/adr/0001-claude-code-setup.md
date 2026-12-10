# ADR 0001 · Claude Code setup and the formats it relies on

- **Status:** accepted on recommendation with the user's "go" on 19 Nov 2026 (decisions P17 and P19).
- **Scope:** `CLAUDE.md`, `.claude/`, `.mcp.json` and `scripts/checks/`.

## Versions checked

| Item | Version | Checked against |
| --- | --- | --- |
| Claude Code on this machine | 2.1.322 | `claude --version` |
| Claude Code documentation | changelog entry 2.1.327 of 17 Nov 2026 | code.claude.com/docs: hooks, permissions, sub-agents, skills, mcp, memory |
| Settings schema | as shipped with 2.1.322 | the bundled settings schema |
| Node | 22.23.4 | runs the hooks and the checks |
| Playwright MCP server | `@playwright/mcp` 0.0.86 | npm registry |
| Context7 MCP server | `@upstash/context7-mcp` 4.7.3 | npm registry |

## Formats used

- **Hooks** are registered in `.claude/settings.json` under `SessionStart`, `PreToolUse`, `PostToolUse`, `Stop` and `PreCompact`. Each uses the exec form, `"command": "node"` with `"args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/<name>.mjs"]`, so no shell is involved and the same line works on Windows, macOS and Linux.
- **Hook input** is JSON on standard input. The hooks read `session_id`, `cwd`, `tool_input.command`, `tool_input.file_path`, `tool_input.notebook_path`, `tool_response.filePath`, `stop_hook_active` and `trigger`.
- **Exit codes.** 0 lets the action go ahead. 2 blocks it and returns the message on standard error to Claude: the tool call for `PreToolUse`, the end of the turn for `Stop`. On `PostToolUse` the tool has already run, and exit 2 hands Claude the problems to fix. `PreCompact` always exits 0, because exit 2 would block compaction; its standard output becomes instructions for the summary. `SessionStart` output is added to the context.
- **Asking instead of blocking.** A `PreToolUse` hook prints `hookSpecificOutput.permissionDecision: "ask"` to hand the decision to the user.
- **Matchers** are pipe lists: `Bash`, and `Write|Edit|MultiEdit|NotebookEdit`.
- **Permission rules.** `Bash(git push *)` with a space before the star. `Edit(path)` covers every file-writing tool; `Read(path)` covers reads. A leading `/` is relative to the project root; a bare file name matches at any depth. Deny wins over ask, and ask wins over allow.
- **Subagents** are `.claude/agents/<name>.md` with `name`, `description`, `tools`, `model` and `skills` in the frontmatter. Read-only reviewers list their tools; builders leave `tools` out so they also get the MCP tools.
- **Skills** are `.claude/skills/<name>/SKILL.md` with `name` and `description`; supporting files sit beside them.
- **Commands** are `.claude/commands/<name>.md` with `description`, `argument-hint` and `$ARGUMENTS`.
- **MCP servers** are listed in `.mcp.json` as stdio servers started with `npx`, pinned to exact versions.

## Decisions

1. **Hooks fail closed where they guard.** `guard-bash` and `guard-paths` set `onFailure: "block"`: if a guard cannot run, the action does not go ahead. The other hooks fail open.
2. **Time budget.** Every hook runs in under 50 ms in the proof. `after-edit` gives its formatter and linter a shared budget of 1.8 s and skips them when they are missing or too slow; `stop-gate` then runs them in full. `stop-gate` is the one hook that cannot stay under 2 s once packages exist, so its timeout is 600 s.
3. **Deleting files.** Build folders, temporary folders and `.gitkeep` placeholders may be deleted. Read-only folders, the whole project and anything outside the repository are blocked. Any other project file asks the user.
4. **Secrets.** Every file named `.env` or `.env.*` is blocked for reading, writing and shell use. The example file is therefore named `env.example`, with no leading dot.
5. **Read-only folders.** `reference/` and `docs/sources/` are blocked for the file tools and for shell writes. `docs/sources/INDEX.md` stays editable, because it is a hand-written index, not a source.
6. **Outside the repository.** File writes are blocked, except in the system temporary folder and in Claude's own folder under the home directory, which hold the scratchpad, plans and memory.
7. **Generated contract types** live in a folder named `generated`; the path guard blocks edits to it and the checks skip it.
8. **Rule checks** live in `scripts/checks/` and are used by `after-edit`, `stop-gate` and the command line. They cover rules 6.1, 6.2, 6.5, 6.6 and 6.10.
9. **Component functions.** The 40-line function limit is not applied to React component functions in component files; the 200-line file limit covers them. This reading of rule 6.2 needs the user's confirmation.
10. **Styling checks** apply to `apps/web`, `apps/field` and `packages/emails` only, and skip the token files. They allow no pixel literal at all; decision P7 may add exceptions to `ALLOWED_LITERALS`.

## Consequences

- A new session shows the progress at once, and a turn cannot end while the checks fail.
- The setup depends on Node being installed; nothing else is needed for the hooks.
- A change in the Claude Code formats means updating `.claude/settings.json` and this ADR together, then running `node scripts/checks/prove-hooks.mjs`.

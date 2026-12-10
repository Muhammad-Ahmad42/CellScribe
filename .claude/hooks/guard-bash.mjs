import { evaluate } from "./lib/bash-rules.mjs";
import { ask, block, projectRoot, readInput } from "./lib/hook-io.mjs";

const input = await readInput();
const command = input.tool_input?.command;
if (typeof command === "string" && command.trim()) {
  const verdict = evaluate(command, input.cwd ?? projectRoot);
  if (verdict?.level === "block") block(`Blocked by guard-bash: ${verdict.reason}.`);
  if (verdict?.level === "ask") ask(`guard-bash: ${verdict.reason}.`);
}
// PreToolUse hook for Bash: blocks destructive commands, global installs, piped downloads and .env access.

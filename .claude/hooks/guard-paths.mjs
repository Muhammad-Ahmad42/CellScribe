import { block, projectRoot, readInput } from "./lib/hook-io.mjs";
import { locate, writeBlockReason } from "./lib/paths.mjs";

const input = await readInput();
const target = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
if (typeof target === "string" && target) {
  const place = locate(target, input.cwd ?? projectRoot);
  if (place.zone === "outside") {
    block(`Blocked by guard-paths: "${target}" is outside the repository. Write inside the project, or ask the user.`);
  }
  const reason = place.zone === "repo" ? writeBlockReason(place.path) : null;
  if (reason) block(`Blocked by guard-paths: "${place.path}" cannot be edited: ${reason}.`);
}
// PreToolUse hook for file writes: blocks read-only folders, lock files, generated files, secrets and outside paths.

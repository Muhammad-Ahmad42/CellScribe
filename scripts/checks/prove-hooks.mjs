import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { BAD_FILE, BASH_CASES, GOOD_FILE, PATH_CASES } from "./hook-cases.mjs";
import { projectRoot } from "./run-checks.mjs";

const SESSION = "hook-proof";
const proofFile = join(projectRoot, "scripts/checks/.proof/sample.mjs");
const progressFile = join(projectRoot, "docs/implementation/PROGRESS.md");
const results = [];

function runHook(name, input, env = {}) {
  const started = Date.now();
  const options = {
    input: JSON.stringify({ session_id: SESSION, cwd: projectRoot, ...input }),
    encoding: "utf8",
    env: { ...process.env, ...env },
  };
  const result = spawnSync(process.execPath, [join(projectRoot, ".claude/hooks", `${name}.mjs`)], options);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, ms: Date.now() - started };
}

function decisionOf(run) {
  if (run.status === 2) return "block";
  return run.stdout.includes('"permissionDecision":"ask"') ? "ask" : run.status === 0 ? "allow" : `exit ${run.status}`;
}

function record(hook, label, passed, run) {
  const note = (run.stderr || run.stdout).trim().split("\n")[0].slice(0, 110);
  results.push({ hook, label, passed, ms: run.ms, note });
}

function proveGuards() {
  for (const [command, expected] of BASH_CASES) {
    const run = runHook("guard-bash", { hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command } });
    record("guard-bash", `${expected}: ${command}`, decisionOf(run) === expected, run);
  }
  for (const [path, expected] of PATH_CASES) {
    const run = runHook("guard-paths", { hook_event_name: "PreToolUse", tool_name: "Write", tool_input: { file_path: path, content: "" } });
    record("guard-paths", `${expected}: ${path.replace(projectRoot, ".")}`, decisionOf(run) === expected, run);
  }
}

function proveEditAndStop() {
  const edit = (content) => {
    writeFileSync(proofFile, content);
    return runHook("after-edit", { hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: proofFile } });
  };
  mkdirSync(dirname(proofFile), { recursive: true });
  const bad = edit(BAD_FILE);
  record("after-edit", "blocks a file that breaks rule 6.1", bad.status === 2 && bad.stderr.includes("[6.1]"), bad);
  const stopBad = runHook("stop-gate", { hook_event_name: "Stop", stop_hook_active: false });
  record("stop-gate", "blocks stopping while the file is still wrong", stopBad.status === 2, stopBad);
  const again = runHook("stop-gate", { hook_event_name: "Stop", stop_hook_active: true });
  record("stop-gate", "does not block twice in a row", again.status === 0, again);
  const good = edit(GOOD_FILE);
  record("after-edit", "passes a file that follows the rules", good.status === 0, good);
  const stopGood = runHook("stop-gate", { hook_event_name: "Stop", stop_hook_active: false });
  record("stop-gate", "lets the session stop once the checks pass", stopGood.status === 0, stopGood);
  rmSync(dirname(proofFile), { recursive: true, force: true });
}

function proveWebLint() {
  const file = join(projectRoot, "apps/web/src/hook-proof/sample.tsx");
  if (!existsSync(join(projectRoot, "apps/web/node_modules/eslint"))) return;
  const input = { hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: file } };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, 'export const Sample = () => <div className="p-5">{1}</div>;\n// Sample component written by the hook proof.\n');
  const unknown = runHook("after-edit", input);
  record("after-edit", "blocks a class outside the tokens (L16)", unknown.status === 2 && unknown.stderr.includes("p-5"), unknown);
  writeFileSync(file, GOOD_FILE);
  const cut = runHook("after-edit", input, { CELLSCRIBE_HOOK_LINT_MS: "200" });
  record("after-edit", "notes a lint run cut off by its budget", cut.status === 0 && cut.stdout.includes("cut off"), cut);
  rmSync(dirname(file), { recursive: true, force: true });
}

function proveSessionAndCompact() {
  const start = runHook("session-start", { hook_event_name: "SessionStart", source: "startup" });
  record("session-start", "prints phase, step and open decisions", start.status === 0 && /Phase:/.test(start.stdout) && /Open decisions: \d+/.test(start.stdout), start);
  const original = readFileSync(progressFile, "utf8");
  const compact = runHook("pre-compact", { hook_event_name: "PreCompact", trigger: "auto" });
  const appended = /## Snapshots[\s\S]*auto compact/.test(readFileSync(progressFile, "utf8"));
  writeFileSync(progressFile, original);
  record("pre-compact", "appends a snapshot line and exits 0", compact.status === 0 && appended, compact);
}

proveGuards();
proveEditAndStop();
proveWebLint();
proveSessionAndCompact();
const failed = results.filter((result) => !result.passed);
const slowest = Math.max(...results.map((result) => result.ms));
const lines = results.map((result) => `${result.passed ? "PASS" : "FAIL"}  ${result.hook.padEnd(13)} ${String(result.ms).padStart(4)} ms  ${result.label}${result.passed ? "" : `  -> ${result.note}`}`);
process.stdout.write(`${lines.join("\n")}\n${results.length - failed.length} of ${results.length} proofs passed; slowest hook run ${slowest} ms\n`);
process.exitCode = failed.length ? 1 : 0;
// Proves each hook with sample inputs: runs it as Claude Code would and compares the exit code and output.

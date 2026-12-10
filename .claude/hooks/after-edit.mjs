import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { block, note, projectRoot, readInput, readTouched, writeTouched } from "./lib/hook-io.mjs";
import { locate } from "./lib/paths.mjs";

const BUDGET_MS = 1800;
const LINT_BUDGET_MS = Number(process.env.CELLSCRIBE_HOOK_LINT_MS) || 8000;
const LINT_LINES = 25;
const started = Date.now();

function packageBin(fromFile, name) {
  for (let dir = dirname(fromFile); dir.startsWith(projectRoot); dir = dirname(dir)) {
    const manifest = join(dir, "node_modules", name, "package.json");
    if (existsSync(manifest)) {
      const bin = JSON.parse(readFileSync(manifest, "utf8")).bin;
      return join(dirname(manifest), typeof bin === "string" ? bin : bin[name]);
    }
    if (dir === projectRoot) break;
  }
  return null;
}

function run(command, args, timeout = BUDGET_MS - (Date.now() - started)) {
  if (timeout < 150) return null;
  const result = spawnSync(command, args, { cwd: projectRoot, encoding: "utf8", timeout });
  if (result.error?.code === "ETIMEDOUT") return { status: null, cutOff: true, output: "" };
  if (result.error) return null;
  return { status: result.status, output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim() };
}

function ruffPath() {
  const local = join(projectRoot, "apps/api/.venv", process.platform === "win32" ? "Scripts/ruff.exe" : "bin/ruff");
  return existsSync(local) ? local : "ruff";
}

function failure(lint) {
  if (!lint || lint.status === 0 || lint.cutOff) return "";
  return lint.output || `the linter stopped with exit status ${lint.status}`;
}

function formatAndLint(file) {
  if (file.endsWith(".py")) {
    run(ruffPath(), ["format", "--quiet", file]);
    const lint = run(ruffPath(), ["check", "--quiet", file]);
    return failure(lint);
  }
  const prettier = packageBin(file, "prettier");
  if (prettier) run(process.execPath, [prettier, "--write", "--ignore-unknown", "--log-level", "warn", file]);
  const eslint = /\.(m|c)?[jt]sx?$/.test(file) ? packageBin(file, "eslint") : null;
  const lint = eslint ? run(process.execPath, [eslint, "--no-warn-ignored", file], LINT_BUDGET_MS) : null;
  if (lint?.cutOff) cutOff = true;
  return failure(lint);
}

async function ruleProblems(file) {
  const runner = join(projectRoot, "scripts/checks/run-checks.mjs");
  if (!existsSync(runner)) return [];
  const { checkFile, formatProblems } = await import(pathToFileURL(runner).href);
  return formatProblems(checkFile(file));
}

let cutOff = false;
const input = await readInput();
const target = input.tool_input?.file_path ?? input.tool_response?.filePath ?? input.tool_input?.notebook_path;
const place = typeof target === "string" && target ? locate(target, input.cwd ?? projectRoot) : null;
const file = place?.zone === "repo" ? join(projectRoot, place.path) : null;
if (file && existsSync(file)) {
  writeTouched(input.session_id, [...readTouched(input.session_id), place.path]);
  const lint = formatAndLint(file).split("\n").slice(0, LINT_LINES).join("\n");
  const problems = await ruleProblems(file);
  if (lint || problems.length) {
    block([`after-edit found problems in ${place.path}. Fix them now:`, ...problems, lint].filter(Boolean).join("\n"));
  }
  if (cutOff) note(`after-edit: ESLint was cut off after ${LINT_BUDGET_MS} ms on ${place.path}; the stop-gate lints it at the end of the turn.`);
}
// PostToolUse hook for file writes: formats and lints the file, runs the rule checks, and blocks on a violation.

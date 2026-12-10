import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";

import { block, projectRoot, readInput, readTouched, writeTouched } from "./lib/hook-io.mjs";

const CODE = /\.(m|c)?[jt]sx?$|\.py$|\.css$/;
const TIMEOUT_MS = 240000;
const TAIL_LINES = 30;
const PYTHON_CHECKS = [
  ["uv", ["run", "ruff", "check", "."]],
  ["uv", ["run", "mypy", "."]],
  ["uv", ["run", "pytest", "-q", "-m", "not integration"]],
];

function packageDir(path) {
  for (let dir = dirname(join(projectRoot, path)); dir !== projectRoot && dir.startsWith(projectRoot); dir = dirname(dir)) {
    if (existsSync(join(dir, "package.json")) || existsSync(join(dir, "pyproject.toml"))) return dir;
  }
  return null;
}

function commandsFor(dir) {
  if (existsSync(join(dir, "pyproject.toml"))) return existsSync(join(dir, ".venv")) ? PYTHON_CHECKS : [];
  if (!existsSync(join(dir, "node_modules"))) return [];
  const scripts = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).scripts ?? {};
  return ["typecheck", "lint", "test"].filter((name) => scripts[name]).map((name) => ["pnpm", ["run", "--silent", name]]);
}

function runPackage(dir) {
  const failures = [];
  for (const [command, args] of commandsFor(dir)) {
    const result = spawnSync(command, args, { cwd: dir, encoding: "utf8", timeout: TIMEOUT_MS, shell: process.platform === "win32" });
    if (result.error?.code === "ENOENT" || result.status === 0) continue;
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split("\n").slice(-TAIL_LINES).join("\n");
    failures.push(`${command} ${args.join(" ")} failed in ${relative(projectRoot, dir)}:\n${output}`);
  }
  return failures;
}

async function ruleFailures(paths) {
  const runner = join(projectRoot, "scripts/checks/run-checks.mjs");
  if (!existsSync(runner)) return [];
  const { checkFile, formatProblems } = await import(pathToFileURL(runner).href);
  const lines = paths.flatMap((path) => formatProblems(checkFile(join(projectRoot, path))));
  return lines.length ? [`Rule checks failed:\n${lines.join("\n")}`] : [];
}

const input = await readInput();
if (!input.stop_hook_active) {
  const touched = readTouched(input.session_id).filter((path) => existsSync(join(projectRoot, path)));
  const packages = [...new Set(touched.filter((path) => CODE.test(path)).map(packageDir).filter(Boolean))];
  const failures = [...(await ruleFailures(touched)), ...packages.flatMap(runPackage)];
  if (failures.length) block(`stop-gate: the work is not finished. Fix these before stopping:\n\n${failures.join("\n\n")}`);
  writeTouched(input.session_id, []);
}
// Stop hook: when code changed, runs the rule checks plus typecheck, lint and unit tests of the touched packages.

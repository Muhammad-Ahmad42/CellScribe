import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { mockModules, modulesIn } from "./lib/bundle-scan.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const WEB = join(ROOT, "apps/web");
const NEXT = join(WEB, "node_modules/next/dist/bin/next");
const PROOF_SOURCE = join(ROOT, "scripts/checks/fixtures/live-build");
const PROOF = join(ROOT, "build/live-proof");
const PROOF_SRC = "build/live-proof/src/";
const WEB_SRC = "apps/web/src/";
const LIVE_DIST = ".next-agents/live";
const TAIL_LINES = 40;
const REWRITTEN = ["tsconfig.json", "next-env.d.ts"];

const PAIRS = ["lib/session/services/session-probe", "lib/realtime/services/events-probe", "features/approvals/services/approvals-probe"];
const HTTP_SIDE = PAIRS.map((pair) => `${PROOF_SRC}${pair}.http.ts`);
const MOCK_SIDE = [...PAIRS.map((pair) => `${PROOF_SRC}${pair}.mock.ts`), `${PROOF_SRC}lib/session/mocks/session-probe.fixtures.ts`, `${PROOF_SRC}dev/probe-board.tsx`, `${PROOF_SRC}dev/probe-toolbar.tsx`];

function keepAsIs(cwd) {
  const kept = REWRITTEN.map((name) => join(cwd, name)).filter((path) => existsSync(path)).map((path) => [path, readFileSync(path)]);
  return () => kept.forEach(([path, content]) => writeFileSync(path, content));
}

function nextBuild(cwd, env) {
  const restore = keepAsIs(cwd);
  try {
    return spawnSync(process.execPath, [NEXT, "build"], { cwd, env, encoding: "utf8", maxBuffer: 1 << 26 });
  } finally {
    restore();
  }
}

function build(cwd, dataSource, distDir) {
  const env = { ...process.env, NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE: dataSource, CELLSCRIBE_DIST_DIR: distDir, CELLSCRIBE_BROWSER_SOURCE_MAPS: "1", NEXT_TELEMETRY_DISABLED: "1" };
  const result = nextBuild(cwd, env);
  if (result.status !== 0) {
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split("\n").slice(-TAIL_LINES).join("\n");
    throw new Error(`next build with ${dataSource} data failed in ${relative(ROOT, cwd)}:\n${output}`);
  }
  return join(cwd, distDir);
}

function expectModules(label, modules, required, forbidden) {
  const missing = required.filter((path) => !modules.includes(path)).map((path) => `${label}: missing ${path}`);
  const present = forbidden.filter((path) => modules.includes(path)).map((path) => `${label}: carries ${path}`);
  return [...missing, ...present];
}

function proveMechanism() {
  rmSync(PROOF, { recursive: true, force: true });
  cpSync(PROOF_SOURCE, PROOF, { recursive: true });
  symlinkSync(join(WEB, "node_modules"), join(PROOF, "node_modules"), "dir");
  const live = modulesIn(build(PROOF, "live", ".next-live"), ROOT);
  const mock = modulesIn(build(PROOF, "mock", ".next-mock"), ROOT);
  return [
    ...expectModules("proof, live build", live, HTTP_SIDE, [...MOCK_SIDE, ...mockModules(live, PROOF_SRC)]),
    ...expectModules("proof, mock build", mock, MOCK_SIDE, HTTP_SIDE),
  ];
}

function scanWebApp(skipBuild) {
  const dist = skipBuild ? join(WEB, LIVE_DIST) : build(WEB, "live", LIVE_DIST);
  const modules = modulesIn(dist, ROOT);
  const own = modules.filter((path) => path.startsWith(WEB_SRC));
  if (own.length === 0) return { own, problems: [`${LIVE_DIST}: no source map names an app module, so the scan saw nothing`] };
  return { own, problems: mockModules(own, WEB_SRC).map((path) => `live build carries ${path}`) };
}

function main(args) {
  const problems = [];
  if (!args.includes("--scan-only")) {
    problems.push(...proveMechanism());
    console.log(`Proof app: ${problems.length ? "failed" : "a live build swaps every mock for its twin; a mock build carries no http twin"}.`);
  }
  if (!args.includes("--proof-only")) {
    const { own, problems: found } = scanWebApp(args.includes("--scan-only"));
    problems.push(...found);
    console.log(`Web app: ${own.length} app modules in the live build, ${found.length} problems.`);
  }
  for (const problem of problems) console.error(`  ${problem}`);
  return problems.length ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
// Build check (06 §7): proves the data source swap on a proof app, then fails a live web build that carries any mock or dev/ module.

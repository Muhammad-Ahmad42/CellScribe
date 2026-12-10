import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

import { comparePng } from "./lib/pixels.mjs";
import { listCaptures, parseArgs, THEMES, TOLERANCE } from "./lib/screens-args.mjs";
import { cropBoth, resultsTable, writeImages } from "./lib/screens-report.mjs";
import { frameMasks } from "./lib/frame-masks.mjs";
import { badgeBox, fitToPage, runSteps, settle } from "./lib/screens-steps.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const config = JSON.parse(readFileSync(join(root, "scripts/reference/screen-states.json"), "utf8"));
const args = parseArgs(process.argv.slice(2));
const exportDir = join(root, args.against === "original" ? "reference/screenshots" : "reference/screenshots-corrected");
const redesignDir = join(root, "docs/design/redesign/baselines");
const redesigned = () => args.against === "redesign";
const referenceDir = (shot) => (redesigned(shot) ? redesignDir : exportDir);
const outDir = resolve(root, args.out);
const REFERENCE_NOW = "2026-11-18T05:40:00Z";

function startApp() {
  const next = join(root, "apps/web/node_modules/next/dist/bin/next");
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CELLSCRIBE_DIST_DIR: args.dist, NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE: "mock" };
  return spawn(process.execPath, [next, "start", "--port", String(args.port)], { cwd: join(root, "apps/web"), env, stdio: "ignore" });
}

async function waitFor(origin) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await fetch(`${origin}/gallery/colour`);
      return;
    } catch {
      await new Promise((done) => setTimeout(done, 500));
    }
  }
  throw new Error(`the app did not answer at ${origin}`);
}

function storeChoices([themeKey, theme, toolbarKey, toolbar]) {
  window.localStorage.setItem(themeKey, theme);
  window.sessionStorage.setItem(toolbarKey, toolbar);
}

function toolbarChoices(shot) {
  return {
    hidden: true,
    release: "v1",
    rolePreset: "manager",
    workspaceId: config.workspaceId,
    clock: config.clock,
    variants: { session: "designedShell", ...(shot.variants ?? {}) },
    ...(shot.flagsOn ? { flagsOn: shot.flagsOn } : {}),
  };
}

async function capture(browser, origin, shot) {
  const sizedBy = args.record && redesigned(shot) ? exportDir : referenceDir(shot);
  const boardHeight = readFileSync(join(sizedBy, shot.file)).readUInt32BE(20);
  const still = shot.reducedMotion || redesigned(shot);
  const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1440, height: boardHeight }, reducedMotion: still ? "reduce" : "no-preference" });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(REFERENCE_NOW));
  const stored = [ "cellscribe-appearance", THEMES[shot.theme], "cellscribe-dev-toolbar", JSON.stringify(toolbarChoices(shot)) ];
  await page.addInitScript(storeChoices, stored);
  await page.goto(`${origin}${shot.path}`, { waitUntil: "networkidle" });
  await settle(page);
  const failedStep = await runSteps(page, shot.steps);
  await fitToPage(page, 1440, boardHeight);
  const png = await page.screenshot({ animations: "disabled", caret: "hide" });
  const badge = await badgeBox(page);
  await context.close();
  return { png, badge, failedStep };
}

function size(png) {
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

async function overlapBox(counter, reference, png, masks) {
  const [one, two] = await counter.evaluate(cropBoth, [reference.toString("base64"), png.toString("base64")]);
  const result = await comparePng(counter, Buffer.from(one, "base64"), Buffer.from(two, "base64"), masks);
  return { share: (result.different ?? 0) / (result.total ?? 1), box: result.box ?? null };
}

async function compare(counter, shot, built) {
  const reference = readFileSync(join(referenceDir(shot), shot.file));
  const recordedQuirks = redesigned(shot) ? [] : frameMasks(shot.file, reference.readUInt32BE(20));
  const masks = [...(built.badge ? [{ box: built.badge, tolerance: 0 }] : []), ...recordedQuirks];
  const result = await comparePng(counter, reference, built.png, masks);
  const total = result.total ?? 1;
  const share = result.sameSize ? (result.different ?? 0) / total : 1;
  await writeImages(counter, outDir, shot.file, reference, built.png);
  const overlap = result.sameSize ? null : await overlapBox(counter, reference, built.png, masks);
  const maskedShare = result.masked ? `${((result.masked / (total + result.masked)) * 100).toFixed(3)} %` : "0 %";
  return { file: shot.file, sameSize: result.sameSize, share, box: result.box ?? null, builtSize: size(built.png), referenceSize: size(reference), overlap, failedStep: built.failedStep ?? null, pass: !built.failedStep && result.sameSize && share <= TOLERANCE, maskedShare, badge: built.badge };
}

function record(shot, built) {
  mkdirSync(redesignDir, { recursive: true });
  if (!built.failedStep) writeFileSync(join(redesignDir, shot.file), built.png);
  const pass = !built.failedStep;
  return { file: shot.file, recorded: true, sameSize: true, share: 0, box: null, builtSize: size(built.png), referenceSize: size(built.png), overlap: null, failedStep: built.failedStep ?? null, pass, maskedShare: "0 %", badge: built.badge };
}

async function main() {
  const shots = listCaptures(config.captures, args.only);
  if (!shots.length) throw new Error(`no capture matches --only=${args.only}`);
  mkdirSync(outDir, { recursive: true });
  const origin = args.origin ?? `http://localhost:${args.port}`;
  const app = args.selfcheck || args.origin ? null : startApp();
  try {
    if (!args.selfcheck) await waitFor(origin);
    const browser = await chromium.launch();
    const counter = await browser.newPage();
    const results = [];
    for (const shot of shots) {
      const built = args.selfcheck ? { png: readFileSync(join(referenceDir(shot), shot.file)), badge: null } : await capture(browser, origin, shot);
      results.push(args.record && redesigned(shot) ? record(shot, built) : await compare(counter, shot, built));
    }
    await browser.close();
    writeFileSync(join(outDir, "results.md"), resultsTable(results, args.against));
    writeFileSync(join(outDir, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
    for (const item of results) process.stdout.write(`${item.recorded ? "RECORDED" : item.pass ? "PASS" : "FAIL"}  ${item.file}  ${item.sameSize ? `${(item.share * 100).toFixed(3)} %` : `size ${item.builtSize} against ${item.referenceSize}; overlap ${(item.overlap.share * 100).toFixed(3)} % box ${JSON.stringify(item.overlap.box)}`}${item.box ? `  box ${JSON.stringify(item.box)}` : ""}${item.failedStep ? `  step failed: ${item.failedStep}` : ""}\n`);
    if (results.some((item) => !item.pass)) process.exitCode = 1;
  } finally {
    app?.kill();
  }
}

await main();
// Captures the 26 states of the six designed screens at 1440 and compares each with the export or, with redesign, the new baselines.

import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

import { comparePng } from "./lib/pixels.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const shotsDir = join(root, "reference/screenshots");
const measures = JSON.parse(readFileSync(join(root, "reference/extracted/measurements.json"), "utf8"));
const outDir = resolve(root, cliValue("--out") ?? "docs/implementation/reviews/2.4/shell");
const distDir = cliValue("--dist") ?? ".next-agents/shell";
const PORT = Number(cliValue("--port") ?? 3620);
const TOLERANCE = 0.001;
const MASKS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "shell-masks.json"), "utf8"))["*"];
const THEMES = { midnight: "dark", daylight: "light" };
const WORKSPACE = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const SAMPLE = "7f3a9c10-5b2e-4d68-8a01-c4e2d9b3f716";
const ROUTES = {
  "d1-home": { id: "home.overview", path: `/w/${WORKSPACE}` },
  "e6-analysis-results": { id: "analyses.results", path: `/w/${WORKSPACE}/analyses/${SAMPLE}` },
  "d4-issue-analysis": { id: "worklist.issue", path: `/w/${WORKSPACE}/issues/${SAMPLE}` },
  "e7-approvals": { id: "approvals.queue", path: `/w/${WORKSPACE}/approvals` },
  "f5-reply-review": { id: "emailAgent.reply", path: `/w/${WORKSPACE}/email-agent/replies/${SAMPLE}` },
};
const CHOICES = {
  hidden: true,
  release: "v1",
  rolePreset: "manager",
  workspaceId: WORKSPACE,
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

function cliValue(name) {
  return process.argv.slice(2).find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}

function startApp() {
  const next = join(root, "apps/web/node_modules/next/dist/bin/next");
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CELLSCRIBE_DIST_DIR: distDir, NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE: "mock" };
  return spawn(process.execPath, [next, "start", "--port", String(PORT)], { cwd: join(root, "apps/web"), env, stdio: "ignore" });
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

function initChoices([themeKey, theme, toolbarKey, toolbar]) {
  window.localStorage.setItem(themeKey, theme);
  window.sessionStorage.setItem(toolbarKey, toolbar);
}

async function badgeBox(page) {
  const box = await page.locator("[data-demo-badge]").first().boundingBox();
  if (!box) return null;
  return [Math.floor(box.x), Math.floor(box.y), Math.ceil(box.x + box.width), Math.ceil(box.y + box.height)];
}

async function capture(browser, origin, shot) {
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1440, height: shot.height } });
  const toolbar = JSON.stringify(CHOICES);
  await page.addInitScript(initChoices, ["cellscribe-appearance", THEMES[shot.theme], "cellscribe-dev-toolbar", toolbar]);
  await page.goto(`${origin}${ROUTES[shot.board].path}`, { waitUntil: "networkidle" });
  await page.waitForSelector('nav[aria-label="Main"]');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  const png = await page.screenshot({ animations: "disabled", caret: "hide" });
  const badge = await badgeBox(page);
  await page.close();
  return { png, badge };
}

function matches(files, file) {
  const [head, tail] = files.split("*");
  return file.startsWith(head) && file.endsWith(tail);
}

function outside(shot) {
  const { rail, topbar, page } = measures[shot.board];
  return (page.width - rail.width) * (page.height - topbar.height);
}

function recordedMasks(shot) {
  const { page } = measures[shot.board];
  return MASKS.filter(({ files }) => matches(files, shot.file)).flatMap(({ boxes, tolerance }) =>
    boxes.map((box) => ({ box: box.map((value) => (value === "page" ? page.height : value)), tolerance })),
  );
}

function shellMasks(shot, badge) {
  const { rail, topbar, page } = measures[shot.board];
  const below = { box: [rail.width, topbar.height, page.width, page.height], tolerance: 0 };
  return [below, ...recordedMasks(shot), ...(badge ? [{ box: badge, tolerance: 0 }] : [])];
}

function markDifferences([reference, capture, masks]) {
  const load = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    return image;
  };
  return Promise.all([load(reference), load(capture)]).then(async ([one, two]) => {
    const canvas = new OffscreenCanvas(one.width, one.height);
    const context = canvas.getContext("2d");
    context.drawImage(two, 0, 0);
    const pixels = context.getImageData(0, 0, one.width, one.height);
    context.drawImage(one, 0, 0);
    const base = context.getImageData(0, 0, one.width, one.height);
    for (let index = 0; index < base.data.length; index += 4) {
      const x = (index / 4) % one.width;
      const y = Math.floor(index / 4 / one.width);
      const mask = masks.find(({ box: [x0, y0, x1, y1] }) => x >= x0 && x < x1 && y >= y0 && y < y1);
      const masked = mask && !mask.tolerance;
      const allowed = mask?.tolerance ?? 0;
      const same = [0, 1, 2].every((offset) => Math.abs(base.data[index + offset] - pixels.data[index + offset]) <= allowed);
      const dim = [base.data[index] / 3, base.data[index + 1] / 3, base.data[index + 2] / 3, 255];
      base.data.set(masked ? [0, 96, 255, 255] : same ? dim : [255, 0, 64, 255], index);
    }
    context.putImageData(base, 0, 0);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
  });
}

async function compare(counter, shot, { png, badge }) {
  const reference = readFileSync(join(shotsDir, shot.file));
  const masks = shellMasks(shot, badge);
  const result = await comparePng(counter, reference, png, masks);
  const total = result.total ?? 1;
  const share = result.sameSize ? (result.different ?? 0) / total : 1;
  if (result.sameSize && result.different) {
    const marked = await counter.evaluate(markDifferences, [reference.toString("base64"), png.toString("base64"), masks]);
    writeFileSync(join(outDir, "diff", shot.file), Buffer.from(marked, "base64"));
  }
  const decisions = [...new Set(MASKS.filter(({ files }) => matches(files, shot.file)).map(({ decision }) => decision))];
  return { file: shot.file, decisions, masked: Math.max(0, (result.masked ?? 0) - outside(shot)), route: ROUTES[shot.board].id, sameSize: result.sameSize, different: result.different, compared: total, demoBadge: badge, share, box: result.box ?? null, pass: share <= TOLERANCE };
}

async function main() {
  const shots = JSON.parse(readFileSync(join(shotsDir, "index.json"), "utf8"))
    .filter((shot) => !shot.state && ROUTES[shot.board])
    .map((shot) => ({ ...shot, height: measures[shot.board].page.height }));
  mkdirSync(join(outDir, "diff"), { recursive: true });
  const origin = cliValue("--origin") ?? `http://localhost:${PORT}`;
  const app = cliValue("--origin") ? null : startApp();
  try {
    await waitFor(origin);
    const browser = await chromium.launch();
    const counter = await browser.newPage();
    const results = [];
    for (const shot of shots) {
      const captured = await capture(browser, origin, shot);
      writeFileSync(join(outDir, shot.file), captured.png);
      results.push(await compare(counter, shot, captured));
    }
    await browser.close();
    writeFileSync(join(outDir, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
    for (const result of results) {
      const where = result.box ? `  box ${JSON.stringify(result.box)}` : "";
      process.stdout.write(`${result.pass ? "PASS" : "FAIL"}  ${result.file}  ${(result.share * 100).toFixed(3)} %  of ${result.compared} px  (masked ${result.masked} px: ${result.decisions.join(", ")})${where}\n`);
    }
    if (results.some((result) => !result.pass)) process.exitCode = 1;
  } finally {
    app?.kill();
  }
}

await main();
// Captures the shell of D1, E6, D4, E7 and F5 in both themes and compares only the rail and the top bar with the reference.

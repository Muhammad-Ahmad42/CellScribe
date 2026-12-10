import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

import { comparePng } from "./lib/pixels.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const shotsDir = join(root, "reference/screenshots");
const outDir = resolve(root, cliValue("--out") ?? "docs/implementation/reviews/gallery");
const TOLERANCE = 0.001;
const PORT = 3400;
const THEMES = { midnight: "dark", daylight: "light" };
const MASKS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "gallery-masks.json"), "utf8"));

function masksFor(file) {
  return (MASKS[file] ?? []).flatMap(({ boxes, tolerance }) => boxes.map((box) => ({ box, tolerance: tolerance ?? 0 })));
}

function startApp() {
  const next = join(root, "apps/web/node_modules/next/dist/bin/next");
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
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
      const allowed = mask?.tolerance ?? 0;
      const same = [0, 1, 2].every((offset) => Math.abs(base.data[index + offset] - pixels.data[index + offset]) <= allowed);
      const dim = [base.data[index] / 3, base.data[index + 1] / 3, base.data[index + 2] / 3, 255];
      const marked = mask && !mask.tolerance ? [0, 96, 255, 255] : [255, 0, 64, 255];
      base.data.set(same ? dim : marked, index);
    }
    context.putImageData(base, 0, 0);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
  });
}

const TOOLBAR_KEY = "cellscribe-dev-toolbar";

function initChoices([themeKey, theme, toolbarKey, toolbar]) {
  window.localStorage.setItem(themeKey, theme);
  window.sessionStorage.setItem(toolbarKey, toolbar);
}

async function badgeBox(page) {
  const box = await page.locator("[data-demo-badge]").boundingBox();
  if (!box) return null;
  return [Math.floor(box.x), Math.floor(box.y), Math.ceil(box.x + box.width), Math.ceil(box.y + box.height)];
}

async function capture(browser, origin, shot) {
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: shot.width, height: shot.height } });
  await page.addInitScript(initChoices, ["cellscribe-appearance", THEMES[shot.theme], TOOLBAR_KEY, JSON.stringify({ hidden: true })]);
  await page.goto(`${origin}/gallery/${shot.board}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ animations: "disabled", caret: "hide" });
  const badge = await badgeBox(page);
  await page.close();
  return { png, badge };
}

function badgeShare(badge, shot) {
  if (!badge) return 0;
  const [x0, y0, x1, y1] = badge;
  return (Math.max(0, x1 - x0) * Math.max(0, y1 - y0)) / (shot.width * shot.height);
}

async function compare(counter, shot, { png, badge }) {
  const reference = readFileSync(join(shotsDir, shot.file));
  const masks = [...masksFor(shot.file), ...(badge ? [{ box: badge, tolerance: 0 }] : [])];
  const result = await comparePng(counter, reference, png, masks);
  const share = result.sameSize ? (result.different ?? 0) / (result.total ?? 1) : 1;
  if (result.sameSize && (result.different || result.masked)) {
    const marked = await counter.evaluate(markDifferences, [reference.toString("base64"), png.toString("base64"), masks]);
    writeFileSync(join(outDir, "diff", shot.file), Buffer.from(marked, "base64"));
  }
  const decisions = [...new Set((MASKS[shot.file] ?? []).flatMap(({ decision }) => decision.split(", ")))];
  const demoBadge = { box: badge, share: badgeShare(badge, shot) };
  return { file: shot.file, sameSize: result.sameSize, different: result.different, masked: result.masked ?? 0, decisions, demoBadge, share, box: result.box ?? null, pass: share <= TOLERANCE };
}

function cliValue(name) {
  return process.argv.slice(2).find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}

function options() {
  const args = process.argv.slice(2);
  return { origin: cliValue("--origin"), wanted: args.filter((arg) => !arg.startsWith("--")) };
}

async function main() {
  const { origin: given, wanted } = options();
  const shots = JSON.parse(readFileSync(join(shotsDir, "index.json"), "utf8")).filter(
    (shot) => !shot.state && !/^[a-f][0-9]/.test(shot.board) && (!wanted.length || wanted.includes(shot.board)),
  );
  mkdirSync(join(outDir, "diff"), { recursive: true });
  const origin = given ?? `http://localhost:${PORT}`;
  const app = given ? null : startApp();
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
    writeFileSync(join(outDir, `results-${wanted.join("+") || "all"}.json`), `${JSON.stringify(results, null, 2)}\n`);
    for (const result of results) {
      const note = result.decisions.length ? `  (masked ${result.masked} px: ${result.decisions.join(", ")})` : "";
      const badge = `  (Demo data badge masked: ${(result.demoBadge.share * 100).toFixed(3)} %)`;
      process.stdout.write(`${result.pass ? "PASS" : "FAIL"}  ${result.file}  ${(result.share * 100).toFixed(3)} %${badge}${note}\n`);
    }
    if (results.some((result) => !result.pass)) process.exitCode = 1;
  } finally {
    app?.kill();
  }
}

await main();
// Captures each gallery board in both themes, toolbar hidden, against its screenshot minus approved masks and the Demo data badge.

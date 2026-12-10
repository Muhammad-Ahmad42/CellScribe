import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

import { changeReport } from "./lib/change-report.mjs";
import { changeMap, pngSize } from "./lib/change-map.mjs";
import { correctionsFor } from "./lib/corrections.mjs";
import { pageSource } from "./lib/page-ops.mjs";
import { settle } from "./lib/page-tools.mjs";
import { comparePng } from "./lib/pixels.mjs";
import { startServer } from "./lib/server.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const extractedDir = join(root, "reference/extracted");
const shotsDir = join(root, "reference/screenshots");
const outDir = join(root, "reference/screenshots-corrected");
const reviewDir = join(root, "docs/implementation/reviews/3.2/reference");
const SCREENS = /^(a1-sign-in|d1-home|e6-analysis-results|d4-issue-analysis|e7-approvals|f5-reply-review)$/;
const TOLERANCE = 0.0005;
const plain = process.argv.includes("--plain");

function useDaylight() {
  const board = document.querySelector("body > [data-theme]");
  board.dataset.theme = "light";
  board.classList.remove("cs-on-image", "home-image");
}

function measure() {
  const card = document.querySelector("main section");
  const box = card?.getBoundingClientRect();
  return { page: document.documentElement.scrollHeight, card: box ? { top: Math.round(box.top), height: Math.round(box.height) } : null };
}

async function render(page, origin, shot) {
  const variant = [shot.board, shot.state].filter(Boolean).join("--");
  await page.setViewportSize({ width: shot.width, height: shot.height });
  await page.goto(`${origin}/boards/${variant}.html`, { waitUntil: "networkidle" });
  if (shot.theme === "daylight") await page.evaluate(useDaylight);
  await settle(page);
  const before = await page.evaluate(measure);
  const list = plain ? [] : correctionsFor(shot.board, shot.state, shot.theme);
  const counts = await page.evaluate((items) => window.__runCorrections(items), list);
  for (const [index, item] of list.entries()) {
    if (counts[index].count === 0 && !item.optional) throw new Error(`${shot.file}: correction ${item.id} matched nothing`);
  }
  await settle(page);
  const after = await page.evaluate(measure);
  await page.setViewportSize({ width: shot.width, height: Math.max(shot.height, after.page) });
  await settle(page);
  const image = await page.screenshot({ animations: "disabled", caret: "hide" });
  return { image, before, after, applied: counts.filter((entry) => entry.count > 0) };
}

function row(shot, original, result, map) {
  const size = pngSize(result.image);
  return {
    file: shot.file,
    size: `${size.width}x${size.height}`,
    originalSize: `${pngSize(original).width}x${pngSize(original).height}`,
    corrections: result.applied,
    pageBefore: result.before.page,
    pageAfter: result.after.page,
    cardBefore: result.before.card,
    cardAfter: result.after.card,
    changedPixels: map.different,
    boxes: map.boxes,
  };
}

async function main() {
  const shots = JSON.parse(readFileSync(join(shotsDir, "index.json"), "utf8")).filter((shot) => SCREENS.test(shot.board));
  const server = await startServer(extractedDir);
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.addInitScript(pageSource());
  const counter = await browser.newPage();
  const rows = [];
  mkdirSync(plain ? reviewDir : outDir, { recursive: true });
  if (!plain) mkdirSync(join(reviewDir, "diff"), { recursive: true });
  for (const shot of shots) {
    const original = readFileSync(join(shotsDir, shot.file));
    const result = await render(page, server.origin, shot);
    if (plain) {
      const check = await comparePng(counter, original, result.image);
      rows.push({ file: shot.file, ...check, share: check.total ? (100 * check.different) / check.total : 0 });
      continue;
    }
    writeFileSync(join(outDir, shot.file), result.image);
    const map = await changeMap(counter, original, result.image);
    writeFileSync(join(reviewDir, "diff", shot.file), map.png);
    rows.push(row(shot, original, result, map));
  }
  await browser.close();
  server.close();
  if (plain) return finishPlain(rows);
  writeFileSync(join(outDir, "index.json"), `${JSON.stringify(rows.map(({ file, size, corrections }) => ({ file, size, corrections })), null, 2)}\n`);
  writeFileSync(join(reviewDir, "change-map.json"), `${JSON.stringify(rows, null, 2)}\n`);
  writeFileSync(join(reviewDir, "report.md"), changeReport(rows));
  process.stdout.write(`${rows.length} corrected captures written to reference/screenshots-corrected\n`);
}

function finishPlain(rows) {
  const failed = rows.filter((entry) => entry.different !== 0);
  writeFileSync(join(reviewDir, "plain-check.json"), `${JSON.stringify({ compared: rows.length, identical: rows.length - failed.length, rows }, null, 2)}\n`);
  process.stdout.write(`plain: ${rows.length} compared, ${rows.length - failed.length} identical\n`);
  for (const entry of failed) process.stdout.write(`${entry.file}: ${entry.different} pixels differ (${entry.share.toFixed(4)}%) sameSize=${entry.sameSize}\n`);
  if (failed.some((entry) => !entry.sameSize || entry.share > TOLERANCE * 100)) process.exitCode = 1;
}

await main();
// Re-renders the clean boards of the six designed screens with the corrections of backlog B3, or with none under --plain.

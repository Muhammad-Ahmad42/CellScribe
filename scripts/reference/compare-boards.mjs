import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

import { settle } from "./lib/page-tools.mjs";
import { comparePng } from "./lib/pixels.mjs";
import { startServer } from "./lib/server.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const extractedDir = join(root, "reference/extracted");
const shotsDir = join(root, "reference/screenshots");
const TOLERANCE = 0.0005;

function useDaylight() {
  const board = document.querySelector("body > [data-theme]");
  board.dataset.theme = "light";
  board.classList.remove("cs-on-image", "home-image");
}

async function renderClean(page, origin, shot) {
  const variant = [shot.board, shot.state].filter(Boolean).join("--");
  await page.setViewportSize({ width: shot.width, height: shot.height });
  await page.goto(`${origin}/boards/${variant}.html`, { waitUntil: "networkidle" });
  if (shot.theme === "daylight") await page.evaluate(useDaylight);
  await settle(page);
  return page.screenshot({ animations: "disabled", caret: "hide" });
}

async function main() {
  const shots = JSON.parse(readFileSync(join(shotsDir, "index.json"), "utf8"));
  const server = await startServer(extractedDir);
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const counter = await browser.newPage();
  const results = [];
  for (const shot of shots) {
    const clean = await renderClean(page, server.origin, shot);
    const result = await comparePng(counter, readFileSync(join(shotsDir, shot.file)), clean);
    results.push({ file: shot.file, ...result });
  }
  await browser.close();
  server.close();
  const failed = results.filter((result) => result.different !== 0);
  writeFileSync(join(extractedDir, "clean-check.json"), `${JSON.stringify({ compared: results.length, identical: results.length - failed.length, results }, null, 2)}\n`);
  process.stdout.write(`${results.length} compared, ${results.length - failed.length} identical\n`);
  for (const result of failed) {
    const share = ((100 * result.different) / result.total).toFixed(4);
    process.stdout.write(`${result.file}: ${result.different} pixels differ (${share}%) inside ${JSON.stringify(result.box)}\n`);
  }
  if (failed.some((result) => !result.sameSize || result.different / result.total > TOLERANCE)) process.exitCode = 1;
}

await main();
// Renders the clean boards and checks, pixel by pixel, that they match the screenshots of the original prototype.

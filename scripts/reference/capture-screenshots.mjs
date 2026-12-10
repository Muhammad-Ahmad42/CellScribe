import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

import { applyState, fitViewport, measureLayout, measureType, openRaw, readMarkup } from "./lib/page-tools.mjs";
import { startServer } from "./lib/server.mjs";
import { listShots, shotName, themeProps, variantName } from "./lib/shots.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const extractedDir = join(root, "reference/extracted");
const shotsDir = join(root, "reference/screenshots");

function cleanHtml(board, state, markup) {
  const title = state.name ? `${board.name} · ${state.name}` : board.name;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<link rel="stylesheet" href="../cs-foundation.css">
<link rel="stylesheet" href="../fonts.css">
<style>
${board.localStyle}
</style>
</head>
<body>
${markup}
</body>
</html>
`;
}

async function takeShot(page, origin, shot, results) {
  const { board, theme, state } = shot;
  await openRaw(page, origin, board);
  await applyState(page, themeProps(board, theme), state);
  const height = await fitViewport(page, board);
  const name = shotName(board, theme, state);
  await page.screenshot({ path: join(shotsDir, `${name}.png`), animations: "disabled", caret: "hide" });
  results.shots.push({ file: `${name}.png`, board: board.slug, theme: theme.name, state: state.name, width: board.width, height });
  if (theme.name !== "midnight") return;
  const variant = variantName(board, state);
  writeFileSync(join(extractedDir, "boards", `${variant}.html`), cleanHtml(board, state, await readMarkup(page)));
  if (board.kind !== "screen" || state.name) return;
  results.measurements[board.slug] = { ...(await page.evaluate(measureLayout)), type: await page.evaluate(measureType) };
}

async function main() {
  const { boards } = JSON.parse(readFileSync(join(extractedDir, "boards.json"), "utf8"));
  mkdirSync(shotsDir, { recursive: true });
  mkdirSync(join(extractedDir, "boards"), { recursive: true });
  const server = await startServer(extractedDir);
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const problems = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("response", (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
  const results = { shots: [], measurements: {} };
  for (const shot of listShots(boards)) await takeShot(page, server.origin, shot, results);
  await browser.close();
  server.close();
  writeFileSync(join(shotsDir, "index.json"), `${JSON.stringify(results.shots, null, 2)}\n`);
  writeFileSync(join(extractedDir, "measurements.json"), `${JSON.stringify(results.measurements, null, 2)}\n`);
  process.stdout.write(`${results.shots.length} screenshots, ${problems.length} problems\n${problems.join("\n")}`);
  if (problems.length) process.exitCode = 1;
}

await main();
// Renders every board in both themes and every prototype state, saving screenshots, clean markup and layout measurements.

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "../../apps/web/node_modules/@playwright/test/index.mjs";

import { measurePage } from "./lib/ground-text.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const pages = JSON.parse(readFileSync(join(ROOT, "scripts/design/ground-pages.json"), "utf8"));
const args = Object.fromEntries(process.argv.slice(2).map((arg) => arg.replace(/^--/, "").split("=")));
const origin = args.origin ?? "http://localhost:3660";
const widths = (args.widths ?? "1920,1440,768,390").split(",").map(Number);
const only = args.only?.split(",");

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const counter = await browser.newPage();
  const rows = [];
  for (const spec of pages.filter(({ name }) => !only || only.includes(name))) {
    for (const width of widths) rows.push(...(await measurePage(browser, counter, { origin, width, ...spec })));
  }
  await browser.close();
  const low = rows.filter(({ ratio }) => ratio < 4.5).sort((one, two) => one.ratio - two.ratio);
  for (const { name, width, scroll, text, ratio, colour } of low) {
    process.stdout.write(`${ratio.toFixed(2)}  ${name} ${width} scroll ${scroll}  ${colour}  "${text}"\n`);
  }
  process.stdout.write(`${rows.length} texts measured, ${low.length} below 4.5\n`);
  if (low.length > 0) process.exitCode = 1;
}

await main();
// Measures the contrast of every text on the app's pages in Midnight on the image, with the dots' pulse at its peak (P161, P174).

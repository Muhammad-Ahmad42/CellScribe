import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { ART, HTML_ART } from "./art/index.mjs";
import { SHOTS, shotHtml } from "./art/shots.mjs";
import { openBrowser, renderArt, renderHtml, renderHtmlArt } from "./lib/browser.mjs";
import { assetDir } from "./lib/theme.mjs";

async function renderShots(page) {
  const shots = {};
  for (const shot of SHOTS) {
    const { w, h, html } = shotHtml(shot);
    const file = `screenshots/${shot.id}.png`;
    await renderHtml(page, html, w, h, file);
    shots[shot.id] = { file, w, h };
  }
  return shots;
}

async function main() {
  for (const folder of ["png", "svg", "screenshots"]) mkdirSync(join(assetDir, folder), { recursive: true });
  const { browser, page, plainPage } = await openBrowser();
  const manifest = { art: {}, shots: {} };
  const only = process.argv.slice(2);
  for (const art of ART) if (!only.length || only.includes(art.id)) manifest.art[art.id] = await renderArt(page, art);
  if (only.length) return browser.close();
  for (const art of HTML_ART) manifest.art[art.id] = await renderHtmlArt(page, art);
  manifest.shots = await renderShots(plainPage);
  await browser.close();
  writeFileSync(join(assetDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  process.stdout.write(`rendered ${Object.keys(manifest.art).length} illustrations and ${Object.keys(manifest.shots).length} screenshots\n`);
}

await main();
// Renders every illustration and screenshot crop to PNG and writes the manifest the slide builder reads.

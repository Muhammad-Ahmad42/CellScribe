import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "../../../scripts/reference/node_modules/playwright/index.mjs";

import { assetDir } from "./theme.mjs";

const SCALE = 3;
const PAD = 10;

export async function openBrowser() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ deviceScaleFactor: SCALE });
  const plain = await browser.newContext({ deviceScaleFactor: 1 });
  return { browser, page: await context.newPage(), plainPage: await plain.newPage() };
}

export function svgDocument(art, visible) {
  const hidden = (layer) => (visible && visible !== layer.id ? 'display="none"' : "");
  const groups = art.layers.map((layer) => `<g id="L-${layer.id}" ${hidden(layer)}>${layer.svg}</g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${art.w}" height="${art.h}" viewBox="0 0 ${art.w} ${art.h}"><defs>${art.defs ?? ""}</defs>${groups}</svg>`;
}

async function show(page, art, visible, background) {
  await page.setViewportSize({ width: Math.ceil(art.w), height: Math.ceil(art.h) });
  await page.setContent(`<body style="margin:0;background:${background}">${svgDocument(art, visible)}</body>`);
}

async function layerBox(page, art, id) {
  const read = (name) => {
    const box = document.getElementById(name).getBBox();
    return [box.x, box.y, box.width, box.height];
  };
  const box = await page.evaluate(read, `L-${id}`);
  const x = Math.max(0, Math.floor(box[0] - PAD));
  const y = Math.max(0, Math.floor(box[1] - PAD));
  const right = Math.min(art.w, Math.ceil(box[0] + box[2] + PAD));
  const bottom = Math.min(art.h, Math.ceil(box[1] + box[3] + PAD));
  return { x, y, w: right - x, h: bottom - y };
}

export async function renderArt(page, art) {
  const layers = {};
  for (const layer of art.layers) {
    await show(page, art, layer.id, "transparent");
    const box = await layerBox(page, art, layer.id);
    const file = `png/${art.id}--${layer.id}.png`;
    const clip = { x: box.x, y: box.y, width: box.w, height: box.h };
    await page.screenshot({ path: join(assetDir, file), clip, omitBackground: true });
    layers[layer.id] = { file, ...box };
  }
  await show(page, art, null, art.bg ?? "transparent");
  await page.screenshot({ path: join(assetDir, `png/${art.id}.png`), omitBackground: !art.bg });
  writeFileSync(join(assetDir, `svg/${art.id}.svg`), svgDocument(art, null));
  return { w: art.w, h: art.h, layers };
}

function isolate(name) {
  const all = [...document.querySelectorAll("[data-layer]")];
  for (const element of all) element.style.visibility = name === null || element.dataset.layer === name ? "visible" : "hidden";
  if (name === null) return null;
  const box = all.find((element) => element.dataset.layer === name).getBoundingClientRect();
  return { x: Math.floor(box.x), y: Math.floor(box.y), w: Math.ceil(box.width), h: Math.ceil(box.height) };
}

export async function renderHtmlArt(page, art) {
  await page.setViewportSize({ width: art.w, height: art.h });
  await page.setContent(art.html);
  await page.evaluate(() => document.fonts.ready);
  const names = await page.evaluate(() => [...document.querySelectorAll("[data-layer]")].map((element) => element.dataset.layer));
  const layers = {};
  for (const name of names) {
    const box = await page.evaluate(isolate, name);
    const file = `png/${art.id}--${name}.png`;
    await page.screenshot({ path: join(assetDir, file), clip: { x: box.x, y: box.y, width: box.w, height: box.h }, omitBackground: true });
    layers[name] = { file, ...box };
  }
  await page.evaluate(isolate, null);
  await page.screenshot({ path: join(assetDir, `png/${art.id}.png`), omitBackground: true });
  return { w: art.w, h: art.h, layers };
}

export async function renderHtml(page, html, width, height, file) {
  await page.setViewportSize({ width, height });
  await page.setContent(html);
  await page.screenshot({ path: join(assetDir, file) });
}
// Drives the project's Chromium to turn each illustration layer into a cropped, transparent PNG.

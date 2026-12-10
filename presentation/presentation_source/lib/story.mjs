import { art, manifest, text } from "./deck.mjs";
import { heading } from "./layouts.mjs";
import { K, Z } from "./theme.mjs";

export function scene(slide, id, alt) {
  const names = {};
  for (const layer of Object.keys(manifest.art[id].layers)) names[layer] = art(slide, id, layer, 0, 0, { name: `${id}-${layer}`, alt: `${alt}: ${layer}` });
  return names;
}

export function story(slide, spec) {
  const layers = scene(slide, spec.art, spec.alt);
  if (spec.title) heading(slide, spec.title);
  if (spec.cite) text(slide, spec.cite, { x: 0.6, y: 7.1, w: 11.3, h: 0.24, size: 9, color: spec.dark ? K.mist : K.sage, name: "citation" });
  return layers;
}

export function line(slide, value, o) {
  text(slide, value, { size: Z.lead, ...o });
}

export const fade = (n, after = false, dur) => ({ n, e: "fade", after, ...(dur ? { dur } : {}) });
export const wipe = (n, dir = "left", after = false) => ({ n, e: "wipe", dir, after });
export const pulse = (n, after = true) => ({ n, e: "pulse", after });
// Places a story scene's layers full-bleed on a slide with its headline, and short helpers for animation steps.

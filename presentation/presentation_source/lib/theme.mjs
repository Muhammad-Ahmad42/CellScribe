import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const sourceDir = join(dirname(fileURLToPath(import.meta.url)), "..");
export const deckDir = join(sourceDir, "..");
export const assetDir = join(deckDir, "presentation_assets");

export const T = JSON.parse(readFileSync(join(sourceDir, "tokens.json"), "utf8"));
export const K = T.color;
export const C = Object.fromEntries(Object.entries(T.color).map(([name, value]) => [name, `#${value}`]));
export const F = T.font;
export const Z = T.size;
export const UNIT = T.slide.unitsPerInch;

export const ROLE = {
  real: { main: C.emerald, dark: C.jade, soft: C.tint, mid: C.mint },
  gen: { main: C.gen, dark: C.genDark, soft: C.genSoft, mid: C.genMid },
  disc: { main: C.disc, dark: C.discDark, soft: C.discSoft, mid: C.discMid },
};
// Loads the design tokens once and exposes colours, fonts, sizes and paths to every script.

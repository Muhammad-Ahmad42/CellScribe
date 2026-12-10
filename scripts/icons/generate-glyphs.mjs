import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { GLYPH_FILES } from "./glyph-map.mjs";

const root = resolve(import.meta.dirname, "../..");
const web = join(root, "apps/web");
const assets = join(web, "node_modules/@phosphor-icons/core/assets");
const out = join(web, "src/components/ui/icons");

function paths(name, weight) {
  const file = weight === "regular" ? name : `${name}-${weight}`;
  const svg = readFileSync(join(assets, weight, `${file}.svg`), "utf8");
  const found = [...svg.matchAll(/<path d="([^"]+)"( opacity="([^"]+)")?\/>/g)];
  if (found.length === 0 || /<(circle|rect|line|poly)/.test(svg)) {
    throw new Error(`Unexpected shapes in ${file}.svg`);
  }
  return found.map(([, data, , opacity]) => {
    const d = data.replace(/(\d)([a-zA-Z])/g, "$1 $2");
    return opacity ? [d, Number(opacity)] : [d];
  });
}

function source({ weight, icons, about }) {
  const exports = Object.entries(icons).map(
    ([exportName, name]) =>
      `export const ${exportName}: Glyph = ${JSON.stringify({ name, paths: paths(name, weight) })};`,
  );
  const head = 'import type { Glyph } from "./glyph-types";';
  return `${head}\n\n${exports.join("\n")}\n// ${about}\n`;
}

const written = GLYPH_FILES.map((entry) => {
  const target = join(out, entry.file);
  writeFileSync(target, source(entry));
  return target;
});
execFileSync(
  process.execPath,
  [join(web, "node_modules/prettier/bin/prettier.cjs"), "--write", ...written],
  { stdio: "inherit" },
);
// Writes the icon registry files from the Phosphor SVGs named in glyph-map.mjs, so a page carries only its own icons.

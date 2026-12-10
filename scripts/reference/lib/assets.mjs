import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { slugify } from "./boards.mjs";

const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg" };

export function fontNames(fontCss) {
  const names = new Map();
  const taken = new Set();
  const pattern = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g;
  for (const [, subset, body] of fontCss.matchAll(pattern)) {
    const family = (body.match(/font-family:\s*'([^']+)'/) ?? [])[1] ?? "font";
    const weight = (body.match(/font-weight:\s*(\d+)/) ?? [])[1] ?? "400";
    const id = (body.match(/url\("([^"]+)"\)/) ?? [])[1];
    if (!id || names.has(id)) continue;
    const base = `${slugify(family)}-${subset}`;
    const name = taken.has(base) ? `${base}-${weight}` : base;
    taken.add(name);
    names.set(id, `assets/fonts/${name}.woff2`);
  }
  return names;
}

function proposePath(id, file, context) {
  if (context.fonts.has(id)) return context.fonts.get(id);
  if (id === context.runtimeId) return "raw/runtime/dc-runtime.js";
  if (context.external.has(id)) return `raw/runtime/${context.external.get(id).split("/").pop()}`;
  if (IMAGE_TYPES[file.mime]) return `assets/background.${IMAGE_TYPES[file.mime]}`;
  return `assets/other/${id}`;
}

export function createRegistry(outDir) {
  return { outDir, byHash: new Map(), used: new Map() };
}

function register(registry, file, wanted) {
  const hash = createHash("sha256").update(file.bytes).digest("hex");
  if (registry.byHash.has(hash)) return registry.byHash.get(hash);
  const clash = registry.used.has(wanted);
  const path = clash ? wanted.replace(/(\.\w+)$/, `-${hash.slice(0, 8)}$1`) : wanted;
  registry.byHash.set(hash, path);
  registry.used.set(path, { hash, mime: file.mime, bytes: file.bytes.length });
  const target = join(registry.outDir, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, file.bytes);
  return path;
}

export function storeAssets(registry, bundle, template, fontCss) {
  const context = {
    fonts: fontNames(fontCss),
    runtimeId: (template.match(/<script src="([0-9a-f-]{36})"><\/script>/) ?? [])[1],
    external: new Map(bundle.external.map((item) => [item.uuid, item.id])),
  };
  const paths = new Map();
  for (const [id, file] of bundle.files) {
    paths.set(id, register(registry, file, proposePath(id, file, context)));
  }
  return paths;
}

export function listAssets(registry) {
  return [...registry.used.entries()]
    .map(([path, info]) => ({ path, mime: info.mime, bytes: info.bytes, sha256: info.hash.slice(0, 16) }))
    .sort((a, b) => a.path.localeCompare(b.path));
}
// Names and writes the files embedded in each board: fonts, the background image and the prototype runtime.

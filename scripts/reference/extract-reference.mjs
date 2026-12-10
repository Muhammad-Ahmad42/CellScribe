import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createRegistry, listAssets, storeAssets } from "./lib/assets.mjs";
import { describeBoard, linkName, listBoards, splitStyles } from "./lib/boards.mjs";
import { readBundle } from "./lib/bundle.mjs";
import { readTokens } from "./lib/tokens.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const designDir = join(root, "reference/design");
const outDir = join(root, "reference/extracted");

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function fromRaw(path) {
  return relative("raw", path).split("\\").join("/");
}

function resourceScript(bundle, paths) {
  const map = {};
  for (const item of bundle.external) map[item.id] = fromRaw(paths.get(item.uuid));
  return `<script>window.__resources = ${JSON.stringify(map)};</script>\n`;
}

function rawHtml(bundle, paths, slugByLink) {
  let html = bundle.template;
  for (const [id, path] of paths) html = html.split(id).join(fromRaw(path));
  html = html.replace(/href="(\w+)\.dc\.html"/g, (whole, name) =>
    slugByLink.has(name) ? `href="${slugByLink.get(name)}.html"` : whole,
  );
  return html.replace('<script src="runtime/dc-runtime.js">', `${resourceScript(bundle, paths)}<script src="runtime/dc-runtime.js">`);
}

function unpackBoards(outer) {
  return listBoards(outer.template).map((board) => {
    const bundle = readBundle(outer.files.get(board.pageId).bytes.toString("utf8"));
    return { board, bundle, styles: splitStyles(bundle.template), details: describeBoard(bundle.template) };
  });
}

function localStyle(styles, paths) {
  let css = styles.local.trim();
  for (const [id, path] of paths) css = css.split(id).join(`../${path}`);
  return css;
}

function writeBoard(entry, registry, slugByLink) {
  const paths = storeAssets(registry, entry.bundle, entry.bundle.template, entry.styles.fonts);
  write(join(outDir, "raw", `${entry.board.slug}.html`), rawHtml(entry.bundle, paths, slugByLink));
  const { pageId, ...board } = entry.board;
  return {
    ...board,
    ...entry.details,
    links: entry.details.links.map((name) => slugByLink.get(name) ?? name),
    localStyle: localStyle(entry.styles, paths),
    fontCss: [...paths].reduce((css, [id, path]) => css.split(id).join(path), entry.styles.fonts.trim()),
  };
}

function writeShared(entries, boards) {
  const hashes = new Set(entries.map((entry) => createHash("sha256").update(entry.styles.shared).digest("hex")));
  if (hashes.size !== 1) throw new Error(`The shared stylesheet differs between boards: ${hashes.size} versions`);
  const shared = `${entries[0].styles.shared.trim()}\n`;
  write(join(outDir, "cs-foundation.css"), shared);
  const fonts = boards.map((board) => board.fontCss).sort((a, b) => b.length - a.length)[0];
  write(join(outDir, "fonts.css"), `${fonts}\n`);
  const tokens = readTokens(shared, "reference/extracted/cs-foundation.css");
  write(join(root, "docs/design/tokens.json"), `${JSON.stringify(tokens, null, 2)}\n`);
  return tokens;
}

function main() {
  const file = readdirSync(designDir).find((name) => name.endsWith(".html"));
  const outer = readBundle(readFileSync(join(designDir, file), "utf8"));
  const entries = unpackBoards(outer);
  const slugByLink = new Map(entries.map((entry) => [linkName(entry.details.title), entry.board.slug]));
  const registry = createRegistry(outDir);
  const boards = entries.map((entry) => writeBoard(entry, registry, slugByLink));
  const tokens = writeShared(entries, boards);
  const summary = boards.map(({ fontCss, ...board }) => board);
  write(join(outDir, "boards.json"), `${JSON.stringify({ source: `reference/design/${file}`, boards: summary, assets: listAssets(registry) }, null, 2)}\n`);
  const counts = Object.fromEntries(Object.entries(tokens.themes).map(([name, theme]) => [name, Object.keys(theme.tokens).length]));
  process.stdout.write(`${boards.length} boards, ${registry.used.size} assets, tokens ${JSON.stringify(counts)}\n`);
}

main();
// Unpacks the design export into raw boards, assets, the shared stylesheet, the font rules and the token file.

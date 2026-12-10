import { readFileSync } from "node:fs";

import type { TokenMap } from "../src/source.ts";

export const ROOT = new URL("../../../", import.meta.url);
export const readText = (path: string) => readFileSync(new URL(path, ROOT), "utf8");
export const generatedCss = () => readText("packages/tokens/generated/tokens.css");

export function blockAfter(css: string, opener: string): TokenMap {
  const start = css.indexOf(opener);
  if (start < 0) return {};
  const map: TokenMap = {};
  for (const line of css.slice(start + opener.length).split("\n")) {
    const text = line.trim();
    if (text.startsWith("}") || text.startsWith("@keyframes")) break;
    const match = /^(--[a-z0-9-]+):\s*(.+);$/.exec(text);
    if (match?.[1] && match[2] !== undefined) map[match[1]] = match[2];
  }
  return map;
}
// Test helpers: the repository root, file reading, and the custom properties of one block in the generated theme.

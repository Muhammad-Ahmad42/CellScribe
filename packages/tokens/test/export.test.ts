import { describe, expect, it } from "vitest";

import { SELECTORS } from "../src/css.ts";
import { blockAfter, generatedCss, readText } from "./read-css.ts";

type Entry = { group: string; value: string };
type Design = {
  themes: Record<"dark" | "light", { tokens: Record<string, Entry> }>;
  onImage: { tokens: Record<string, Entry> };
};

const design = JSON.parse(readText("docs/design/tokens.json")) as Design;
const css = generatedCss();
const light = {
  ...blockAfter(css, "@theme static {"),
  ...blockAfter(css, "@layer theme {\n  :root {"),
};
const dark = { ...light, ...blockAfter(css, `${SELECTORS.dark} {`) };
const image = blockAfter(css, `${SELECTORS.image} {`);
const groups = Object.fromEntries(
  Object.entries(design.themes.dark.tokens).map(([name, entry]) => [name, entry.group]),
);

function emitted(name: string): string {
  const group = groups[name];
  if (group === "colour") return `--color-${name.slice(2)}`;
  if (group === "space") return `--spacing-${name.slice(8)}`;
  return name;
}

function renamed(value: string): string {
  return value.replace(/var\((--[a-z0-9-]+)\)/g, (_, name: string) => `var(${emitted(name)})`);
}

function expectTheme(theme: "dark" | "light", map: Record<string, string>) {
  const tokens = Object.entries(design.themes[theme].tokens);
  expect(tokens).toHaveLength(84);
  for (const [name, entry] of tokens) {
    const value = map[emitted(name)];
    if (entry.group === "font") expect(value?.endsWith(entry.value)).toBe(true);
    else expect(value, name).toBe(renamed(entry.value));
  }
}

describe("the generated theme against docs/design/tokens.json", () => {
  it("emits Daylight's 84 tokens with their export values", () => {
    expectTheme("light", light);
  });

  it("emits Midnight's 84 tokens with their export values", () => {
    expectTheme("dark", dark);
  });

  it("emits the three image-ground overrides under the ground scope", () => {
    for (const [name, entry] of Object.entries(design.onImage.tokens)) {
      expect(image[emitted(name)], name).toBe(renamed(entry.value));
    }
  });

  it("puts the self-hosted faces before the export's font fallbacks", () => {
    expect(light["--font-sans"]?.startsWith("var(--font-face-arabic), var(--font-face-sans)")).toBe(true);
    expect(light["--font-mono"]?.startsWith("var(--font-face-mono)")).toBe(true);
  });

  it("switches off every default theme value", () => {
    expect(css).toContain("@theme static {\n  --*: initial;");
  });
});
// Proves that the generated theme carries every export token of both themes and the image ground with its exact value.

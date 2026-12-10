import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { mixColours, parseColour, formatColour } from "../src/colour.ts";
import { buildOutputs } from "../src/outputs.ts";
import { resolveAll } from "../src/resolve.ts";
import { loadSource, themeMap } from "../src/source.ts";
import { readText } from "./read-css.ts";

const source = loadSource();

function namesIn05b(): string[] {
  const names = new Set<string>();
  for (const line of readText("docs/implementation/05b-component-tokens.md").split("\n")) {
    const cell = line.startsWith("| ") ? line.split(" | ")[2] : undefined;
    for (const match of cell?.matchAll(/`(--[a-z0-9-]+)`/g) ?? []) {
      if (match[1]) names.add(match[1]);
    }
  }
  return [...names];
}

describe("the token source", () => {
  it("holds every theme variable that 05b names", () => {
    const known = new Set([
      ...Object.keys(themeMap(source, "dark")),
      ...Object.keys(source.ground),
      ...Object.keys(source.gallery),
    ]);
    const missing = namesIn05b().filter((name) => !known.has(name));
    expect(missing).toEqual([]);
  });

  it("keeps every spacing positive; negative margins negate it in the class", () => {
    const negative = Object.entries(themeMap(source, "dark")).filter(
      ([name, value]) => name.startsWith("--spacing-") && value.trim().startsWith("-"),
    );
    expect(negative).toEqual([]);
  });

  it("never names a size in both --spacing-* and --container-*, which max-w-* would read from spacing", () => {
    const names = [
      ...Object.keys(themeMap(source, "dark")),
      ...Object.keys(themeMap(source, "light")),
      ...Object.keys(source.ground),
      ...Object.keys(source.gallery),
    ];
    const tail = (prefix: string) =>
      new Set(names.filter((name) => name.startsWith(prefix)).map((name) => name.slice(prefix.length)));
    const spacing = tail("--spacing-");
    const both = [...tail("--container-")].filter((name) => spacing.has(name));
    expect(both).toEqual([]);
  });

  it("matches the generated files, so nobody edits them by hand", () => {
    const target = new URL("../generated/", import.meta.url);
    for (const [path, content] of Object.entries(buildOutputs(source))) {
      expect(readFileSync(new URL(path, target), "utf8"), path).toBe(content);
    }
  });
});

describe("the resolver", () => {
  it("mixes a colour with transparent as CSS does", () => {
    const text = parseColour("#0B1712");
    const clear = parseColour("transparent");
    expect(text && clear && formatColour(mixColours(text, 0.07, clear))).toBe(
      "rgba(11, 23, 18, 0.07)",
    );
  });

  it("follows variables and mixes inside other values", () => {
    const map = resolveAll({
      "--a": "#10B981",
      "--b": "0 8px 24px color-mix(in srgb, var(--a) 35%, transparent)",
      "--c": "var(--missing)",
    });
    expect(map["--b"]).toBe("0 8px 24px rgba(16, 185, 129, 0.35)");
    expect(map["--c"]).toBeUndefined();
  });

  it("drops the web-only font faces from the plain outputs", () => {
    expect(resolveAll(themeMap(source, "light"))["--font-sans"]?.startsWith("Inter")).toBe(true);
  });
});
// Checks the token source against 05b, the generated files against the source, and the resolver's colour maths.

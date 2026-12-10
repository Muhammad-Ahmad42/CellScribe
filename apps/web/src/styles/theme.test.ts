import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { compile } from "tailwindcss";
import { beforeAll, describe, expect, it } from "vitest";

const entry = join(process.cwd(), "src", "styles", "globals.css");
const require = createRequire(entry);

async function loadStylesheet(id: string, base: string) {
  const path = require.resolve(
    id === "tailwindcss" ? "tailwindcss/index.css" : id,
    {
      paths: [base],
    },
  );
  return { path, base: dirname(path), content: readFileSync(path, "utf8") };
}

let build: (candidates: string[]) => string;

beforeAll(async () => {
  const compiler = await compile(readFileSync(entry, "utf8"), {
    base: dirname(entry),
    loadStylesheet,
  });
  build = compiler.build;
});

const ruleFor = (css: string, name: string) =>
  new RegExp(`\\.${name}\\s*\\{`).test(css);

describe("the Tailwind theme (05 §2.2, 05 §14)", () => {
  it("produces nothing for classes outside the tokens", () => {
    const css = build([
      "p-5",
      "bg-red-500",
      "text-sm",
      "rounded-xl",
      "shadow-md",
    ]);
    for (const name of [
      "p-5",
      "bg-red-500",
      "text-sm",
      "rounded-xl",
      "shadow-md",
    ]) {
      expect(ruleFor(css, name), name).toBe(false);
    }
  });

  it("produces the token utilities, zero included", () => {
    const names = [
      "p-4",
      "bg-surface-1",
      "text-label",
      "rounded-md",
      "px-card-inline",
      "p-0",
      "inset-0",
    ];
    const css = build(names);
    for (const name of names) expect(ruleFor(css, name), name).toBe(true);
  });

  it("reads colours from variables, so both themes switch without a dark variant", () => {
    expect(build(["bg-surface-1"])).toContain("var(--color-surface-1)");
  });

  it("reads shadows from variables, so themes and the image ground can swap them", () => {
    expect(build(["shadow-(--shadow-panel)"])).toContain(
      "--tw-shadow: var(--shadow-panel)",
    );
    expect(ruleFor(build(["shadow-card", "shadow-panel"]), "shadow-card")).toBe(
      false,
    );
  });

  it("sets a whole type style with one utility", () => {
    const css = build(["text-page-title"]);
    expect(css).toContain("var(--text-page-title--line-height)");
    expect(css).toContain("var(--text-page-title--font-weight)");
    expect(css).toContain("var(--text-page-title--letter-spacing)");
  });

  it("hides the ground on solid grounds", () => {
    const css = build(["solid-ground:hidden"]);
    expect(css).toContain('[data-theme$="-solid"]');
    expect(css).toContain("prefers-reduced-transparency: reduce");
  });
});
// Compiles class names through the real Tailwind entry: stray classes produce nothing, token classes read their variables.

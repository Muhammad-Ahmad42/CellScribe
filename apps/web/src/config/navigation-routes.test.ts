import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

import { describe, expect, it } from "vitest";

import { NAV_ENTRY_LIST, NAV_REDIRECTS, NOT_FOUND_ROUTES } from "./navigation";

const APP = join(process.cwd(), "src", "app");

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory()) return item.name === "(dev)" ? [] : pageFiles(path);
    return item.name === "page.tsx" ? [path] : [];
  });
}

function routeOf(file: string): string {
  const segments = relative(APP, dirname(file))
    .split(sep)
    .filter((segment) => segment && !/^\(.+\)$/.test(segment));
  return `/${segments.join("/")}`;
}

const PAGES = new Map(pageFiles(APP).map((file) => [routeOf(file), file]));

describe("C1 every route is stubbed (06 §3.2, 06b)", () => {
  it("has a page.tsx for every entry, and an entry, redirect or not-found route for every page.tsx", () => {
    const expected = [
      ...NAV_ENTRY_LIST.map((entry) => entry.path),
      ...NAV_REDIRECTS.map((redirect) => redirect.path),
      ...NOT_FOUND_ROUTES,
    ];
    expect([...PAGES.keys()].sort()).toEqual(expected.toSorted());
  });

  it("puts each entry in the route group its scope names", () => {
    const group = { public: "(auth)", setup: "(setup)" } as const;
    for (const entry of NAV_ENTRY_LIST) {
      const file = PAGES.get(entry.path) ?? "";
      const wanted =
        entry.scope === "public" || entry.scope === "setup"
          ? group[entry.scope]
          : "(app)";
      expect(relative(APP, file).split(sep)[0], entry.path).toBe(wanted);
    }
  });

  it("titles each entry's page by its ID, and a page still a stub names that same ID", () => {
    for (const entry of NAV_ENTRY_LIST) {
      const source = readFileSync(PAGES.get(entry.path) ?? "", "utf8");
      expect(source, entry.path).toContain(`routeMetadata("${entry.id}")`);
      if (source.includes("<RouteStub")) {
        expect(source, entry.path).toContain(`<RouteStub id="${entry.id}" />`);
      }
    }
  });

  it("gives each catch-all a not-found.tsx beside it, and the root one too", () => {
    for (const route of NOT_FOUND_ROUTES) {
      const file = PAGES.get(route) ?? "";
      expect(existsSync(join(dirname(dirname(file)), "not-found.tsx"))).toBe(
        true,
      );
    }
    expect(existsSync(join(APP, "not-found.tsx"))).toBe(true);
  });
});
// Tests both ways that every page.tsx has a navigation entry and every entry a page.tsx, in its group, composing its stub.

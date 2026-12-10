import { describe, expect, it } from "vitest";

import { NAV_ENTRY_LIST } from "@/config/navigation";

import { RAIL_GLYPHS } from "./rail-glyphs";

describe("C1 rail icons (C1 §4.1)", () => {
  it("names only icons the kit draws, one per rail area, in the Navigation board's set", () => {
    const icons = NAV_ENTRY_LIST.flatMap((entry) =>
      entry.rail ? [entry.rail.icon] : [],
    );
    expect(icons).toHaveLength(14);
    expect(new Set(icons).size).toBe(14);
    for (const icon of icons) expect(RAIL_GLYPHS[icon]).toBeDefined();
  });
});
// Tests that every rail icon in the navigation config has its kit glyph, so the frame can draw it.

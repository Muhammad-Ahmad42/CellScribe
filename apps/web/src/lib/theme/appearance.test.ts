import { describe, expect, it } from "vitest";

import { readAppearance, THEMES, themeName } from "./appearance";

describe("the stored appearance (05 §2.2, P43)", () => {
  it("opens in Midnight with glass when nothing is stored", () => {
    expect(readAppearance(undefined)).toEqual({ mode: "dark", solid: false });
    expect(readAppearance("something-else")).toEqual({
      mode: "dark",
      solid: false,
    });
  });

  it("round-trips every theme through its mode and surfaces", () => {
    for (const theme of THEMES)
      expect(themeName(readAppearance(theme))).toBe(theme);
  });
});
// Unit tests of the appearance names: the default and the four stored themes.

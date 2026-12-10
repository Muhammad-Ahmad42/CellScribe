import type { Glyph, Shape } from "./glyph-types";

export const logoBarsGlyph: Glyph = {
  shapes: [
    ["path", { d: "M6 18 v-4" }],
    ["path", { d: "M12 18 V9" }],
    ["path", { d: "M18 18 V5" }],
  ] as readonly Shape[],
};
export const statusUnknownGlyph: Glyph = {
  shapes: [
    ["circle", { cx: "12", cy: "12", r: "9", strokeDasharray: "3.5 3" }],
  ] as readonly Shape[],
};
export const statusMinorGlyph: Glyph = {
  shapes: [
    [
      "circle",
      { cx: "12", cy: "12", r: "4", fill: "currentColor", stroke: "none" },
    ],
  ] as readonly Shape[],
};
// The three marks Phosphor does not draw: the logo's bars, the Minor dot and the dashed "not enough data" circle.

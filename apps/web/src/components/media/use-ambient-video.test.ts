import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ambientVideoAllowed } from "./use-ambient-video";

type Conditions = {
  wide: boolean;
  lessTransparency: boolean;
  saveData: boolean;
  hidden: boolean;
  theme: string;
};

const ALLOWED: Conditions = {
  wide: true,
  lessTransparency: false,
  saveData: false,
  hidden: false,
  theme: "dark",
};

function arrange(overrides: Partial<Conditions>) {
  const conditions = { ...ALLOWED, ...overrides };
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: query.includes("transparency")
        ? conditions.lessTransparency
        : conditions.wide,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
  Object.defineProperty(navigator, "connection", {
    configurable: true,
    value: { saveData: conditions.saveData },
  });
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: conditions.hidden ? "hidden" : "visible",
  });
  document.documentElement.dataset.theme = conditions.theme;
}

beforeEach(() => arrange({}));
afterEach(() => {
  delete document.documentElement.dataset.theme;
});

describe("the ambient video's conditions (05 §12, 09 §2.2)", () => {
  it("plays on a wide screen in Midnight glass with nothing against it", () => {
    expect(ambientVideoAllowed()).toBe(true);
  });

  it.each<[string, Partial<Conditions>]>([
    ["phones, or reduced motion", { wide: false }],
    ["reduced transparency", { lessTransparency: true }],
    ["data saver", { saveData: true }],
    ["Daylight", { theme: "light" }],
    ["solid surfaces", { theme: "dark-solid" }],
  ])("stays on the poster for %s", (_, overrides) => {
    arrange(overrides);
    expect(ambientVideoAllowed()).toBe(false);
  });
});
// Unit tests of when the optional ambient loop may play and when the poster stays alone.

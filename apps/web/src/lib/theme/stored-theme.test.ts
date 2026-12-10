import { afterEach, describe, expect, it } from "vitest";

import { THEME_STORAGE_KEY } from "./appearance";
import { storedThemeName } from "./stored-theme";

describe("the stored appearance outside the provider", () => {
  afterEach(() => window.localStorage.clear());

  it("reads the stored Daylight with solid surfaces", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "light-solid");
    expect(storedThemeName()).toBe("light-solid");
  });

  it("falls back to Midnight when nothing or something unknown is stored", () => {
    expect(storedThemeName()).toBe("dark");
    window.localStorage.setItem(THEME_STORAGE_KEY, "sepia");
    expect(storedThemeName()).toBe("dark");
  });
});
// Tests the stored appearance read for the global error page: a stored theme, and Midnight as the fallback.

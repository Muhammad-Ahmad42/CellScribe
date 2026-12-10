import { expect, test } from "@playwright/test";

import { F1_CHOICES, f1With, OVERVIEW, overviewTitle } from "./f1-kit";
import { openFrame, seriousViolations } from "./frame-kit";

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test.describe(`F1 passes accessibility checks in both themes: ${theme} at ${width}`, () => {
      test("default", async ({ page }) => {
        await openFrame(page, OVERVIEW, { width, theme, choices: F1_CHOICES });
        await expect(overviewTitle(page)).toBeVisible();
        await expect(
          page.getByText("Sent on their own today, 2"),
        ).toBeAttached();
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("empty", async ({ page }) => {
        const choices = f1With({ overrides: { emailAgent: "empty" } });
        await openFrame(page, OVERVIEW, { width, theme, choices });
        await expect(page.getByText("No emails yet")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("error", async ({ page }) => {
        const choices = f1With({ overrides: { emailAgent: "error" } });
        await openFrame(page, OVERVIEW, { width, theme, choices });
        await expect(
          page.getByText("Couldn't load today's emails").first(),
        ).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    });
  }
}
// F1's accessibility checks (F1 AC13): axe at 1440 and 390 in both themes, on the default, empty and error views.

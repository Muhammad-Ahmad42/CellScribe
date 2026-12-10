import { expect, test } from "@playwright/test";

import { F4_CHOICES, f4With, JOBS, queueTitle } from "./f4-kit";
import { openFrame, seriousViolations } from "./frame-kit";

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test.describe(`F4 passes accessibility checks in both themes: ${theme} at ${width}`, () => {
      test("default", async ({ page }) => {
        await openFrame(page, JOBS, { width, theme, choices: F4_CHOICES });
        await expect(queueTitle(page)).toBeVisible();
        await expect(page.getByText("Showing 8 jobs").first()).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("failed", async ({ page }) => {
        await openFrame(page, `${JOBS}?state=failed`, {
          width,
          theme,
          choices: F4_CHOICES,
        });
        await expect(page.getByText("Showing 1 job").first()).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("empty", async ({ page }) => {
        const choices = f4With({ scenario: "empty" });
        await openFrame(page, JOBS, { width, theme, choices });
        await expect(page.getByText("Nothing in the queue")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    });
  }
}
// F4's accessibility checks (F4 AC14): axe at 1440 and 390 in both themes, on the default, failed and empty views.

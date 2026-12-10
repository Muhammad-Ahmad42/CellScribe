import { expect, test } from "@playwright/test";

import { f6With, F6_CHOICES, REPLIES, repliesTitle } from "./f6-kit";
import { openFrame, seriousViolations } from "./frame-kit";

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 1024, 390]) {
    test.describe(`F6 passes accessibility checks in both themes: ${theme} at ${width}`, () => {
      test("default", async ({ page }) => {
        await openFrame(page, REPLIES, { width, theme, choices: F6_CHOICES });
        await expect(repliesTitle(page)).toBeVisible();
        await expect(
          page.getByText("Showing 50 replies").first(),
        ).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("empty", async ({ page }) => {
        const choices = f6With({ scenario: "empty" });
        await openFrame(page, REPLIES, { width, theme, choices });
        await expect(page.getByText("No replies sent yet")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("stale", async ({ page }) => {
        const choices = f6With({ scenario: "stale" });
        await openFrame(page, REPLIES, { width, theme, choices });
        await expect(page.getByText("Stale data.")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    });
  }
}
// F6's accessibility checks (F6 AC13): axe at 1440, 1024 and 390 in both themes, on the default, empty and stale views.

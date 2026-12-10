import { expect, test } from "@playwright/test";

import { seriousViolations } from "./frame-kit";
import { openIssue } from "./worklist-kit";

const FACT = "kpi_value.Q2hYv7Lk";

test.describe("O5 · Figure source layout", () => {
  for (const width of [1440, 1024, 768, 390]) {
    test(`O5 at four widths: ${width}`, async ({ page }) => {
      await openIssue(page, { width }, `?figure=${FACT}`);
      const dialog = page.getByRole("dialog", { name: "Source of 51.5%" });
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(400);
      const box = await dialog.boundingBox();
      expect(box).not.toBeNull();
      const { width: shown } = box!;
      if (width >= 768) expect(Math.round(shown)).toBeLessThanOrEqual(560);
      else expect(shown).toBeLessThanOrEqual(width - 40 + 1);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);
      if (width < 768) {
        await expect(dialog.locator("table:visible")).toHaveCount(0);
      } else {
        await expect(dialog.getByRole("table")).toBeVisible();
      }
    });
  }

  for (const theme of ["dark", "light"]) {
    test(`O5 passes accessibility checks in both themes: ${theme}`, async ({
      page,
    }) => {
      await openIssue(page, { theme }, `?figure=${FACT}`);
      await expect(
        page.getByRole("dialog", { name: "Source of 51.5%" }),
      ).toBeVisible();
      await page.waitForTimeout(400);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
});
// Browser tests of O5's widths and accessibility (O5 §13): the dialog and its cards at four widths, axe in both themes.

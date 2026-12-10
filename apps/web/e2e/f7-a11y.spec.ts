import { expect, test } from "@playwright/test";

import { openFrame, seriousViolations } from "./frame-kit";
import { F7_CHOICES, f7With, INFECTED, QUARANTINE, STATEMENT } from "./f7-kit";

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 1024, 390]) {
    test.describe(`F7 passes accessibility checks in both themes: ${theme} at ${width}`, () => {
      test("with the panel or the drawer", async ({ page }) => {
        const path = `${QUARANTINE}?email=${INFECTED}`;
        await openFrame(page, path, { width, theme, choices: F7_CHOICES });
        const name = "Held email";
        await expect(
          page.getByRole(width >= 1280 ? "complementary" : "dialog", { name }),
        ).toBeVisible();
        await expect(
          page.getByText("Infected attachment").first(),
        ).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("list only", async ({ page }) => {
        await openFrame(page, QUARANTINE, {
          width,
          theme,
          choices: F7_CHOICES,
        });
        await expect(page.getByText("Held emails · 8")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("empty", async ({ page }) => {
        const choices = f7With({ scenario: "empty" });
        await openFrame(page, QUARANTINE, { width, theme, choices });
        await expect(page.getByText("No emails held")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("view only", async ({ page }) => {
        const choices = f7With({ rolePreset: "manager" });
        const path = `${QUARANTINE}?email=${STATEMENT}`;
        await openFrame(page, path, { width, theme, choices });
        await expect(page.getByText("View only.")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    });
  }
}
// F7's accessibility checks (F7 AC16): axe at 1440, 1024 and 390 in both themes, on the panel or drawer, the list, empty and view only.

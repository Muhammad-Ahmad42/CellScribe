import { expect, test } from "@playwright/test";

import {
  dialogSettled,
  E7_CHOICES,
  items,
  NOTE,
  rulesShown,
  themed,
} from "./approvals-kit";
import { APPROVALS, openFrame, seriousViolations } from "./frame-kit";

for (const theme of ["dark", "light"]) {
  test.describe(`E7 passes accessibility checks in both themes: ${theme}`, () => {
    test("default", async ({ page }) => {
      await openFrame(page, APPROVALS, { theme, choices: E7_CHOICES });
      await expect(items(page)).toHaveCount(3);
      await rulesShown(page);
      await themed(page, theme);
      expect(await seriousViolations(page)).toEqual([]);
    });

    test("empty", async ({ page }) => {
      const choices = { ...E7_CHOICES, scenario: "empty" };
      await openFrame(page, APPROVALS, { theme, choices });
      await expect(page.getByText("Nothing waits for you")).toBeVisible();
      await rulesShown(page);
      await themed(page, theme);
      expect(await seriousViolations(page)).toEqual([]);
    });

    test("view only", async ({ page }) => {
      const choices = { ...E7_CHOICES, rolePreset: "viewer" };
      await openFrame(page, APPROVALS, { theme, choices });
      await expect(page.getByText("View only.")).toBeVisible();
      await expect(page.getByText("Nothing waits for you")).toBeVisible();
      await rulesShown(page);
      await themed(page, theme);
      expect(await seriousViolations(page)).toEqual([]);
    });

    test("O7 open", async ({ page }) => {
      await openFrame(page, APPROVALS, { theme, choices: E7_CHOICES });
      await page.getByRole("button", { name: `Reject ${NOTE}` }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await dialogSettled(page);
      await themed(page, theme);
      expect(await seriousViolations(page)).toEqual([]);
    });
  });
}
// E7's accessibility checks (E7 AC18): the theme asserted, then axe on the default, empty and view-only lists and with O7 open.

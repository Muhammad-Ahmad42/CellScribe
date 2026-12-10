import { expect, type Page, test } from "@playwright/test";

import {
  dialogOf,
  fillFirst,
  openDialog,
  openInvitations,
  violations,
} from "./b6-kit";

const themed = (page: Page, theme: string) =>
  expect(page.locator("html")).toHaveAttribute("data-theme", theme);

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 1024, 390]) {
    test.describe(`O12 passes accessibility checks in both themes: ${theme} at ${width}`, () => {
      test("one row", async ({ page }) => {
        await openInvitations(page, { width, theme });
        await openDialog(page);
        await themed(page, theme);
        expect(await violations(page)).toEqual([]);
      });

      test("three rows", async ({ page }) => {
        await openInvitations(page, { width, theme });
        await openDialog(page);
        const add = dialogOf(page).getByRole("button", {
          name: "Add a person",
        });
        await add.click();
        await add.click();
        await expect(
          dialogOf(page).getByRole("textbox", { name: "Work email" }),
        ).toHaveCount(3);
        expect(await violations(page)).toEqual([]);
      });

      test("row errors", async ({ page }) => {
        await openInvitations(page, { width, theme });
        await openDialog(page);
        await fillFirst(page, "sara.nasser@example.com", "Engineer");
        await dialogOf(page).getByRole("button", { name: /^Send/ }).click();
        await expect(dialogOf(page).getByText(/already waiting/)).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });

      test("failed options", async ({ page }) => {
        await openInvitations(page, {
          width,
          theme,
          choices: { overrides: { admin: "partial" } },
        });
        await page
          .getByRole("button", { name: "Invite people" })
          .first()
          .click();
        await expect(dialogOf(page).getByRole("alert")).toBeVisible();
        await page.waitForTimeout(500);
        expect(await violations(page)).toEqual([]);
      });
    });
  }
}
// O12's accessibility checks: axe in both themes at 1440, 1024 and 390 with one row, three rows, row errors and failed options.

import { expect, type Page, test } from "@playwright/test";

import { openInvitations, variant, violations } from "./b6-kit";

const themed = (page: Page, theme: string) =>
  expect(page.locator("html")).toHaveAttribute("data-theme", theme);

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 1024, 768, 390]) {
    test.describe(`B6 passes accessibility checks in both themes: ${theme} at ${width}`, () => {
      test("default", async ({ page }) => {
        await openInvitations(page, { width, theme });
        await expect(
          page.getByText("sara.nasser@example.com").first(),
        ).toBeAttached();
        await themed(page, theme);
        expect(await violations(page)).toEqual([]);
      });

      test("every state", async ({ page }) => {
        await openInvitations(page, {
          width,
          theme,
          choices: variant("allStates"),
        });
        await expect(
          page.getByText("sara.nasser@example.com").first(),
        ).toBeAttached();
        expect(await violations(page)).toEqual([]);
      });

      test("empty", async ({ page }) => {
        await openInvitations(page, {
          width,
          theme,
          choices: { scenario: "empty" },
        });
        await expect(page.getByText("No one invited yet")).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });

      test("error", async ({ page }) => {
        await openInvitations(page, {
          width,
          theme,
          choices: { overrides: { admin: "error" } },
        });
        await expect(
          page.getByText("Couldn't load the invitations"),
        ).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });
    });
  }
}
// B6's accessibility checks: axe in both themes at 1440, 1024, 768 and 390 for the list, every state, empty and error.

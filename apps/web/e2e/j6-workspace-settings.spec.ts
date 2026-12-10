import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const SETTINGS = `/w/${NORTH}/settings/general`;
const ADMIN: Choices = { rolePreset: "org_admin" };

const open = (
  page: Page,
  width: number,
  choices: Choices = ADMIN,
  theme = "dark",
) => openFrame(page, SETTINGS, { width, choices, theme });

const nameField = (page: Page) =>
  page.getByRole("textbox", { name: "Workspace name" });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J6 · Workspace settings", () => {
  for (const width of [1440, 390]) {
    test(`J6 at ${width}: the cards, the KPI table and no sideways scroll`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Workspace settings", level: 1 }),
      ).toBeVisible();
      await expect(nameField(page)).toHaveValue("North region");
      const target = page.getByRole("textbox", {
        name: "Target for PSCell change success, in %",
      });
      await expect(target).toHaveValue("98");
      await expect(
        page.getByRole("button", { name: "Save changes" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j6-${width}.png`),
        fullPage: true,
      });
    });
  }

  test("J6 renames the workspace in the top bar", async ({ page }) => {
    await open(page, 1440);
    await nameField(page).fill("North cluster");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Settings saved").first()).toBeVisible();
    await expect(
      page.getByRole("banner").getByText("North cluster").first(),
    ).toBeVisible();
  });

  test("J6 is view only for a manager", async ({ page }) => {
    await open(page, 390, { rolePreset: "manager" });
    await expect(
      page.getByText("Workspace admins can change these settings."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save changes" }),
    ).toHaveCount(0);
    await page.screenshot({
      path: test.info().outputPath("j6-390-view-only.png"),
      fullPage: true,
    });
  });

  test("J6 shows its error under scenario error", async ({ page }) => {
    await open(page, 1440, { ...ADMIN, overrides: { admin: "error" } });
    await expect(
      page.getByText("Couldn't load the workspace settings"),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  for (const theme of ["dark", "light"]) {
    for (const width of [1440, 390]) {
      test(`J6 passes accessibility checks: ${theme} at ${width}`, async ({
        page,
      }) => {
        await open(page, width, ADMIN, theme);
        await expect(nameField(page)).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
});
// Browser tests of J6 (J6 §13): the page at 1440 and 390, the rename in the top bar, view only, the error, and axe in both themes.

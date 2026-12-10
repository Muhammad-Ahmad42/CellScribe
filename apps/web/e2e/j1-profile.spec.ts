import { expect, type Page, test } from "@playwright/test";

import { type Choices, openFrame, seriousViolations } from "./frame-kit";

const PROFILE = "/account/profile";

const open = (
  page: Page,
  width: number,
  choices: Choices = {},
  theme = "dark",
) => openFrame(page, PROFILE, { width, choices, theme });

const nameField = (page: Page) =>
  page.getByRole("textbox", { name: "Your name" });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

const themeOf = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset.theme);

test.describe("J1 · Profile", () => {
  for (const width of [1440, 390]) {
    test(`J1 at ${width}: the page, the settings menu and no sideways scroll`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Profile", level: 1 }),
      ).toBeVisible();
      await expect(nameField(page)).toHaveValue("Muhammad Aziz");
      await expect(
        page.getByRole("region", { name: "How you sign in" }),
      ).toBeVisible();
      if (width >= 1024) {
        await expect(
          page
            .locator('a[aria-current="page"]:visible', { hasText: "Profile" })
            .first(),
        ).toBeVisible();
      } else {
        await expect(
          page.getByRole("button", { name: /Profile/ }).first(),
        ).toBeVisible();
      }
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j1-${width}.png`),
        fullPage: true,
      });
    });
  }

  test("J1 saves the name and shows the toast", async ({ page }) => {
    await open(page, 1440);
    await nameField(page).fill("Ada Lovelace");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile saved").first()).toBeVisible();
    await expect(nameField(page)).toHaveValue("Ada Lovelace");
  });

  test("J1 keeps the theme per browser", async ({ page }) => {
    await open(page, 1440);
    const theme = page.getByRole("group", { name: "Theme" });
    await theme.getByRole("button", { name: "Light" }).click();
    expect(await themeOf(page)).toBe("light");
    await page.reload();
    await expect(nameField(page)).toBeVisible();
    expect(await themeOf(page)).toBe("light");
    await expect(theme.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("J1 turns on solid surfaces", async ({ page }) => {
    await open(page, 390);
    const solid = page.getByRole("switch", { name: "Solid surfaces" });
    await solid.click();
    await expect(solid).toHaveAttribute("aria-checked", "true");
    await expect(solid).toBeFocused();
    expect(await themeOf(page)).toBe("dark-solid");
    const blur = await page
      .getByRole("region", { name: "Appearance" })
      .evaluate((card) => getComputedStyle(card).backdropFilter);
    expect(blur === "none" || blur === "").toBe(true);
  });

  test("J1 shows the error state under scenario error", async ({ page }) => {
    await open(page, 1440, { overrides: { account: "error" } });
    await expect(page.getByText("Couldn't load your profile")).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(
      page.getByRole("switch", { name: "Solid surfaces" }),
    ).toBeVisible();
  });

  test("J1 returns from the password page with its toast", async ({ page }) => {
    await open(page, 1440);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(
      page
        .getByText("Password changed. Your other sessions were signed out.")
        .first(),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/account\/profile$/);
  });

  for (const theme of ["dark", "light"]) {
    for (const width of [1440, 390]) {
      test(`J1 passes accessibility checks in both themes: ${theme} at ${width}`, async ({
        page,
      }) => {
        await open(page, width, {}, theme);
        await expect(nameField(page)).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
});
// Browser tests of J1 (J1 §13): the page at 1440 and 390, the save, the theme and solid surfaces, the error, the return, axe.

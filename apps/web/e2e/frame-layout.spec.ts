import { expect, test } from "@playwright/test";

import {
  ANALYSES,
  APPROVALS,
  box,
  HOME,
  mainNav,
  openFrame,
  openSheet,
  WIDTHS,
} from "./frame-kit";

const AREAS = ["Home", "Analyses", "Approvals", "Email agent", "Reports"];

test("C1 places the rail, top bar and main as measured", async ({ page }) => {
  await openFrame(page, HOME);
  expect(await mainNav(page).boundingBox()).toMatchObject({ x: 0, width: 240 });
  expect(await box(page, "header")).toMatchObject({
    x: 240,
    width: 1200,
    height: 65,
  });
  expect(await box(page, "main#main")).toMatchObject({ x: 250, width: 1180 });
});

for (const width of WIDTHS) {
  test(`C1 switches layout at 1280, 1024 and 768: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, {
      width,
      choices: { release: "mvp" },
    });
    const nav = mainNav(page);
    if (width >= 1280) {
      expect(await nav.boundingBox()).toMatchObject({ x: 0, width: 240 });
      for (const name of AREAS) {
        await expect(
          nav.getByText(name, { exact: true }).first(),
        ).toBeVisible();
      }
    }
    if (width === 1024) {
      expect(await nav.boundingBox()).toMatchObject({ x: 0, width: 64 });
      const icon = await nav
        .getByRole("link", { name: "Analyses" })
        .boundingBox();
      expect(icon?.width).toBe(40);
      const link = nav.getByRole("link", { name: /^Approvals/ });
      await link.hover();
      await expect(page.getByRole("tooltip").first()).toHaveText(
        /Approvals · 1/,
      );
      await page.mouse.move(700, 500);
      await nav.getByRole("link", { name: "Reports" }).focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(link).toBeFocused();
      await expect(page.getByRole("tooltip").first()).toHaveText(
        /Approvals · 1/,
      );
    }
    if (width === 768) {
      await expect(
        page.getByRole("banner").getByRole("button", { name: "Open the menu" }),
      ).toBeVisible();
      await expect(page.locator("header")).toHaveJSProperty("offsetHeight", 65);
      await openSheet(page, width);
      const sheet = page.getByRole("dialog", { name: "Menu" });
      await expect(sheet.getByRole("link", { name: "Settings" })).toBeVisible();
    }
    if (width === 390) {
      expect((await box(page, "header")).height).toBe(48);
      const bar = (await nav.boundingBox()) ?? { y: 0, height: 0 };
      expect(bar.y + bar.height).toBe(844);
      await expect(page.locator("header")).toContainText("Approvals");
    }
  });
}

test("C1 bottom bar keeps the rest in More", async ({ page }) => {
  await openFrame(page, APPROVALS, { width: 390 });
  const bar = mainNav(page);
  await expect(bar.getByRole("link")).toHaveText([
    "Home",
    "Approvals",
    "Reports",
  ]);
  await expect(bar.getByRole("button", { name: "More" })).toBeVisible();
  await bar.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  const rest = [
    "Worklist",
    "Network health",
    "Analyses",
    "Email agent",
    "Changes",
    "Ask CellScribe",
    "Knowledge base",
    "Field visits",
    "Manager",
    "Settings",
  ];
  for (const name of rest) {
    await expect(sheet.getByRole("link", { name })).toBeVisible();
  }
  for (const name of ["Home", "Reports"]) {
    await expect(sheet.getByRole("link", { name, exact: true })).toHaveCount(0);
  }
});

test("C1 bottom bar gives More the current pill for a page in its sheet", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { width: 390 });
  const bar = mainNav(page);
  const more = bar.getByRole("button", { name: "More" });
  await expect(more).not.toHaveAttribute("data-current");
  await openFrame(page, ANALYSES, { width: 390 });
  await expect(more).toHaveAttribute("data-current", "");
  await expect(more).not.toHaveAttribute("aria-current");
  await expect(bar.locator("[aria-current]")).toHaveCount(0);
  const lit = await more
    .locator("span")
    .first()
    .evaluate((pill) => getComputedStyle(pill).backgroundColor);
  expect(lit).not.toBe("rgba(0, 0, 0, 0)");
  await more.click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet.getByRole("link", { name: "Analyses" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

for (const width of WIDTHS) {
  test(`C1 skip link moves focus to the main content: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width });
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test(`C1 exposes banner, navigation and main landmarks: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width });
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
    await expect(page.getByRole("navigation")).toHaveCount(1);
  });
}
// C1 §13 layout criteria: AC2, AC11 (More's pill, P153), AC13, AC14 and AC15 at the test widths (AC1 is the shell diff).

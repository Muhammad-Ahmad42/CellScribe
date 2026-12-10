import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const FORECASTS = `/w/${NORTH}/forecasts`;
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const cellButton = (page: Page, cell: string) =>
  page
    .getByRole("button", { name: `Show the trend for ${cell}` })
    .filter({ visible: true })
    .first();

const card = (page: Page, cell: string) =>
  page.getByRole("complementary", { name: cell }).filter({ visible: true });

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("D8 · Capacity forecast", () => {
  test("D8 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, FORECASTS, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Capacity forecast" }),
      ).toBeVisible();
      await expect(cellButton(page, "NR_0291_3")).toBeVisible();
      await expect(card(page, "NR_0291_3")).toBeVisible();
      await noSideways(page);
    }
    await expect(
      page.getByRole("table", { name: /^Cells by weeks until congestion/ }),
    ).toBeHidden();
  });

  test("D8 shows cards on a phone", async ({ page }) => {
    await openFrame(page, FORECASTS, { width: 390, choices: OPEN });
    const rows = page.locator("li[data-forecast-row]");
    const second = rows.nth(1);
    const name = await second.locator("[data-forecast-cell]").textContent();
    await second.getByRole("button").first().click();
    await expect(page).toHaveURL(/\?cell=\d+$/);
    await expect(
      second.getByRole("complementary", { name: name ?? "" }),
    ).toBeVisible();
  });

  test("D8 opens the cell page on its Capacity tab", async ({ page }) => {
    await openFrame(page, FORECASTS, { choices: OPEN });
    await card(page, "NR_0291_3")
      .getByRole("button", { name: "Open cell page" })
      .click();
    await page.waitForURL(`**/w/${NORTH}/cells/4120?tab=capacity`);
  });

  test("D8 disables Open cell page without cells.read", async ({ page }) => {
    await openFrame(page, FORECASTS, {
      choices: {
        ...OPEN,
        variants: { ...OPEN.variants, network: "forecastsCellPageWithheld" },
      },
    });
    const open = card(page, "NR_0291_3").getByRole("button", {
      name: "Open cell page",
    });
    await expect(open).toHaveAttribute("aria-disabled", "true");
    await open.click({ force: true });
    await expect(page).toHaveURL(/\/forecasts/);
  });

  test("D8 keeps the group in the address", async ({ page }) => {
    await openFrame(page, FORECASTS, { choices: OPEN });
    await page.getByRole("combobox", { name: "Group" }).click();
    await page.getByRole("option", { name: "South cluster" }).click();
    await expect(page).toHaveURL(/\?group=[0-9a-f-]+$/);
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Group" })).toHaveText(
      "South cluster",
    );
  });

  test("D8 is not found with the flag off", async ({ page }) => {
    await openFrame(page, FORECASTS, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });

  test("D8 passes accessibility checks in both themes", async ({ browser }) => {
    for (const theme of ["dark", "light"]) {
      for (const width of [1440, 390]) {
        const context = await browser.newContext();
        const page = await context.newPage();
        await openFrame(page, FORECASTS, { width, theme, choices: OPEN });
        await expect(cellButton(page, "NR_0291_3")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
        await context.close();
      }
    }
  });
});
// Browser tests of D8: 1440 and 390, phone cards, Open cell page and its withheld form, the group in the address, the flag off and axe.

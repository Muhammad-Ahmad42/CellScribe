import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  heightFor,
  NORTH,
  openFrame,
  seed,
  seriousViolations,
} from "./frame-kit";

const HEALTH = `/w/${NORTH}/network-health`;
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};
const withNetwork = (variant: string): Choices => ({
  ...OPEN,
  variants: { ...OPEN.variants, network: variant },
});

async function openMap(
  page: Page,
  choices: Choices = OPEN,
  { width = 1440, theme = "dark", query = "?view=map" } = {},
) {
  await page.setViewportSize({ width, height: heightFor(width) });
  await seed(page, choices, theme);
  await page.goto(`${HEALTH}${query}`);
  await page.locator("main").waitFor();
}

const rowOf = (page: Page, name: string) =>
  page.getByRole("img", { name: new RegExp(`^${name}:`) });

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("D6 · Network health", () => {
  test("D6 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, HEALTH, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Network health" }),
      ).toBeVisible();
      await expect(rowOf(page, "North")).toBeVisible();
      const squares = await rowOf(page, "North").locator("> span").count();
      expect(squares).toBe(14);
      await expect(page.getByText("Groups by day")).toBeVisible();
      await expect(page.getByRole("combobox", { name: "Group" })).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Add filter" }),
      ).toBeVisible();
      await noSideways(page);
    }
  });

  test("D6 shows the heatmap as a table", async ({ page }) => {
    await openFrame(page, HEALTH, { choices: OPEN });
    await page.getByRole("button", { name: "Table" }).click();
    await expect(page).toHaveURL(/\?view=table$/);
    const table = page.getByRole("table", {
      name: "Groups by day, to 17 Nov 2026",
    });
    await expect(table).toBeVisible();
    await expect(table.getByRole("rowheader", { name: "North" })).toBeVisible();
    await page.getByRole("button", { name: "Heatmap" }).click();
    await expect(rowOf(page, "North")).toBeVisible();
  });

  test("D6 picks a group and shows its cells", async ({ page }) => {
    await openFrame(page, HEALTH, { choices: OPEN });
    await page.getByRole("button", { name: "Show the cells in North" }).click();
    await expect(page).toHaveURL(/\?group=[0-9a-f-]+$/);
    await expect(
      page.getByRole("heading", { name: "North: cells by day" }),
    ).toBeVisible();
    await expect(page.getByText("Showing 50 of 60 cells")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open NR_0412_2" }),
    ).toHaveAttribute("href", `/w/${NORTH}/cells/4182`);
    await page.getByRole("button", { name: "Show all groups" }).click();
    await expect(page).toHaveURL(HEALTH);
    await expect(rowOf(page, "South")).toBeVisible();
  });

  test("D6 shows the map with its list of sites", async ({ page }) => {
    await openMap(page);
    await expect(page.getByText("56 sites · worst first")).toBeVisible();
    await expect(page.getByRole("button", { name: /^\d{4}/ })).toHaveCount(50);
    await expect(
      page.getByRole("group", { name: "Map of 56 sites in every group" }),
    ).toBeVisible();
    await expect(page.getByText("3 sites have no coordinates,")).toBeVisible();
    await noSideways(page);
  });

  test("D6 switches to the table when the browser has no WebGL", async ({
    page,
  }) => {
    await openMap(page, withNetwork("networkHealthNoWebgl"));
    await expect(page).toHaveURL(/\?view=table$/);
    await expect(page.getByRole("table")).toBeVisible();
  });

  test("D6 opens a cell and previews its issue", async ({ page }) => {
    await openMap(page);
    await page.getByRole("button", { name: /^0412/ }).click();
    await expect(
      page.getByRole("link", { name: "Open NR_0412_2" }),
    ).toHaveAttribute("href", `/w/${NORTH}/cells/4182`);
    const preview = page.getByRole("button", {
      name: "Preview issue on NR_0412_2",
    });
    await preview.click();
    await expect(page).toHaveURL(/issue=019a8c3e-5f12-/);
    await expect(page.getByRole("dialog", { name: "NR_0412_2" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).not.toHaveURL(/issue=/);
    await expect(preview).toBeFocused();
  });

  test("D6 is not found with the flag off", async ({ page }) => {
    await openFrame(page, HEALTH, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });

  test("D6 passes accessibility checks in both themes", async ({ browser }) => {
    test.slow();
    for (const [theme, width] of [
      ["dark", 1440],
      ["light", 390],
    ] as const) {
      for (const view of ["", "?view=table", "?view=map"]) {
        const context = await browser.newContext();
        const page = await context.newPage();
        await openMap(page, OPEN, { width, theme, query: view });
        await expect(
          page.getByRole("heading", { level: 1, name: "Network health" }),
        ).toBeVisible();
        await expect(
          page.getByRole("combobox", { name: "Group" }),
        ).toBeVisible();
        await page.waitForTimeout(600);
        expect(await seriousViolations(page)).toEqual([]);
        await context.close();
      }
    }
  });
});
// Browser tests of D6: 1440 and 390, the table, a group's cells, the map's list, no WebGL, a cell and its preview, the flag off and axe.

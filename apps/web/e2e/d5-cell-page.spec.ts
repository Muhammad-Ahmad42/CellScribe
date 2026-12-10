import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const CELL = `/w/${NORTH}/cells/4182`;
const OPEN: Choices = {
  release: "v1",
  rolePreset: "engineer",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

const tab = (page: Page, name: string) => page.getByRole("tab", { name });

test.describe("D5 · Cell page", () => {
  test("D5 switches KPI and period", async ({ page }) => {
    await openFrame(page, `${CELL}?tab=kpis`, { choices: OPEN });
    await expect(
      page.getByRole("heading", {
        name: "PSCell change success against its normal",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Normal for this cell, learned from 28 days"),
    ).toBeVisible();
    await page.getByRole("button", { name: "28 days" }).click();
    await expect(page).toHaveURL(/period=28/);
    await page.getByRole("combobox", { name: "KPI" }).click();
    await page.getByRole("option", { name: "Downlink throughput" }).click();
    await expect(page).toHaveURL(/kpi=dl_throughput/);
    await expect(
      page.getByRole("heading", {
        name: "Downlink throughput against its normal",
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Table" }).click();
    await expect(page).toHaveURL(/view=table/);
    await expect(
      page.getByRole("table", {
        name: "Downlink throughput on NR_0412_2 by day",
      }),
    ).toBeVisible();
  });

  test("D5 opens the capacity forecast for the cell", async ({ page }) => {
    await openFrame(page, `${CELL}?tab=capacity`, { choices: OPEN });
    await expect(page.getByText("4 weeks")).toBeVisible();
    await page
      .getByRole("link", { name: "Open the capacity forecast" })
      .click();
    await page.waitForURL(/\/forecasts\?cell=4182/);
  });

  test("D5 shows access denied for a cell not assigned", async ({ page }) => {
    await openFrame(page, `/w/${NORTH}/cells/4187`, {
      choices: { ...OPEN, rolePreset: "field_engineer" },
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
  });

  test("D5 is not found with the flag off", async ({ page }) => {
    await openFrame(page, CELL, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });

  test("D5 at 1440", async ({ page }) => {
    await openFrame(page, CELL, { choices: OPEN });
    await expect(
      page.getByRole("heading", { level: 1, name: "NR_0412_2" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "About this cell" }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("d5-overview-1440.png"),
      fullPage: true,
    });
    for (const name of [
      "KPIs and baseline",
      "Issues and causes",
      "Neighbours and handover",
      "What changed",
      "Capacity",
    ]) {
      await tab(page, name).click();
      await page.waitForLoadState("networkidle");
      expect(await seriousViolations(page, "main")).toEqual([]);
      await page.screenshot({
        path: test.info().outputPath(`d5-${name.split(" ")[0]}-1440.png`),
        fullPage: true,
      });
    }
    await tab(page, "What changed").click();
    await expect(
      page.getByRole("img", { name: /changes and alarms marked/ }),
    ).toBeVisible();
    await noSideways(page);
  });

  test("D5 stacks on a phone", async ({ page }) => {
    await openFrame(page, `${CELL}?tab=issues`, { width: 390, choices: OPEN });
    await expect(
      page.getByRole("heading", { level: 1, name: "NR_0412_2" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "17 Nov 2026 · PSCell change success" }),
    ).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
    const list = page.getByRole("tablist", { name: "Cell sections" });
    const scrolls = await list.evaluate(
      (node) => node.scrollWidth > node.clientWidth,
    );
    expect(scrolls).toBe(true);
    await page.screenshot({
      path: test.info().outputPath("d5-issues-390.png"),
      fullPage: true,
    });
    await noSideways(page);
    expect(await seriousViolations(page, "main")).toEqual([]);
  });

  test("D5 in Daylight at 1440", async ({ page }) => {
    await openFrame(page, `${CELL}?tab=kpis`, {
      choices: OPEN,
      theme: "light",
    });
    await expect(
      page.getByText("Normal for this cell, learned from 28 days"),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("d5-kpis-daylight-1440.png"),
      fullPage: true,
    });
    expect(await seriousViolations(page, "main")).toEqual([]);
  });
});
// Browser tests of D5: KPI and period in the address, the capacity link, access denied, the flag off, and 1440 and 390.

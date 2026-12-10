import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const CHANGE = "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const PAGE = `/w/${NORTH}/changes/${CHANGE}`;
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

test.describe("D10 · Change verification", () => {
  test("D10 at 1440", async ({ page }) => {
    await openFrame(page, PAGE, { choices: OPEN });
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "X2 link repaired on ring R-12",
      }),
    ).toBeVisible();
    const kpis = page.getByRole("table", { name: "Before and after by KPI" });
    await expect(kpis).toContainText("+17.5 points");
    await expect(
      page.getByRole("img", { name: /PSCell change success across 23 cells/ }),
    ).toBeVisible();
    const verdict = page.getByRole("region", { name: "Verdict" });
    await expect(verdict).toContainText("High · 94%");
    await page.screenshot({
      path: test.info().outputPath("d10-passed-1440.png"),
      fullPage: true,
    });
    await noSideways(page);
    expect(await seriousViolations(page, "main")).toEqual([]);
  });

  test("D10 runs the comparison again", async ({ page }) => {
    await openFrame(page, PAGE, { choices: OPEN });
    await page.getByRole("button", { name: "Run again" }).click();
    const verdict = page.getByRole("region", { name: "Verdict", exact: true });
    await expect(verdict.getByText("Checking")).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Verdicts for this change" }),
    ).toBeVisible({ timeout: 15000 });
    await expect(verdict.getByText("Passed", { exact: true })).toBeVisible();
  });

  test("D10 accepts a verdict and switches the KPI and view", async ({
    page,
  }) => {
    await openFrame(page, PAGE, { choices: OPEN });
    await page.getByRole("button", { name: "Accept verdict" }).click();
    await expect(page.getByRole("region", { name: "Verdict" })).toContainText(
      /Accepted by you on/,
    );
    await page.getByRole("combobox", { name: "KPI" }).click();
    await page.getByRole("option", { name: "Downlink throughput" }).click();
    await expect(page).toHaveURL(/kpi=dl_throughput/);
    await page.getByRole("button", { name: "Table" }).click();
    await expect(page).toHaveURL(/view=table/);
    await expect(
      page.getByRole("table", {
        name: "Downlink throughput by hour, before and after the change",
      }),
    ).toBeVisible();
  });

  test("D10 shows the verdict first on a phone", async ({ page }) => {
    await openFrame(page, PAGE, { width: 390, choices: OPEN });
    const verdict = page.getByRole("region", { name: "Verdict" });
    const results = page.getByRole("region", {
      name: "Before and after",
      exact: true,
    });
    await expect(verdict).toBeVisible();
    const top = async (target: typeof verdict) =>
      (await target.boundingBox())?.y ?? 0;
    expect(await top(verdict)).toBeLessThan(await top(results));
    await expect(
      page.getByRole("button", { name: "Accept verdict" }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("d10-passed-390.png"),
      fullPage: true,
    });
    await noSideways(page);
    expect(await seriousViolations(page, "main")).toEqual([]);
  });

  test("D10 in Daylight at 1440", async ({ page }) => {
    await openFrame(page, PAGE, { choices: OPEN, theme: "light" });
    await expect(
      page.getByRole("table", { name: "Before and after by KPI" }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("d10-passed-daylight-1440.png"),
      fullPage: true,
    });
    expect(await seriousViolations(page, "main")).toEqual([]);
  });

  test("D10 is not found with the flag off", async ({ page }) => {
    await openFrame(page, PAGE, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
// Browser tests of D10: the passed verdict at 1440 and 390, a rerun, accepting and the KPI switch, Daylight, and the flag off.

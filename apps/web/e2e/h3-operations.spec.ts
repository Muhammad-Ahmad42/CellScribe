import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const OPERATIONS = `/w/${NORTH}/manager/operations`;
const OPEN: Choices = { release: "v1", clock: "referenceMorning" };

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("H3 · Operations", () => {
  test("H3 at the test widths 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, OPERATIONS, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Operations" }),
      ).toBeVisible();
      await expect(
        page.getByText("Wednesday 18 Nov 2026 · North region"),
      ).toBeVisible();
      await expect(
        page.getByRole("article", { name: /Emails handled/ }),
      ).toContainText("99");
      await expect(
        page.getByRole("article", { name: /Sent on their own/ }),
      ).toContainText("60 of 73");
      await expect(
        page.getByRole("article", { name: /Reports on time/ }),
      ).toContainText("13 of 14");
      await expect(
        page.getByRole("article", { name: /Data health/ }),
      ).toContainText("92");
      await expect(
        page.getByRole("heading", { name: "Emails by type" }),
      ).toBeVisible();
      await expect(
        page.getByRole("img", { name: /^Data health, 0 to 100/ }),
      ).toBeVisible();
      await noSideways(page);
    }
  });

  test("H3 changes the period in the address", async ({ page }) => {
    await openFrame(page, OPERATIONS, { choices: OPEN });
    await page.getByRole("combobox", { name: "Period" }).click();
    await page.getByRole("option", { name: "Last 7 days" }).click();
    await expect(page).toHaveURL(/period=7d/);
    await expect(
      page.getByRole("article", { name: /Emails handled/ }),
    ).toContainText("11 Nov to 17 Nov");
    await page.getByRole("button", { name: "Table" }).click();
    await expect(page).toHaveURL(/view=table/);
    await expect(
      page.getByRole("table", { name: "Data health, 11 Nov to 17 Nov" }),
    ).toBeVisible();
  });

  test("H3 passes accessibility checks", async ({ page }) => {
    await openFrame(page, OPERATIONS, { choices: OPEN });
    await expect(
      page.getByRole("article", { name: /Emails handled/ }),
    ).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("H3 is not found with the flag off", async ({ page }) => {
    await openFrame(page, OPERATIONS, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
// Browser tests of H3: 1440 and 390, the period and the table view in the address, accessibility and the flag off.

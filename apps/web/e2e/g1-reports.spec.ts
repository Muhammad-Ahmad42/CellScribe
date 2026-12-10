import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame } from "./frame-kit";

const REPORTS = `/w/${NORTH}/reports`;
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const reportLink = (page: Page, name: string) =>
  page.getByRole("link", { name }).filter({ visible: true }).first();

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("G1 · Reports", () => {
  test("G1 keeps its filters in the URL", async ({ page }) => {
    await openFrame(page, REPORTS, { choices: OPEN });
    await expect(reportLink(page, "Daily KPI report · 17 Nov")).toBeVisible();
    await page.getByRole("button", { name: "Failed", exact: true }).click();
    await expect(page).toHaveURL(/\?state=failed$/);
    await expect(reportLink(page, "Daily KPI report · 14 Nov")).toBeVisible();
    await expect(reportLink(page, "Daily KPI report · 17 Nov")).toHaveCount(0);
    await page.getByRole("button", { name: "Daily" }).click();
    await expect(page).toHaveURL(/\?state=failed&kind=daily$/);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Failed", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Daily" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("G1 opens a report preview from its title", async ({ page }) => {
    await openFrame(page, REPORTS, { choices: OPEN });
    await reportLink(page, "Daily KPI report · 17 Nov").click();
    await page.waitForURL(
      `**/w/${NORTH}/reports/019a8c5a-1b32-7c43-8d54-9e65af7b8c90`,
    );
  });

  test("G1 shows Access denied without reports.read", async ({ page }) => {
    await openFrame(page, REPORTS, {
      choices: { ...OPEN, overrides: { reports: "no_permission" } },
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
  });

  test("G1 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, REPORTS, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Reports" }),
      ).toBeVisible();
      await expect(reportLink(page, "Daily KPI report · 17 Nov")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Create a report" }),
      ).toBeVisible();
      await noSideways(page);
    }
    await expect(page.getByRole("table")).toBeHidden();
  });
});
// Browser tests of G1: its filters in the address, opening a report, access denied, and the table and cards at 1440 and 390.

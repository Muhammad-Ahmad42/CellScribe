import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame } from "./frame-kit";

const OVERVIEW = `/w/${NORTH}/manager`;
const OPEN: Choices = { release: "v1", clock: "referenceMorning" };

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("H1 · Manager overview", () => {
  test("H1 shows the health, the top issues and what waits at 1440 and 390", async ({
    page,
  }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, OVERVIEW, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Manager overview" }),
      ).toBeVisible();
      await expect(
        page.getByText(
          "Wednesday 18 Nov 2026 · North region · data for 17 Nov",
        ),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Workspace health" }),
      ).toBeVisible();
      const availability = page.getByRole("article", { name: /Availability/ });
      await expect(availability).toContainText("99.2%");
      await expect(availability).toContainText("Target 99.0%");
      await expect(
        page.getByRole("article", { name: /Users affected/ }),
      ).toContainText("1,760");
      await expect(
        page.getByRole("heading", { name: /^Top issues/ }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Waiting for you" }),
      ).toBeVisible();
      await noSideways(page);
    }
  });

  test("H1 switches to the table view and keeps it in the address", async ({
    page,
  }) => {
    await openFrame(page, OVERVIEW, { choices: OPEN });
    await page.getByRole("button", { name: "Table" }).click();
    await expect(page).toHaveURL(/view=table/);
    const table = page.getByRole("table", {
      name: "Workspace health, 4 Nov to 17 Nov",
    });
    await expect(table).toBeVisible();
    await expect(table.getByRole("row")).toHaveCount(15);
    await page.getByRole("button", { name: "Cards" }).click();
    await expect(page).not.toHaveURL(/view=table/);
  });

  test("H1 opens Team workload from the header", async ({ page }) => {
    await openFrame(page, OVERVIEW, { choices: OPEN });
    await page.getByRole("link", { name: "Team workload" }).click();
    await expect(page).toHaveURL(/\/manager\/workload/);
  });

  test("H1 shows partial data", async ({ page }) => {
    await openFrame(page, OVERVIEW, {
      choices: { ...OPEN, overrides: { managerPages: "partial" } },
    });
    await expect(page.getByText("Partial data.")).toBeVisible();
    await expect(
      page.getByText(/3 of 4 files loaded for 17 Nov/),
    ).toBeVisible();
  });

  test("H1 shows one card failing alone on a phone", async ({ page }) => {
    await openFrame(page, OVERVIEW, {
      width: 390,
      choices: { ...OPEN, variants: { managerPages: "overviewImpactFails" } },
    });
    await expect(page.getByText("Couldn't load workspace health")).toHaveCount(
      2,
    );
    await expect(
      page.getByRole("article", { name: /Availability/ }),
    ).toContainText("99.2%");
    await noSideways(page);
  });

  test("H1 is not found with the flag off", async ({ page }) => {
    await openFrame(page, OVERVIEW, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
// Browser tests of H1: 1440 and 390, the table view in the address, the header's pages, a failing card and the flag off.

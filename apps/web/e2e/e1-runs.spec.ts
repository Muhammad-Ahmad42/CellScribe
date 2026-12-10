import { expect, type Page, test } from "@playwright/test";

import {
  ANALYSES,
  type Choices,
  NORTH,
  openFrame,
  seriousViolations,
  WIDTHS,
} from "./frame-kit";

const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const runLink = (page: Page, name: string) =>
  page.getByRole("link", { name }).filter({ visible: true }).first();

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("E1 · Analyses", () => {
  test("E1 keeps its filters in the URL", async ({ page }) => {
    await openFrame(page, ANALYSES, { choices: OPEN });
    await expect(runLink(page, "Daily load · 17 Nov")).toBeVisible();
    await page.getByRole("button", { name: "Failed", exact: true }).click();
    await expect(page).toHaveURL(/\?state=failed$/);
    await expect(runLink(page, "Daily load · 9 Nov")).toBeVisible();
    await expect(runLink(page, "Daily load · 17 Nov")).toHaveCount(0);
    await page.getByRole("button", { name: "Scheduled" }).click();
    await expect(page).toHaveURL(/\?state=failed&trigger=schedule$/);
    await page.getByRole("button", { name: "Previous day" }).click();
    await expect(page).toHaveURL(/day=2026-11-17/);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Failed", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("button", { name: "Scheduled" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("No runs match these filters")).toBeVisible();
    await page
      .getByRole("button", { name: "Clear the filters" })
      .last()
      .click();
    await expect(page).toHaveURL(new RegExp(`/w/${NORTH}/analyses$`));
    await expect(runLink(page, "Daily load · 17 Nov")).toBeVisible();
  });

  test("E1 opens a run at its progress or its results", async ({ page }) => {
    await openFrame(page, ANALYSES, { choices: OPEN });
    await runLink(page, "Ad hoc analysis · 18 Nov").click();
    await page.waitForURL(/\/analyses\/[^/]+\/progress$/);
    await page.goBack();
    await runLink(page, "Daily load · 17 Nov").click();
    await page.waitForURL(`**/w/${NORTH}/analyses/${RUN}`);
  });

  test("E1 shows Access denied without analyses.read", async ({ page }) => {
    await openFrame(page, ANALYSES, {
      choices: { ...OPEN, overrides: { analyses: "no_permission" } },
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(page.getByRole("region", { name: "Runs" })).toHaveCount(0);
  });

  test("E1 shows runs as cards on a phone", async ({ page }) => {
    await openFrame(page, ANALYSES, { width: 390, choices: OPEN });
    await expect(runLink(page, "Daily load · 17 Nov")).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
    const cards = page
      .getByRole("region", { name: "Runs" })
      .getByRole("listitem");
    await expect(
      cards.filter({ hasText: "Daily load · 17 Nov" }),
    ).toContainText("4 files · data health 92 of 100 · 31 issues");
    await noSideways(page);
  });

  for (const theme of ["dark", "light"]) {
    test(`E1 passes accessibility checks in both themes: ${theme}`, async ({
      page,
    }) => {
      for (const width of [1440, 1024, 390]) {
        await openFrame(page, ANALYSES, { width, theme, choices: OPEN });
        await expect(runLink(page, "Daily load · 17 Nov")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      }
    });
  }

  test("E1 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await openFrame(page, ANALYSES, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Analyses" }),
      ).toBeVisible();
      await expect(runLink(page, "Daily load · 17 Nov")).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Start analysis" }),
      ).toBeVisible();
      await noSideways(page);
    }
  });
});
// Browser tests of E1: its filters in the address, opening a run, access denied, cards on a phone, accessibility and the six widths.

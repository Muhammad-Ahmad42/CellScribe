import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
} from "./frame-kit";

const PAGE = `/org/${ORGANISATION}/deployment`;
const BASE: Choices = {
  rolePreset: "org_admin",
  release: "v1",
  variants: { session: "selfHosted" },
};

const open = (page: Page, width: number, choices: Choices = {}) =>
  openFrame(page, PAGE, { width, choices: { ...BASE, ...choices } });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J17 · Deployment and model", () => {
  for (const width of [1440, 390]) {
    test(`J17 adapts at ${width} and passes accessibility checks`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Deployment and model", level: 1 }),
      ).toBeVisible();
      const install = page.getByRole("region", { name: "This install" });
      await expect(install).toContainText("1.4.2");
      await expect(install).toContainText("Gemma 4");
      const table = page.getByRole("table", { name: "Versions of CellScribe" });
      const cards = page.getByRole("list", { name: "Versions of CellScribe" });
      if (width >= 768) {
        await expect(table).toBeVisible();
        await expect(table).toContainText("1.5.0");
        await expect(cards).toBeHidden();
      } else {
        await expect(table).toBeHidden();
        await expect(cards).toContainText("Released 10 Nov 2026");
      }
      await expect(
        page.getByRole("link", { name: "Open service health" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j17-${width}.png`),
        fullPage: true,
      });
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J17 explains the air-gapped mode", async ({ page }) => {
    await open(page, 1440, {
      variants: { session: "selfHosted", admin: "deploymentAirGapped" },
    });
    await expect(page.getByText("Air-gapped").first()).toBeVisible();
    await expect(page.getByText("Diagnostic bundle only")).toBeVisible();
    await expect(
      page.getByText("Update check: not used in air-gapped mode"),
    ).toBeVisible();
  });

  test("J17 is Page not found with the flag off", async ({ page }) => {
    await open(page, 1440, { release: "mvp", variants: {} });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Deployment and model" }),
    ).toHaveCount(0);
  });
});
// J17's browser tests (J17 §13): the page at 1440 and 390 with axe, the air-gapped mode, and Page not found with the flag off.

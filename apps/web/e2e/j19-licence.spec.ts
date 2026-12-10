import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
} from "./frame-kit";

const PAGE = `/org/${ORGANISATION}/licence`;
const BASE: Choices = { rolePreset: "org_admin", release: "v1" };

const open = (page: Page, width: number, choices: Choices = {}) =>
  openFrame(page, PAGE, { width, choices: { ...BASE, ...choices } });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

const choose = (page: Page, name: string) =>
  page.locator("#licence-drop input[type=file]").setInputFiles({
    name,
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });

test.describe("J19 · Licence", () => {
  for (const width of [1440, 390]) {
    test(`J19 adapts at ${width} and passes accessibility checks`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Licence", level: 1 }),
      ).toBeVisible();
      const card = page.getByRole("region", { name: "Licence in force" });
      await expect(card).toContainText("Sample Telecom");
      await expect(card).toContainText("30 Jun 2027");
      await expect(card).toContainText("5,000 cells");
      await expect(card).toContainText("key-2026-01");
      await expect(
        page.getByRole("region", { name: "Features" }),
      ).toContainText("Ask CellScribe");
      await expect(
        page.getByRole("complementary", { name: "How the licence works" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j19-${width}.png`),
        fullPage: true,
      });
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J19 installs a licence and shows a refusal at 390", async ({
    page,
  }) => {
    await open(page, 390);
    await choose(page, "malformed.json");
    await page.getByRole("button", { name: "Install licence" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "isn't a" }),
    ).toContainText("This isn't a CellScribe licence file.");
    await choose(page, "renewed.json");
    await page.getByRole("button", { name: "Install licence" }).click();
    await expect(
      page.getByText("Licence installed · expires 30 Jun 2028", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Licence in force" }),
    ).toContainText("30 Jun 2028");
  });

  test("J19 warns when the licence is in its grace period", async ({
    page,
  }) => {
    await open(page, 1440, { variants: { admin: "licenceGrace" } });
    await expect(
      page.getByText("Your licence expired on 5 Nov 2026."),
    ).toBeVisible();
    await expect(page.getByText("Grace period").first()).toBeVisible();
  });

  test("J19 is Page not found with the flag off", async ({ page }) => {
    await open(page, 1440, { release: "mvp" });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Licence in force" }),
    ).toHaveCount(0);
  });
});
// J19's browser tests (J19 §13): the page at 1440 and 390 with axe, an install and a refusal, the grace banner, and the flag off.

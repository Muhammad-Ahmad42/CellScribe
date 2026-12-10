import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
} from "./frame-kit";

const PAGE = `/org/${ORGANISATION}/plans`;
const ADMIN: Choices = { rolePreset: "org_admin", release: "v1" };

const open = (page: Page, width = 1440, choices: Choices = {}) =>
  openFrame(page, PAGE, { width, choices: { ...ADMIN, ...choices } });

const title = (page: Page) =>
  page.getByRole("heading", { name: "Plans and usage", level: 1 });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J18 · Plans and usage", () => {
  for (const width of [1440, 390]) {
    test(`J18 adapts at ${width} and passes accessibility checks`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(title(page)).toBeVisible();
      const plan = page.getByRole("region", { name: "Plan", exact: true });
      await expect(plan).toContainText("Cloud monthly");
      await expect(plan).toContainText("1 Nov to 30 Nov 2026");
      await expect(plan).toContainText("$0.50 per cell per month");
      await expect(
        page.getByRole("region", { name: "Feature limits" }),
      ).toContainText("1,596 of 5,000 cells");
      await expect(
        page.getByRole("region", { name: "Payment method" }),
      ).toContainText("Visa ending 4242 · Expires 08/2028");
      const table = page.getByRole("table", { name: "Usage by workspace" });
      const cards = page.getByRole("list", { name: "Usage by workspace" });
      if (width >= 768) {
        await expect(table).toBeVisible();
        await expect(table).toContainText("North region");
        await expect(cards).toBeHidden();
      } else {
        await expect(table).toBeHidden();
        await expect(cards).toContainText(
          "956 cells · 31 reports · 184,200 tokens",
        );
      }
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j18-${width}.png`),
        fullPage: true,
      });
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J18 changes the plan and shows the waiting change", async ({
    page,
  }) => {
    await open(page, 1440);
    await page.getByRole("button", { name: "Change plan" }).click();
    await page.getByRole("combobox", { name: "New plan" }).click();
    await page.getByRole("option", { name: "Cloud annual" }).click();
    await expect(page.getByText("$0.40 per cell per month")).toBeVisible();
    await page.getByRole("button", { name: "Change to Cloud annual" }).click();
    await expect(
      page.getByText("Plan change requested · Cloud annual", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/Cloud annual starts on 1 Dec 2026\./),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Change plan" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  test("J18 keeps a card number out of the page", async ({ page }) => {
    await open(page, 1440);
    await expect(
      page.getByRole("button", { name: "Update card, opens the payment page" }),
    ).toBeVisible();
    await expect(page.getByRole("textbox", { name: /card/i })).toHaveCount(0);
    await expect(page.locator("input[autocomplete^='cc-']")).toHaveCount(0);
  });

  test("J18 is Page not found with the flag off", async ({ page }) => {
    await open(page, 1440, { release: "mvp" });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(title(page)).toHaveCount(0);
  });
});
// J18's browser tests (J18 §13): the page at 1440 and 390 with axe, a plan change, no card field, and Page not found with the flag off.

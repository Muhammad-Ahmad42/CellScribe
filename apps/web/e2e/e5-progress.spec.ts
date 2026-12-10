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
const PROGRESS = `${ANALYSES}/${RUN}/progress`;
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const as = (variant: string, more: Choices = {}): Choices => ({
  ...OPEN,
  ...more,
  variants: { ...OPEN.variants, analyses: variant },
});

const steps = (page: Page) => page.getByRole("list", { name: "Steps" });

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("E5 · Analysis progress", () => {
  test("E5 cancels a running analysis after confirming", async ({ page }) => {
    await openFrame(page, PROGRESS, { choices: as("running") });
    await expect(steps(page).getByRole("listitem")).toHaveCount(8);
    await page.getByRole("button", { name: "Cancel analysis" }).click();
    const dialog = page.getByRole("alertdialog", {
      name: "Cancel this analysis?",
    });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel analysis" }).click();
    await expect(page.locator("#run-stopping")).toContainText(
      "Stopping after the current step.",
    );
    await expect(page.locator("#run-stopping")).toBeFocused();
    await expect(page.getByText("Analysis cancelled at")).toBeVisible({
      timeout: 8000,
    });
    await expect(
      page.getByText("Cancelled", { exact: true }).first(),
    ).toBeVisible();
    await expect(steps(page).getByText("Not run")).toHaveCount(4);
  });

  test("E5 keeps running when the dialog is closed", async ({ page }) => {
    await openFrame(page, PROGRESS, { choices: as("running") });
    await page.getByRole("button", { name: "Cancel analysis" }).click();
    await page.getByRole("button", { name: "Keep running" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Cancel analysis" }),
    ).toBeFocused();
  });

  test("E5 opens the results when the analysis finishes", async ({ page }) => {
    await openFrame(page, PROGRESS, { choices: OPEN });
    await expect(page.getByText("Analysis finished at 06:38.")).toBeVisible();
    await expect(page.getByText("31 issues found.")).toBeVisible();
    await page.getByRole("link", { name: "Open the results" }).click();
    await page.waitForURL(`**/w/${NORTH}/analyses/${RUN}`);
  });

  test("E5 shows Access denied without analyses.read", async ({ page }) => {
    await openFrame(page, PROGRESS, {
      choices: { ...OPEN, overrides: { analyses: "no_permission" } },
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(steps(page)).toHaveCount(0);
  });

  for (const variant of ["running", "failed", "default"]) {
    for (const theme of ["dark", "light"]) {
      test(`E5 passes accessibility checks in both themes: ${variant}, ${theme}`, async ({
        page,
      }) => {
        for (const width of [1440, 390]) {
          const choices = variant === "default" ? OPEN : as(variant);
          await openFrame(page, PROGRESS, { width, theme, choices });
          await expect(steps(page)).toBeVisible();
          expect(await seriousViolations(page)).toEqual([]);
        }
      });
    }
  }

  test("E5 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await openFrame(page, PROGRESS, { width, choices: as("running") });
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "Analysis progress · 17 Nov",
        }),
      ).toBeVisible();
      const card = page.getByRole("complementary", { name: "This run" });
      await expect(card).toBeVisible();
      const [main, side] = await Promise.all([
        page.getByRole("region", { name: "Steps", exact: true }).boundingBox(),
        card.boundingBox(),
      ]);
      const together = Math.abs((main?.y ?? 0) - (side?.y ?? 0)) < 4;
      expect(together, `width ${width}`).toBe(width >= 1280);
      await noSideways(page);
    }
  });
});
// Browser tests of E5: cancel with O13, a finished run's results, access denied, accessibility in both themes and the six widths.

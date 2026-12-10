import { expect, type Page, test } from "@playwright/test";

import { NORTH, seriousViolations, WIDTHS } from "./frame-kit";
import {
  type PageOptions,
  kpiFile,
  openAnalysisPage,
  uploadsPanel,
} from "./upload-kit";

const LOAD = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const HEALTH = `/w/${NORTH}/analyses/loads/${LOAD}`;
const CLOCK = { clock: "referenceMorning" };

const open = (page: Page, variant: string | null, more: PageOptions = {}) =>
  openAnalysisPage(page, HEALTH, {
    ...more,
    choices: {
      ...CLOCK,
      ...more.choices,
      variants: variant ? { analyses: variant } : {},
    },
  });

const title = (page: Page) =>
  page.getByRole("heading", { name: "Data health check · 17 Nov", level: 1 });

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("E4 · Data health check", () => {
  test("E4 continues to analysis", async ({ page }) => {
    await open(page, "notAnalysed");
    await expect(title(page)).toBeVisible();
    await page.getByRole("button", { name: "Continue to analysis" }).click();
    await page.waitForURL(
      new RegExp(`/w/${NORTH}/analyses/[0-9a-f-]+/progress`),
    );
    await expect(
      page.getByRole("heading", { level: 1, name: /^Analysis progress/ }),
    ).toBeVisible();
  });

  test("E4 returns to Start analysis with the cells left out", async ({
    page,
  }) => {
    await open(page, "notAnalysed", { search: "?from=new-analysis" });
    await expect(title(page)).toBeVisible();
    await page
      .getByRole("checkbox", { name: "Include NR_0107_2 in the analysis" })
      .first()
      .uncheck();
    await expect(page).toHaveURL(/exclude=4107/);
    await page.getByRole("link", { name: "Continue to analysis" }).click();
    await page.waitForURL(`**/w/${NORTH}/analyses/new?**`);
    expect(page.url()).toContain("exclude=4107");
    expect(page.url()).toContain("first_day=2026-11-17");
  });

  test("E4 replaces a file after confirming", async ({ page }) => {
    await open(page, null);
    await expect(title(page)).toBeVisible();
    await page
      .getByLabel("Choose the replacement for KPI_NR_17Nov.xlsx")
      .first()
      .setInputFiles(kpiFile("KPI_NR_17Nov_fixed.xlsx"));
    const dialog = page.getByRole("alertdialog", {
      name: "Replace KPI_NR_17Nov.xlsx?",
    });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Replace the file" }).click();
    await expect(
      page.getByText("Replacement started · KPI_NR_17Nov_fixed.xlsx", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(uploadsPanel(page)).toBeVisible();
    await expect(uploadsPanel(page)).toContainText("KPI_NR_17Nov_fixed.xlsx");
  });

  test("E4 shows Access denied without loads.read", async ({ page }) => {
    await open(page, null, {
      choices: { overrides: { analyses: "no_permission" } },
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(title(page)).toHaveCount(0);
  });

  test("E4 lists a failed file's rejected rows and blocks Continue", async ({
    page,
  }) => {
    await open(page, "loadFailed");
    await expect(page.getByRole("alert").first()).toContainText(
      "couldn't be read",
    );
    await expect(page.getByText("Showing 25 of 214")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue to analysis" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  for (const variant of ["default", "loadFailed", "checking"]) {
    for (const theme of ["dark", "light"]) {
      test(`E4 passes accessibility checks in both themes: ${variant}, ${theme}`, async ({
        page,
      }) => {
        for (const width of [1440, 390]) {
          await open(page, variant === "default" ? null : variant, {
            width,
            theme,
          });
          await expect(
            page.getByRole("heading", { level: 1, name: /^Data health check/ }),
          ).toBeVisible();
          await expect(
            page.getByRole("img", {
              name: /^Data health score|^Not scored|^Still/,
            }),
          ).toBeVisible();
          expect(await seriousViolations(page)).toEqual([]);
        }
      });
    }
  }

  test("E4 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await open(page, null, { width });
      await expect(title(page)).toBeVisible();
      const files = page.getByRole("region", { name: "Files", exact: true });
      await expect(files).toBeVisible();
      const table = page.getByRole("table", { name: /^Files/ });
      expect(await table.isVisible(), `table at ${width}`).toBe(width >= 768);
      await noSideways(page);
    }
  });
});
// Browser tests of E4: Continue and its way back to E2, Replace with O13 and O11, a blocked failed file, access denied and the widths.

import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const PATH = `/w/${NORTH}/settings/file-formats`;
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "mvp" };
const NOT_RECOGNISED: Choices = {
  variants: { admin: "fileFormatsNotRecognised" },
};

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

async function open(page: Page, width: number, choices: Choices = {}) {
  await openFrame(page, PATH, { width, choices: { ...ADMIN, ...choices } });
  await expect(
    page.getByRole("heading", { level: 1, name: "File formats and mapping" }),
  ).toBeVisible();
}

async function choose(page: Page, header: string, option: string) {
  await page
    .getByRole("combobox", { name: `Maps to, for column ${header}` })
    .click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

for (const width of [1440, 390]) {
  test.describe(`J8 at ${width}`, () => {
    test(`J8 fixes a file that couldn't be read at ${width}`, async ({
      page,
    }) => {
      await open(page, width, NOT_RECOGNISED);
      await expect(
        page.getByText("CellScribe couldn't read KPI_NR_18Nov_new.xlsx."),
      ).toBeVisible();
      await choose(page, "DATE_ID", "Date");
      await choose(page, "NE_NAME", "Cell name");
      await choose(page, "DL_THRP_MBPS", "DL throughput · value");
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(
        page.getByText("Mapping saved · version 4").first(),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Load KPI_NR_18Nov_new.xlsx" })
        .click();
      await expect(
        page.getByText("Loading KPI_NR_18Nov_new.xlsx").first(),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Open data health" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    });

    test(`J8 tests the mapping at ${width}`, async ({ page }) => {
      await open(page, width);
      await expect(page.getByText("16 of 16 columns mapped")).toBeVisible();
      await page.getByRole("button", { name: "Test on the last file" }).click();
      await expect(
        page.getByText("Test passed on KPI_NR_17Nov.xlsx."),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    });

    test(`J8 passes accessibility checks at ${width}`, async ({ page }) => {
      await open(page, width);
      await expect(page.getByText("16 of 16 columns mapped")).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  });
}
// J8's flow (J8 §13, AC 7, 11, 12): a file not recognised fixed, saved and loaded again, a test, and axe, at 1440 and 390.

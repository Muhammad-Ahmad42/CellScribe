import { expect, type Page, test } from "@playwright/test";

import { box, HOME, NORTH, seriousViolations, WIDTHS } from "./frame-kit";
import {
  filesList,
  openAnalysisPage,
  uploadFiles,
  UPLOADS,
  uploadsPanel,
} from "./upload-kit";

const title = (page: Page) =>
  page.getByRole("heading", { name: "Upload files", level: 1 });

test("E3 follows a file from upload to its data health", async ({ page }) => {
  await openAnalysisPage(page, UPLOADS);
  await uploadFiles(page, ["KPI_NR_17Nov.xlsx"]);
  const list = filesList(page);
  await expect(list.getByText(/^Uploading · \d+%$/)).toBeVisible();
  await expect(list.getByText("Checking the file")).toBeVisible();
  await expect(list.getByText("Loaded")).toBeVisible({ timeout: 15000 });
  await expect(list.getByText("Data health 92 of 100 · 17 Nov")).toBeVisible();
  await list.getByRole("link", { name: /^Check data health/ }).click();
  await expect(page).toHaveURL(new RegExp(`/w/${NORTH}/analyses/loads/`));
});

test("E3 keeps uploading when the person moves to another page", async ({
  page,
}) => {
  await openAnalysisPage(page, UPLOADS);
  await uploadFiles(page, ["KPI_NR_17Nov.xlsx", "KPI_NR_18Nov.xlsx"]);
  await page.getByRole("link", { name: "Analyses" }).first().click();
  const panel = uploadsPanel(page);
  await expect(panel).toBeVisible();
  await expect(panel.getByText("2 of 2 files loaded")).toBeVisible({
    timeout: 30000,
  });
  await page.goto(HOME);
  await expect(uploadsPanel(page)).toHaveCount(0);
});

test("E3 shows Access denied without files.upload", async ({ page }) => {
  await openAnalysisPage(page, UPLOADS, { choices: { rolePreset: "manager" } });
  await expect(
    page.getByRole("heading", { name: "You can't open this page", level: 1 }),
  ).toBeVisible();
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test(`E3 passes accessibility checks in both themes: ${theme} at ${width}`, async ({
      page,
    }) => {
      await openAnalysisPage(page, UPLOADS, { width, theme });
      await expect(title(page)).toBeVisible();
      await page.locator("input[type=file]").setInputFiles([
        {
          name: "notes.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("x"),
        },
      ]);
      await expect(filesList(page).getByText("Wrong type")).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
}

for (const width of WIDTHS) {
  test(`E3 at the test widths: ${width}`, async ({ page }) => {
    await openAnalysisPage(page, UPLOADS, { width });
    await expect(title(page)).toBeVisible();
    const files = await box(page, "main div.grow-2");
    const side = await box(page, "aside[aria-labelledby=upload-rules-title]");
    if (width >= 1280) expect(side.y).toBeLessThan(files.y + files.height / 2);
    else expect(side.y).toBeGreaterThanOrEqual(files.y + files.height - 1);
    const scroll = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(scroll).toBeLessThanOrEqual(0);
  });
}
// E3's flow tests: a file to its data health and E4, uploads that go on across pages, A8 without files.upload, axe, the widths.

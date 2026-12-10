import { expect, test } from "@playwright/test";

import { box, NORTH, seriousViolations, WIDTHS } from "./frame-kit";
import { openAnalysisPage, START, startForm, UPLOADS } from "./upload-kit";

test("E2 starts an analysis and opens its progress", async ({ page }) => {
  await openAnalysisPage(page, START);
  await startForm(page);
  await page.getByRole("button", { name: "Run the analysis" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/w/${NORTH}/analyses/[0-9a-f-]+/progress$`),
  );
});

test("E2 opens E1 on manual runs when one run starts per day", async ({
  page,
}) => {
  await openAnalysisPage(page, START, {
    search: "?first_day=2026-11-15&last_day=2026-11-17",
  });
  await startForm(page);
  await page.getByRole("button", { name: "Run the analysis" }).click();
  await expect(page).toHaveURL(`/w/${NORTH}/analyses?trigger=manual`);
  await expect(
    page.getByText("3 analyses started · one per day"),
  ).toBeVisible();
});

test("E2 keeps its choices across the upload", async ({ page }) => {
  await openAnalysisPage(page, START);
  await startForm(page);
  await page.getByRole("radio", { name: "Chosen cells" }).check();
  await page.getByRole("textbox", { name: "Cell names" }).fill("NR_0412_2");
  await page.getByRole("radio", { name: "New files" }).check();
  await page.getByRole("button", { name: "Continue to upload" }).click();
  await expect(page).toHaveURL(`${UPLOADS}?from=new-analysis`);
  await page.getByRole("link", { name: "Back to Start analysis" }).click();
  await expect(page.getByRole("radio", { name: "New files" })).toBeChecked();
  await expect(page.getByRole("textbox", { name: "Cell names" })).toHaveValue(
    "NR_0412_2",
  );
});

test("E2 shows Access denied without analyses.run", async ({ page }) => {
  await openAnalysisPage(page, START, { choices: { rolePreset: "manager" } });
  await expect(
    page.getByRole("heading", { name: "You can't open this page", level: 1 }),
  ).toBeVisible();
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test(`E2 passes accessibility checks in both themes: ${theme} at ${width}`, async ({
      page,
    }) => {
      await openAnalysisPage(page, START, { width, theme });
      await startForm(page);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
}

for (const width of WIDTHS) {
  test(`E2 at the test widths: ${width}`, async ({ page }) => {
    await openAnalysisPage(page, START, { width });
    await startForm(page);
    const form = await box(page, "form[aria-labelledby]");
    const side = await box(page, "aside[aria-labelledby=analysis-steps-title]");
    if (width >= 1280) expect(side.y).toBeLessThan(form.y + form.height / 2);
    else expect(side.y).toBeGreaterThanOrEqual(form.y + form.height - 1);
    const scroll = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(scroll).toBeLessThanOrEqual(0);
    if (width < 768) {
      const run = await box(page, "button[type=submit]");
      expect(run.width).toBeGreaterThan(form.width / 2);
    }
  });
}
// E2's flow tests: a start opens E5 or E1, the choices kept across E3, A8 without analyses.run, axe in both themes, the widths.

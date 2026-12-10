import { expect, test } from "@playwright/test";

import { box, NORTH, seriousViolations, WIDTHS } from "./frame-kit";
import {
  openAnalysisPage,
  uploadFiles,
  UPLOADS,
  uploadsPanel,
} from "./upload-kit";

const REPORTS = `/w/${NORTH}/reports`;

test("O11 opens when E3 starts an upload", async ({ page }) => {
  await openAnalysisPage(page, UPLOADS);
  await uploadFiles(page, ["KPI_NR_17Nov.xlsx", "KPI_NR_16Nov.xlsx"]);
  const panel = uploadsPanel(page);
  await expect(panel).toBeVisible();
  await expect(
    panel.getByRole("button", { name: "Show files" }),
  ).toHaveAttribute("aria-expanded", "false");
  await panel.getByRole("button", { name: "Show files" }).click();
  const rows = panel.getByRole("list", { name: "Files being uploaded" });
  await expect(rows.getByRole("listitem")).toHaveCount(2);
  await expect(rows.getByRole("listitem").first()).toContainText(
    "KPI_NR_17Nov.xlsx",
  );
});

test("O11 stays open across pages while files upload", async ({ page }) => {
  await openAnalysisPage(page, UPLOADS);
  await uploadFiles(page, [
    "KPI_NR_17Nov.xlsx",
    "KPI_NR_18Nov.xlsx",
    "KPI_NR_19Nov.xlsx",
  ]);
  for (const name of ["Home", "Reports", "Analyses"]) {
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name })
      .first()
      .click();
    const panel = uploadsPanel(page);
    await expect(panel).toBeVisible();
    await expect(
      panel.getByRole("button", { name: "Hide files" }),
    ).toHaveAttribute("aria-expanded", "true");
  }
  await expect(uploadsPanel(page).getByText("3 of 3 files loaded")).toBeVisible(
    { timeout: 40000 },
  );
});

test("O11 opens the page that fixes a file", async ({ page }) => {
  await openAnalysisPage(page, UPLOADS);
  await uploadFiles(page, ["KPI-unknown-format.csv"]);
  await page.goto(REPORTS);
  await openAnalysisPage(page, UPLOADS);
  await uploadFiles(page, ["KPI-bad-rows.xlsx"]);
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Reports" })
    .first()
    .click();
  const panel = uploadsPanel(page);
  const link = panel.getByRole("link", {
    name: /^Check data health, KPI-bad-rows/,
  });
  await expect(link).toBeVisible({ timeout: 15000 });
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/w/${NORTH}/analyses/loads/`));
  await expect(uploadsPanel(page)).toBeVisible();
});

for (const theme of ["dark", "light"]) {
  test(`O11 passes accessibility checks in both themes: ${theme}`, async ({
    page,
  }) => {
    await openAnalysisPage(page, UPLOADS, { theme });
    await uploadFiles(page, ["KPI_NR_16Nov.xlsx"]);
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Reports" })
      .first()
      .click();
    await expect(uploadsPanel(page).getByText("Duplicate")).toBeVisible();
    expect(await seriousViolations(page, "section[aria-labelledby]")).toEqual(
      [],
    );
    await uploadsPanel(page)
      .getByRole("button", { name: "Hide files" })
      .click();
    expect(await seriousViolations(page, "section[aria-labelledby]")).toEqual(
      [],
    );
  });
}

for (const width of WIDTHS) {
  test(`O11 at the test widths: ${width}`, async ({ page }) => {
    await openAnalysisPage(page, UPLOADS, { width });
    await uploadFiles(page, ["KPI_NR_17Nov.xlsx"]);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("No viewport");
    const edges = async () => {
      const panel = await box(page, "section[aria-labelledby]");
      return [panel.x + panel.width, panel.y + panel.height];
    };
    await expect
      .poll(async () => {
        const [right = 0, bottom = 0] = await edges();
        return right <= viewport.width && bottom <= viewport.height;
      })
      .toBe(true);
    const toggle = uploadsPanel(page).getByRole("button", {
      name: "Show files",
    });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
}
// O11's flow tests: it opens with E3's upload, stays open across pages, opens E4 and stays, axe in both forms, and the widths.

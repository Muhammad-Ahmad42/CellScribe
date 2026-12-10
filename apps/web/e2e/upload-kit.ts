import { expect, type Page } from "@playwright/test";

import { type Choices, NORTH, openFrame } from "./frame-kit";

export const START = `/w/${NORTH}/analyses/new`;
export const UPLOADS = `/w/${NORTH}/analyses/uploads`;
export const ENGINEER: Choices = { rolePreset: "engineer", release: "mvp" };

export interface PageOptions {
  width?: number;
  theme?: string;
  choices?: Choices;
  search?: string;
}

export async function openAnalysisPage(
  page: Page,
  path: string,
  { width, theme, choices, search = "" }: PageOptions = {},
) {
  await openFrame(page, `${path}${search}`, {
    width,
    theme,
    choices: { ...ENGINEER, ...choices },
  });
}

export const kpiFile = (name: string) => ({
  name,
  mimeType: "text/csv",
  buffer: Buffer.from("cell,day,kpi\nNR_0412_2,2026-11-17,51.5\n"),
});

export async function uploadFiles(page: Page, names: string[]) {
  await page.locator("input[type=file]").setInputFiles(names.map(kpiFile));
  const count = names.length;
  const label = count === 1 ? "Upload 1 file" : `Upload ${count} files`;
  await page.getByRole("button", { name: label, exact: true }).click();
}

export const filesList = (page: Page) =>
  page.getByRole("list", { name: "Files", exact: true });

export const uploadsPanel = (page: Page) =>
  page.getByRole("region", { name: "Uploads", exact: true });

export async function startForm(page: Page) {
  await expect(
    page.getByRole("button", { name: "Run the analysis" }),
  ).toBeVisible();
}
// Test kit for E2, E3 and O11: the engineer in North region, their addresses, a small KPI file and the parts the specs name.

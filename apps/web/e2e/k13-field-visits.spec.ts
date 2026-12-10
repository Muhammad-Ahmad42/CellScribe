import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const VISITS = `/w/${NORTH}/field-visits`;
const R12 = "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const OPEN: Choices = {
  release: "v1",
  rolePreset: "engineer",
  clock: "referenceMorning",
};

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

const form = (page: Page) => page.getByRole("form", { name: "Plan a visit" });

async function addCell(page: Page, name: string) {
  await form(page).getByRole("combobox", { name: "Cells" }).fill(name);
  await page.getByRole("option", { name }).click();
}

async function fillPlan(page: Page) {
  const box = form(page);
  await box.getByRole("textbox", { name: "Reason" }).fill("Check coverage");
  await box.getByLabel("Due by").fill("09:00");
  await box.getByRole("combobox", { name: "Test plan" }).click();
  await page.getByRole("option", { name: "Standard test" }).click();
}

test.describe("K13 · Field visits", () => {
  test("K13 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, VISITS, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Field visits" }),
      ).toBeVisible();
      await expect(
        page.getByRole("region", { name: "Hamza Qureshi", exact: true }),
      ).toBeVisible();
      await expect(page.getByText("How field visits work")).toBeVisible();
      await noSideways(page);
    }
  });

  test("K13 plans a visit and assigns it", async ({ page }) => {
    await openFrame(page, VISITS, { choices: OPEN });
    await page.getByRole("button", { name: "Plan a visit" }).first().click();
    await addCell(page, "NR_0412_1");
    await fillPlan(page);
    await form(page).getByRole("button", { name: "Plan visit" }).click();
    await expect(
      page.getByText("Visit planned · Site 0412, 18 Nov", { exact: true }),
    ).toBeVisible();
    const open = page.getByRole("region", { name: "Not assigned" });
    await expect(open.getByText("Check coverage").first()).toBeVisible();
    await open
      .getByRole("button", { name: /^Assign the visit to Site 0412/ })
      .first()
      .click();
    await page.getByRole("menuitemradio", { name: "Omar Example" }).click();
    await expect(
      page.getByText("Assigned to Omar Example · Site 0412", { exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Omar Example" })
        .getByText("Check coverage")
        .first(),
    ).toBeVisible();
  });

  test("K13 plans a validation visit from D10", async ({ page }) => {
    await openFrame(page, `${VISITS}?change=${R12}`, { choices: OPEN });
    await expect(
      form(page).getByRole("button", {
        name: "Change validation",
        pressed: true,
      }),
    ).toBeVisible();
    await addCell(page, "NR_0174_1");
    await expect(page.getByText("Point 4")).toHaveCount(2);
    await form(page).getByLabel("Due by").fill("09:00");
    await form(page).getByRole("combobox", { name: "Test plan" }).click();
    await page.getByRole("option", { name: "Standard test" }).click();
    await form(page).getByRole("button", { name: "Plan visit" }).click();
    await expect(
      page.getByText(/^Visit planned · Site 0174/).first(),
    ).toBeVisible();
  });

  test("K13 fits a phone", async ({ page }) => {
    await openFrame(page, VISITS, { width: 390, choices: OPEN });
    await expect(page.getByRole("table")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Assign the visit to Site 0415" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Plan a visit" }).first().click();
    await expect(form(page)).toBeVisible();
    const cells = await form(page).getByLabel("Due by").boundingBox();
    expect(cells?.width ?? 0).toBeGreaterThan(300);
    await noSideways(page);
  });

  test("K13 is not found with the flag off", async ({ page }) => {
    await openFrame(page, VISITS, {
      choices: { ...OPEN, release: "mvp" },
    });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Field visits" })).toHaveCount(
      0,
    );
  });

  test("K13 passes accessibility checks in both themes", async ({ page }) => {
    for (const theme of ["dark", "light"]) {
      await openFrame(page, VISITS, { choices: OPEN, theme });
      await expect(
        page.getByRole("region", { name: "Hamza Qureshi", exact: true }),
      ).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
      await page.getByRole("button", { name: "Plan a visit" }).first().click();
      await expect(form(page)).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    }
  });
});
// Browser tests of K13 (K13 §13, criteria 4, 5, 12 and 13): planning and assigning, a validation visit, a phone, the flag off and axe.

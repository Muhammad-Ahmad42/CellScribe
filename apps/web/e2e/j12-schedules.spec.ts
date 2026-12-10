import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const PATH = `/w/${NORTH}/settings/schedules`;
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "mvp" };

const daily = (page: Page) =>
  page.getByRole("article", { name: "Daily KPI report" });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

async function open(page: Page, width: number, query = "", theme = "dark") {
  await openFrame(page, `${PATH}${query}`, { width, theme, choices: ADMIN });
  await expect(
    page.getByRole("heading", { level: 1, name: "Schedules and alert rules" }),
  ).toBeVisible();
  await expect(daily(page)).toBeVisible();
}

async function createDaily(page: Page) {
  await page.getByRole("button", { name: "Create a schedule" }).first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByLabel("Name")).toBeFocused();
  await drawer.getByRole("combobox", { name: "Sends to" }).click();
  await page.getByRole("option", { name: "Optimisation team" }).click();
  await drawer.getByRole("button", { name: "Create the schedule" }).click();
  await expect(drawer).toBeHidden();
}

for (const width of [1440, 390]) {
  test.describe(`J12 at ${width}`, () => {
    test(`J12 creates the daily schedule at ${width}`, async ({ page }) => {
      await open(page, width);
      await createDaily(page);
      await expect(
        page.getByText(/Schedule created · Daily KPI report · next/).first(),
      ).toBeVisible();
      await page.getByRole("tab", { name: /Alert rules/ }).click();
      await expect(page).toHaveURL(/tab=alert-rules/);
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j12-${width}.png`),
        fullPage: true,
      });
    });

    test(`J12 returns to setup after creating a schedule at ${width}`, async ({
      page,
    }) => {
      await open(page, width, "?from=setup");
      await expect(
        page.getByRole("link", { name: "Back to setup" }),
      ).toBeVisible();
      await createDaily(page);
      await expect(
        page.getByRole("button", { name: "Back to setup" }).first(),
      ).toBeVisible();
    });

    test(`J12 passes accessibility checks at ${width}`, async ({ page }) => {
      await open(page, width);
      expect(await seriousViolations(page)).toEqual([]);
      await daily(page).getByRole("button", { name: /^Edit/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
    });
  });
}
// J12's flow in the browser at 1440 and 390: create the daily schedule, the tab in the URL, from setup, and axe with the drawer open.

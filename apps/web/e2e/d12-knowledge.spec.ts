import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const KNOWLEDGE = `/w/${NORTH}/knowledge-base`;
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const firstOpener = (page: Page) =>
  page
    .getByRole("button", { name: "See where it was cited" })
    .filter({ visible: true })
    .first();

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("D12 · Knowledge base", () => {
  test("D12 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, KNOWLEDGE, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Knowledge base" }),
      ).toBeVisible();
      await expect(firstOpener(page)).toBeVisible();
      await noSideways(page);
    }
  });

  test("D12 opens a citation", async ({ page }) => {
    await openFrame(page, KNOWLEDGE, { choices: OPEN });
    await firstOpener(page).click();
    await expect(
      page
        .getByRole("button", { name: "Hide where it was cited" })
        .filter({ visible: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await page
      .getByRole("link", { name: "Open note" })
      .filter({ visible: true })
      .first()
      .click();
    await page.waitForURL(/\/issues\/[0-9a-f-]+\?note=[0-9a-f-]+/);
  });

  test("D12 shows cards on a phone", async ({ page }) => {
    await openFrame(page, KNOWLEDGE, { width: 390, choices: OPEN });
    await expect(
      page.getByRole("table", { name: "Documents in the knowledge base" }),
    ).toBeHidden();
    await expect(
      page.locator("[data-knowledge-row]").filter({ visible: true }).first(),
    ).toBeVisible();
  });

  test("D12 keeps the search in the address", async ({ page }) => {
    await openFrame(page, KNOWLEDGE, { choices: OPEN });
    await page.getByLabel("Search the knowledge base").fill("tilt");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?q=tilt$/);
    await expect(
      page
        .getByText("n78 antenna tilt parameter reference")
        .filter({ visible: true }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Search the knowledge base")).toHaveValue(
      "tilt",
    );
  });

  test("D12 explains the disabled add action", async ({ page }) => {
    await openFrame(page, KNOWLEDGE, { choices: OPEN });
    const add = page.getByRole("button", { name: "Add a document" }).first();
    await expect(add).toHaveAttribute("aria-disabled", "true");
    await expect(add).toHaveAccessibleDescription(
      "Needs the Workspace admin role.",
    );
  });

  test("D12 opens the add panel for a workspace admin", async ({ page }) => {
    await openFrame(page, KNOWLEDGE, {
      choices: { ...OPEN, rolePreset: "workspace_admin" },
    });
    await page.getByRole("button", { name: "Add a document" }).first().click();
    await page.getByRole("button", { name: "Add document" }).click();
    await expect(page.getByText("Enter a title.")).toBeVisible();
    await expect(page.getByText("Choose a file.")).toBeVisible();
  });

  test("D12 is not found with the flag off", async ({ page }) => {
    await openFrame(page, KNOWLEDGE, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });

  test("D12 passes accessibility checks in both themes", async ({
    browser,
  }) => {
    for (const theme of ["dark", "light"]) {
      for (const width of [1440, 390]) {
        const context = await browser.newContext();
        const page = await context.newPage();
        await openFrame(page, KNOWLEDGE, { width, theme, choices: OPEN });
        await expect(firstOpener(page)).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
        await context.close();
      }
    }
  });
});
// Browser tests of D12: 1440 and 390, a citation to D4, phone cards, the search in the address, the disabled add, the flag off and axe.

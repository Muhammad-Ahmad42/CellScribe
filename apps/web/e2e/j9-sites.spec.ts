import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const SITES = `/w/${NORTH}/settings/sites`;
const DATA_SOURCES = `/w/${NORTH}/settings/data-sources`;
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "v1" };

const open = (page: Page, width = 1440, path = SITES, choices: Choices = {}) =>
  openFrame(page, path, { width, choices: { ...ADMIN, ...choices } });

const title = (page: Page) =>
  page.getByRole("heading", { name: "Sites and cells", level: 1 });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J9 · Sites and cells", () => {
  for (const width of [1440, 390]) {
    test(`J9 at ${width}: the cells, the editor and no sideways scroll`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(title(page)).toBeVisible();
      await expect(
        page.getByText("NR_0412_2").filter({ visible: true }).first(),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(await seriousViolations(page, "main")).toEqual([]);
      await page
        .getByRole("button", { name: "Correct NR_0412_2" })
        .filter({ visible: true })
        .first()
        .click();
      const drawer = page.getByRole("dialog", { name: "Correct NR_0412_2" });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByLabel("Site code")).toBeFocused();
      await expect(page).toHaveURL(/cell=4182/);
      await page.keyboard.press("Escape");
      await expect(drawer).toHaveCount(0);
    });
  }

  test("J9 shows cards on a phone", async ({ page }) => {
    await open(page, 390);
    await expect(
      page.getByRole("list", { name: "Cells and their sites" }),
    ).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
  });

  test("J9 filters through the address and imports a file", async ({
    page,
  }) => {
    await open(page);
    await page
      .getByRole("searchbox", { name: "Search cells and sites" })
      .fill("0233");
    await expect(page).toHaveURL(/q=0233/);
    await expect(page.getByText("2 cells · 1 site")).toBeVisible();
    await page
      .getByRole("button", { name: "Import sites and cells" })
      .first()
      .click();
    await page.getByLabel("Sites and cells file").setInputFiles({
      name: "sites-north.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("cell_name,site\n"),
    });
    await page.getByRole("button", { name: "Import", exact: true }).click();
    await expect(
      page.getByText("Import finished", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("1 sites added · 3 cells updated · 0 rows skipped."),
    ).toBeVisible();
  });

  test("J9 shows Access denied to a field engineer", async ({ page }) => {
    await open(page, 1440, SITES, { rolePreset: "field_engineer" });
    await expect(page.getByText("You can't open this page")).toBeVisible();
  });

  test("J9 is linked from J7 with the flag on", async ({ page }) => {
    await open(page, 1440, DATA_SOURCES);
    await page.getByRole("link", { name: "Open sites and cells" }).click();
    await expect(title(page)).toBeVisible();
  });

  test("J9 is not found with the flag off", async ({ page }) => {
    await open(page, 1440, SITES, { release: "mvp" });
    await expect(page.getByText("Page not found").first()).toBeVisible();
    await expect(title(page)).toHaveCount(0);
  });
});
// J9's browser tests at 1440 and 390: the list with axe, the editor, phone cards, the address and import, A8, J7's link and the flag off.

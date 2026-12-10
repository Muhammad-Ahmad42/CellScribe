import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
} from "./frame-kit";

const PATH = `/org/${ORGANISATION}/memberships`;
const ADMIN: Choices = {
  rolePreset: "org_admin",
  release: "mvp",
  clock: "referenceMorning",
};

const open = (
  page: Page,
  width = 1440,
  choices: Choices = {},
  theme = "dark",
) => openFrame(page, PATH, { width, theme, choices: { ...ADMIN, ...choices } });

const table = (page: Page) =>
  page.getByRole("table", { name: "Roles in Sample Telecom's workspaces" });

async function choose(page: Page, label: string, option: string) {
  const form = page.getByRole("form", { name: "Add a person" });
  await form.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.describe("I2 · Workspace access", () => {
  test("I2 adds a person to a workspace", async ({ page }) => {
    await open(page);
    await expect(table(page).getByRole("row")).toHaveCount(6);
    await page
      .getByRole("main")
      .getByRole("button", { name: "Add a person" })
      .click();
    await choose(page, "Workspace", "South region");
    await choose(page, "Person", "Layla Haddad");
    await choose(page, "Role", "Viewer");
    await page.getByRole("button", { name: "Add to workspace" }).click();
    await expect(
      page.getByText("Layla Haddad added to South region as Viewer").first(),
    ).toBeVisible();
    await expect(table(page).getByRole("row")).toHaveCount(7);
    await expect(page.getByRole("form", { name: "Add a person" })).toBeHidden();
  });

  test("I2 removes access after confirming", async ({ page }) => {
    await open(page);
    const remove = table(page).getByRole("button", {
      name: "Remove access for Bilal Ahmed from North region",
    });
    await remove.click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("Remove Bilal Ahmed from North region?");
    expect(await seriousViolations(page)).toEqual([]);
    await dialog.getByRole("button", { name: "Keep access" }).click();
    await expect(dialog).toBeHidden();
    await expect(remove).toBeFocused();
    await expect(table(page).getByRole("row")).toHaveCount(6);
    await remove.click();
    await dialog.getByRole("button", { name: "Remove access" }).click();
    await expect(
      page.getByText("Access removed · Bilal Ahmed from North region").first(),
    ).toBeVisible();
    await expect(table(page).getByRole("row")).toHaveCount(5);
  });

  test("I2 shows Access denied without members.manage", async ({ page }) => {
    await open(page, 1440, { rolePreset: "manager" });
    await expect(
      page.getByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });

  test("I2 at the test widths", async ({ page }) => {
    for (const width of [1440, 390]) {
      await open(page, width);
      const cards = page.getByRole("list", {
        name: "Roles in Sample Telecom's workspaces",
      });
      if (width === 390) {
        await expect(cards.getByRole("listitem")).toHaveCount(5);
        await expect(table(page)).toBeHidden();
      } else {
        await expect(table(page)).toBeVisible();
        await expect(cards).toBeHidden();
      }
      const sideways = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(sideways).toBeLessThanOrEqual(0);
    }
  });

  for (const theme of ["dark", "light"]) {
    test(`I2 passes accessibility checks in the ${theme} theme`, async ({
      page,
    }) => {
      await open(page, 1440, {}, theme);
      await expect(table(page)).toBeVisible();
      await page
        .getByRole("main")
        .getByRole("button", { name: "Add a person" })
        .click();
      await expect(
        page.getByRole("form", { name: "Add a person" }),
      ).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
});
// I2's browser tests (I2 §13: 3, 6, 9, 11, 12) at 1440 and 390 against the mock build.

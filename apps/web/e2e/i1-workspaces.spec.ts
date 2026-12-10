import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
} from "./frame-kit";

const PATH = `/org/${ORGANISATION}/workspaces`;
const ADMIN: Choices = { rolePreset: "org_admin", clock: "referenceMorning" };

const shown = (page: Page) =>
  page.locator("main [data-workspace]").filter({ visible: true });
const rowOf = (page: Page, name: string) =>
  shown(page).filter({ hasText: name }).first();

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("I1 · Workspaces", () => {
  test("I1 adds the admin to a workspace as its admin", async ({ page }) => {
    await openFrame(page, PATH, { choices: ADMIN });
    const south = rowOf(page, "South region");
    await expect(south).toContainText("Not a member");
    await south
      .getByRole("button", { name: "Add me as its admin: South region" })
      .click();
    await expect(
      page.getByText("You're now the admin of South region").first(),
    ).toBeVisible();
    await expect(south).not.toContainText("Not a member");
    await expect(south).toContainText("Analysed 06:38");
    const open = south.getByRole("link", {
      name: "Open settings for South region",
    });
    await expect(open).not.toHaveAttribute("aria-disabled", "true");
    await expect(open).toBeFocused();
  });

  test("I1 opens create workspace and workspace access", async ({ page }) => {
    await openFrame(page, PATH, { choices: ADMIN });
    await expect(
      page.getByRole("link", { name: "Create a workspace" }),
    ).toHaveAttribute(
      "href",
      `/org/${ORGANISATION}/setup/workspace?from=workspaces`,
    );
    await rowOf(page, "North region")
      .getByRole("link", { name: "Manage access to North region" })
      .click();
    await page.waitForURL(`**/org/${ORGANISATION}/memberships?workspace=*`);
  });

  test("I1 shows Access denied without workspaces.read", async ({ page }) => {
    await openFrame(page, PATH, { choices: { rolePreset: "manager" } });
    await expect(page.getByText("You can't open this page")).toBeVisible();
  });

  test("I1 sits in the organisation frame", async ({ page }) => {
    await openFrame(page, PATH, { choices: ADMIN });
    const menu = page.getByRole("navigation", { name: "Settings" }).first();
    await expect(
      menu.getByRole("link", { name: "Workspaces" }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("I1 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, PATH, { width, choices: ADMIN });
      await expect(rowOf(page, "North region")).toBeVisible();
      await noSideways(page);
      const cards = page.locator("main li[data-workspace]");
      if (width === 390) await expect(cards.first()).toBeVisible();
      else await expect(page.getByRole("table")).toBeVisible();
    }
  });

  for (const theme of ["dark", "light"]) {
    for (const variant of ["", "workspacesNoAdmin"]) {
      test(`I1 passes accessibility checks in both themes: ${theme} ${variant || "default"}`, async ({
        page,
      }) => {
        const choices = { ...ADMIN, variants: { workspaces: variant } };
        await openFrame(page, PATH, { theme, choices });
        await expect(rowOf(page, "South region")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
});
// I1's flow tests at 1440 and 390: add me as admin, the exits, Access denied, the organisation frame, widths and axe in both themes.

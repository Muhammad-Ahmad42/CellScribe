import { expect, type Page, test } from "@playwright/test";

import { type Choices, openFrame, ORGANISATION } from "./frame-kit";

const ROLES = `/org/${ORGANISATION}/roles`;
const BASE: Choices = { rolePreset: "org_admin", release: "mvp" };

const open = (page: Page, width: number, choices: Choices = {}) =>
  openFrame(page, ROLES, { width, choices: { ...BASE, ...choices } });

const table = (page: Page) =>
  page.getByRole("table", { name: "What each role can do" });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J4 · Roles and permissions", () => {
  test("J4 opens for everyone in the organisation", async ({ page }) => {
    await open(page, 1440, { rolePreset: "manager" });
    await expect(
      page.getByRole("heading", { name: "Roles and permissions", level: 1 }),
    ).toBeVisible();
    await expect(table(page)).toBeVisible();
    await expect(
      page.getByRole("region", { name: "The eight roles" }),
    ).toBeVisible();
    await expect(
      table(page).getByRole("columnheader", { name: "Care agent" }),
    ).toBeVisible();
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: test.info().outputPath("j4-1440.png") });
  });

  test("J4 shows V1 rows with the V1 release", async ({ page }) => {
    await open(page, 1440, { release: "v1" });
    await expect(
      table(page).getByRole("row", { name: /^Decide an external reply/ }),
    ).toBeVisible();
    await expect(page.getByText("Integration keys")).toBeVisible();
  });

  test("J4 at 390 shows permission cards", async ({ page }) => {
    await open(page, 390);
    await expect(table(page)).toBeHidden();
    const card = page.getByRole("listitem", {
      name: "Decide a complaint reply",
    });
    await expect(card).toBeVisible();
    await expect(card).toContainText("Yes: Manager, Reviewer");
    await expect(card).toContainText(
      "Limited: Care agent, when named in Email agent settings",
    );
    await expect(card).toContainText("Others: not allowed");
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: test.info().outputPath("j4-390.png") });
  });

  test("J4 shows Access denied when the read answers 403", async ({ page }) => {
    await open(page, 1440, { scenario: "no_permission" });
    await expect(
      page.getByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });
});
// J4's browser tests (J4 §13): opens for any member, V1 rows with V1, permission cards at 390, and A8 on a 403.

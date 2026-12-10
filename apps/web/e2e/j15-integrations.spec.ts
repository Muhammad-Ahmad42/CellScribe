import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const PAGE = `/w/${NORTH}/settings/integrations`;
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "v1" };

const open = (page: Page, width = 1440, choices: Choices = {}) =>
  openFrame(page, PAGE, { width, choices: { ...ADMIN, ...choices } });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

const card = (page: Page, name: string) => page.getByRole("region", { name });

test.describe("J15 · Integrations", () => {
  for (const width of [1440, 390]) {
    test(`J15 at ${width}: the cards, no sideways scroll and no serious violation`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Integrations", level: 1 }),
      ).toBeVisible();
      await expect(
        card(page, "Ticketing").getByText("North region ServiceNow"),
      ).toBeVisible();
      await expect(
        card(page, "API keys")
          .getByText("Operations agent platform")
          .filter({ visible: true })
          .first(),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J15 shows keys as cards on a phone", async ({ page }) => {
    await open(page, 390);
    const keys = page.getByRole("list", { name: "Keys" });
    await expect(keys).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
    await open(page, 1440);
    await expect(page.getByRole("table").first()).toBeVisible();
  });

  test("J15 shows a new key once, in a dialog", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Create a key" }).click();
    await page.getByRole("textbox", { name: "Key name" }).fill("Planner");
    await page.getByRole("checkbox", { name: "Read issues" }).check();
    const day = new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    await page.getByLabel("Expires on").fill(day);
    await page.getByRole("button", { name: "Create key" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("It won't be shown again.");
    await expect(dialog.getByLabel("New key")).toHaveValue(/demo-key/);
    expect(await seriousViolations(page, "[role=dialog]")).toEqual([]);
    await dialog.getByRole("button", { name: "I've copied it" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("demo-key");
  });

  test("J15 revokes a key after confirming", async ({ page }) => {
    await open(page);
    const revoke = page
      .getByRole("button", { name: "Revoke the key Reporting notebook" })
      .first();
    await revoke.click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep the key" }).click();
    await expect(revoke).toBeFocused();
    await revoke.click();
    await dialog.getByRole("textbox").fill("Reporting notebook");
    await dialog.getByRole("button", { name: "Revoke key" }).click();
    await expect(
      page.getByText("Key revoked · Reporting notebook", { exact: true }),
    ).toBeVisible();
    await expect(
      card(page, "API keys").getByText("Reporting notebook"),
    ).toHaveCount(0);
  });

  test("J15 tests a connection", async ({ page }) => {
    await open(page);
    await page
      .getByRole("button", { name: "Test Transport team Jira" })
      .click();
    await expect(
      page.getByText("Transport team Jira answered.", { exact: true }),
    ).toBeVisible();
  });

  test("J15 is not found with the flag off", async ({ page }) => {
    await open(page, 1440, { release: "mvp" });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Integrations" })).toHaveCount(
      0,
    );
  });
});
// Browser tests of J15: both widths with axe, keys as cards on a phone, the key shown once, O13 on Revoke, Test and the flag off.

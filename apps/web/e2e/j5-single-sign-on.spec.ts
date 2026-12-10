import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
} from "./frame-kit";

const SSO = `/org/${ORGANISATION}/single-sign-on`;
const ADMIN: Choices = { rolePreset: "org_admin", release: "v1" };

const open = (page: Page, width = 1440, choices: Choices = {}) =>
  openFrame(page, SSO, { width, choices: { ...ADMIN, ...choices } });

const title = (page: Page) =>
  page.getByRole("heading", { name: "Single sign-on", level: 1 });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J5 · Single sign-on", () => {
  for (const width of [1440, 390]) {
    test(`J5 at ${width}: the settings, the kept secret and no sideways scroll`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(title(page)).toBeVisible();
      await expect(
        page.getByRole("textbox", { name: "Issuer address" }),
      ).toHaveValue("https://login.example.com/realms/ops");
      await expect(page.getByText("Secret saved")).toBeVisible();
      await expect(page.locator("input[type='password']")).toHaveCount(0);
      await expect(
        page.getByText("Last test passed · 20 Nov 2026 · 06:02 (Asia/Riyadh)"),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J5 shows mappings as a table on a laptop", async ({ page }) => {
    await open(page, 1440);
    await expect(
      page.getByRole("columnheader", { name: "Directory group" }),
    ).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: "Directory group, row 2" }),
    ).toHaveValue("CellScribe-Managers");
  });

  test("J5 shows mappings as cards on a phone", async ({ page }) => {
    await open(page, 390);
    await expect(
      page.getByRole("columnheader", { name: "Directory group" }),
    ).toBeHidden();
    await expect(page.getByText("Role for CellScribe-Engineers")).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Remove the mapping for CellScribe-Managers",
      }),
    ).toBeVisible();
    expect(await sideways(page)).toBeLessThanOrEqual(0);
  });

  test("J5 tests the connection and saves with unsaved changes warned", async ({
    page,
  }) => {
    await open(page, 1440);
    await page.getByRole("button", { name: "Test sign-in" }).click();
    await expect(
      page.getByText(
        "Test passed. The directory answered and returned 6 groups.",
      ),
    ).toBeVisible();
    await page
      .getByRole("textbox", { name: "Email domains" })
      .fill("sampletelecom.example, extra.example");
    await expect(page.getByText("You have unsaved changes.")).toBeVisible();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByText("Single sign-on saved", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("You have unsaved changes.")).toHaveCount(0);
    await expect(
      page.getByText("extra.example", { exact: true }),
    ).toBeVisible();
  });

  test("J5 asks for a fresh check and keeps what was typed", async ({
    page,
  }) => {
    await open(page, 1440, { variants: { admin: "ssoMfaRequired" } });
    const domains = page.getByRole("textbox", { name: "Email domains" });
    await domains.fill("sampletelecom.example, extra.example");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Confirm it's you first.")).toBeVisible();
    await expect(domains).toHaveValue("sampletelecom.example, extra.example");
    await expect(
      page.getByRole("button", { name: "Verify again" }),
    ).toBeVisible();
  });

  test("J5 says to test first when the save is refused", async ({ page }) => {
    await open(page, 1440, { variants: { admin: "ssoNotTested" } });
    await page
      .getByRole("textbox", { name: "Email domains" })
      .fill("sampletelecom.example, extra.example");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByText("Test these settings before you turn company sign-in on."),
    ).toBeVisible();
  });

  test("J5 shows Access denied without sso.manage", async ({ page }) => {
    await open(page, 1440, { rolePreset: "engineer" });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(title(page)).toHaveCount(0);
  });

  test("J5 is not found with the flag off", async ({ page }) => {
    await open(page, 1440, { release: "mvp" });
    await expect(page.getByText("Page not found").first()).toBeVisible();
    await expect(title(page)).toHaveCount(0);
  });
});
// J5's browser tests at 1440 and 390: the settings with axe, tables and phone cards, test and save, the fresh check, A8 and the flag off.

import { expect, type Page, test } from "@playwright/test";

import { dialogOf, fillFirst, sideways, withAdmin } from "./b6-kit";
import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
} from "./frame-kit";

const USERS = `/org/${ORGANISATION}/users`;

async function openUsers(
  page: Page,
  width = 1440,
  choices: Choices = {},
  query = "",
) {
  await openFrame(page, `${USERS}${query}`, {
    width,
    choices: withAdmin(choices),
  });
}

const main = (page: Page) => page.getByRole("main");
const people = (page: Page) =>
  page.getByRole("table", { name: "People in Sample Telecom" });
const invitations = (page: Page) =>
  page.getByRole("table", { name: "Invitations in Sample Telecom" });

test.describe("J3 · Users", () => {
  test("J3 invites people and shows the new invitations", async ({ page }) => {
    await openUsers(page);
    await expect(people(page).getByRole("row")).toHaveCount(5);
    await main(page)
      .getByRole("button", { name: "Invite people" })
      .first()
      .click();
    const dialog = dialogOf(page);
    await expect(
      dialog.getByRole("checkbox", { name: "North region" }),
    ).toBeVisible();
    await fillFirst(page, "hina.example@example.com", "Engineer");
    await dialog.getByRole("checkbox", { name: "North region" }).check();
    await dialog.getByRole("button", { name: "Send 1 invitation" }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("tab", { name: /Invitations/, selected: true }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\?tab=invitations/);
    const first = invitations(page).getByRole("row").nth(1);
    await expect(first).toContainText("hina.example@example.com");
    await expect(first).toContainText("Waiting to join");
  });

  test("J3 deactivates an account after confirming", async ({ page }) => {
    await openUsers(page);
    const button = people(page).getByRole("button", {
      name: "Deactivate Muhammad Aziz",
    });
    await button.click();
    const confirm = page.getByRole("alertdialog", {
      name: "Deactivate Muhammad Aziz?",
    });
    await expect(confirm).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    await confirm.getByRole("button", { name: "Keep the account" }).click();
    await expect(confirm).toBeHidden();
    await expect(button).toBeFocused();
    await button.click();
    await confirm.getByRole("button", { name: "Deactivate account" }).click();
    const row = people(page)
      .getByRole("row")
      .filter({ hasText: "Muhammad Aziz" });
    await expect(row).toContainText("Deactivated 18 Nov 2026 by Layla Haddad");
    await expect(
      row.getByRole("button", { name: "Reactivate Muhammad Aziz" }),
    ).toBeVisible();
  });

  test("J3 shows Access denied without users.manage", async ({ page }) => {
    await openUsers(page, 1440, { rolePreset: "manager" });
    await expect(
      page.getByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });

  test("J3 passes accessibility checks on both tabs", async ({ page }) => {
    await openUsers(page, 1440, { variants: { admin: "usersAllStates" } });
    await expect(people(page)).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    await page.getByRole("tab", { name: /Invitations/ }).click();
    await expect(invitations(page)).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("J3 at 390 shows people and invitations as cards", async ({ page }) => {
    await openUsers(page, 390, { variants: { admin: "usersAllStates" } });
    const cards = page.getByRole("list", { name: "People" });
    await expect(
      cards.getByRole("listitem", { name: "Muhammad Aziz" }),
    ).toBeVisible();
    await expect(people(page)).toBeHidden();
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await page.getByRole("tab", { name: /Invitations/ }).click();
    const sent = page.getByRole("list", { name: "Invitations" });
    await expect(
      sent.getByRole("listitem", { name: "sara.nasser@example.com" }),
    ).toBeVisible();
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    expect(await seriousViolations(page)).toEqual([]);
  });
});
// J3's browser tests at 1440 and 390: invite through O12, deactivate after O13, Access denied, axe on both tabs, and phone cards.

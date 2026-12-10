import { expect, test } from "@playwright/test";

import { WIDTHS } from "./frame-kit";
import {
  dialogOf,
  fillFirst,
  inviteButton,
  openDialog,
  openInvitations,
  sideways,
  table,
  variant,
  withAdmin,
} from "./b6-kit";

test.describe("B6 · Invite your team", () => {
  test("B6 opens Invite people with this workspace on the row", async ({
    page,
  }) => {
    await openInvitations(page);
    await expect(table(page).getByRole("row")).toHaveCount(4);
    await openDialog(page);
    const dialog = dialogOf(page);
    await expect(
      dialog.getByRole("checkbox", { name: "North region" }),
    ).toBeChecked();
    await expect(
      dialog.getByRole("checkbox", { name: "South region" }),
    ).not.toBeChecked();
    await expect(
      dialog.getByRole("textbox", { name: "Work email" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(inviteButton(page)).toBeFocused();
  });

  test("B6 shows new invitations first after sending", async ({ page }) => {
    await openInvitations(page);
    await openDialog(page);
    await fillFirst(page, "hina.example@example.com", "Engineer");
    await dialogOf(page)
      .getByRole("button", { name: "Send 1 invitation" })
      .click();
    await expect(dialogOf(page)).toBeHidden();
    await expect(page.getByText("Invitation sent").first()).toBeVisible();
    const first = table(page).getByRole("row").nth(1);
    await expect(first).toContainText("hina.example@example.com");
    await expect(first).toContainText("Waiting to join");
    await expect(inviteButton(page)).toBeFocused();
  });

  test("B6 shows Access denied without users.manage", async ({ page }) => {
    await openInvitations(page, { choices: { rolePreset: "manager" } });
    await expect(
      page.getByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });

  test("B6 shows Access denied in place when the list answers 403", async ({
    page,
  }) => {
    await openInvitations(page, { choices: { scenario: "no_permission" } });
    await expect(
      page.getByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });

  test("B6 shows the empty state with Invite people", async ({ page }) => {
    await openInvitations(page, { choices: { scenario: "empty" } });
    await expect(page.getByText("No one invited yet")).toBeVisible();
    const action = page
      .getByRole("main")
      .getByRole("button", { name: "Invite people" })
      .last();
    await action.click();
    await expect(dialogOf(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(action).toBeFocused();
  });

  test("B6 shows the error state and retries", async ({ page }) => {
    await openInvitations(page, { choices: { overrides: { admin: "error" } } });
    await expect(page.getByText("Couldn't load the invitations")).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  test("B6 shows its loading state", async ({ page }) => {
    await openInvitations(page, { choices: { overrides: { admin: "slow" } } });
    await expect(page.locator('[aria-busy="true"]').first()).toBeVisible();
    await expect(table(page)).toBeVisible();
  });

  test("B6 loads the next page and keeps focus", async ({ page }) => {
    await openInvitations(page, { choices: variant("long") });
    await expect(table(page).getByRole("row")).toHaveCount(51);
    await page.getByRole("button", { name: "Show more" }).click();
    await expect(table(page).getByRole("row")).toHaveCount(61);
    await expect(page.getByText("10 more invitations loaded")).toBeAttached();
    const focused = await page.evaluate(
      () => document.activeElement?.tagName ?? "",
    );
    expect(focused).not.toBe("BODY");
  });

  test("B6 shows invitations as cards on a phone", async ({ page }) => {
    await openInvitations(page, { width: 390 });
    await expect(table(page)).toBeHidden();
    const cards = page.getByRole("list", { name: "Invitations" });
    await expect(cards.getByRole("listitem")).toHaveCount(3);
    await expect(cards.getByRole("listitem").first()).toContainText(
      "Engineer · North region",
    );
    expect(await sideways(page)).toBe(0);
  });

  for (const width of WIDTHS) {
    test(`B6 follows its layout at ${width}`, async ({ page }) => {
      await openInvitations(page, { width, choices: withAdmin() });
      await expect(
        page.getByRole("heading", { level: 1, name: "Invite your team" }),
      ).toBeVisible();
      expect(await sideways(page)).toBe(0);
      const side = page.getByRole("complementary", {
        name: "How joining works",
      });
      await expect(side).toBeVisible();
      if (width >= 1280) {
        const [a, b] = await Promise.all([
          table(page).boundingBox(),
          side.boundingBox(),
        ]);
        expect(a && b && Math.abs(a.y - b.y) < 40).toBe(true);
      }
      if (width === 1920) {
        const main = await page.getByRole("main").boundingBox();
        expect(main?.width).toBeLessThanOrEqual(1520);
      }
    });
  }
});
// B6 in the browser: its states, opening O12, new rows first, access, the next page, cards on a phone and the six widths.

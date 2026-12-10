import { expect, type Page, test } from "@playwright/test";

import { F5_CHOICES, REPLY } from "./approvals-kit";
import { openFrame } from "./frame-kit";
import { noteCard, openIssue, openResults } from "./worklist-kit";

const FACT = "kpi_value.Q2hYv7Lk";
const dialog = (page: Page, name: string | RegExp = /^Source of/) =>
  page.getByRole("dialog", { name });

test.describe("O5 · Figure source", () => {
  test("O5 opens from D4 and closes with Back, keeping focus on the opener", async ({
    page,
  }) => {
    await openIssue(page);
    const trigger = noteCard(page).getByRole("button", {
      name: "51.5%, open its source",
    });
    const before = await page.evaluate(() => window.history.length);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
    await expect(page).toHaveURL(/[?&]figure=/);
    expect(await page.evaluate(() => window.history.length)).toBe(before + 1);
    await expect(dialog(page).getByRole("heading", { level: 2 })).toBeFocused();
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/figure=/);
    await expect(page).toHaveURL(/\/issues\//);
  });

  test("O5 opens from F5 and closes with Escape onto the opener", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    const trigger = page.getByRole("button", {
      name: "99.31%, open its source",
    });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog(page, "Source of 99.31%")).toBeVisible();
    await expect(page).toHaveURL(/figure=aggregate\.Wk46Av99/);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/figure=/);
    await expect(trigger).toBeFocused();
  });

  test("O5 opens from a shared address over E6 and closes onto the page title", async ({
    page,
  }) => {
    await openResults(page, {}, `?figure=${FACT}`);
    await expect(dialog(page, "Source of 51.5%")).toBeVisible();
    const before = await page.evaluate(() => window.history.length);
    await dialog(page)
      .getByRole("button", { name: "Close", exact: true })
      .first()
      .click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/figure=/);
    expect(await page.evaluate(() => window.history.length)).toBe(before);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeFocused();
  });

  test("O5 opens from a shared address over D4", async ({ page }) => {
    await openIssue(page, {}, `?figure=${FACT}`);
    await expect(dialog(page, "Source of 51.5%")).toBeVisible();
    await expect(dialog(page)).toContainText("5,118 ÷ 9,930 = 51.5%");
  });

  test("O5 keeps focus inside and returns it to the trigger", async ({
    page,
  }) => {
    await openIssue(page);
    const trigger = noteCard(page).getByRole("button", {
      name: "51.5%, open its source",
    });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
    for (let step = 0; step < 12; step += 1) await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        Boolean(document.activeElement?.closest('[role="dialog"]')),
      ),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("O5 shows its chain and pages through rows from a shared address", async ({
    page,
  }) => {
    await openIssue(page, {}, "?figure=baseline.Lm3Rt8Wq");
    const box = dialog(page, "Source of 74.5%");
    await expect(box).toBeVisible();
    await expect(box.getByRole("row")).toHaveCount(26);
    await box.getByRole("button", { name: /^Show more rows/ }).click();
    await expect(box.getByRole("row")).toHaveCount(51);
    await expect(box.getByRole("status")).toHaveText("25 more rows");
  });
});
// Browser tests of O5 (O5 §13): its openers, a shared address, Back, Escape, focus and rows.

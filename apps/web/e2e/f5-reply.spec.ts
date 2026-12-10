import { expect, test } from "@playwright/test";

import {
  bannerSays,
  dialogSettled,
  F5_CHOICES,
  REPLY,
  replyTitle,
  replyVariant,
  rounded,
  sideways,
  themed,
} from "./approvals-kit";
import { openFrame, seriousViolations, WIDTHS } from "./frame-kit";
import { confirmSend, sendButton } from "./o6-kit";

test.describe("F5 · Reply review", () => {
  test("F5 places its regions as measured", async ({ page }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    await expect(replyTitle(page)).toBeVisible();
    expect(await rounded(page, "main [data-crumbs] >> xpath=..")).toMatchObject(
      { x: 278, y: 85, width: 1124, height: 86 },
    );
    expect(await rounded(page, "main [role=status] >> nth=0")).toMatchObject({
      x: 278,
      y: 191,
      width: 1124,
      height: 44,
    });
    expect(await rounded(page, "main article")).toMatchObject({
      x: 278,
      y: 255,
      width: 723,
    });
    expect(await rounded(page, "main aside")).toMatchObject({
      x: 1021,
      y: 255,
      width: 381,
      height: 915,
    });
  });

  for (const width of [...WIDTHS, 320]) {
    test(`F5 at the test widths: ${width}`, async ({ page }) => {
      await openFrame(page, REPLY, { width, choices: F5_CHOICES });
      await expect(replyTitle(page)).toBeVisible();
      expect(await sideways(page)).toBe(0);
      const main = await rounded(page, "main article");
      const aside = await rounded(page, "main aside");
      if (width >= 1280) expect(aside?.y).toBe(main?.y);
      else expect(aside?.y ?? 0).toBeGreaterThan(main?.y ?? 0);
    });
  }

  test("F5 works by keyboard: a figure, the editor and its Cancel, then a decision with focus on the banner", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    await expect(replyTitle(page)).toBeVisible();
    const figure = page.getByRole("button", {
      name: "99.31%, open its source",
    });
    await figure.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/figure=aggregate\.Wk46Av99/);
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(figure).toBeFocused();
    const edit = page.getByRole("button", { name: "Edit" });
    await edit.focus();
    await page.keyboard.press("Enter");
    const text = page.getByRole("textbox", { name: "Reply text" });
    await expect(text).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(text).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).focus();
    await page.keyboard.press("Enter");
    await expect(edit).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(
      page.getByRole("button", { name: "Approve and send" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(sendButton(page)).not.toHaveAttribute("aria-disabled", "true");
    await confirmSend(page);
    await bannerSays(page, "Approved by you and sent at", "08:40");
    await expect(page.locator(":focus")).toContainText(
      "Approved by you and sent at",
    );
  });

  for (const theme of ["dark", "light"]) {
    test(`F5 passes accessibility checks in both themes: ${theme}`, async ({
      page,
    }) => {
      await openFrame(page, REPLY, { theme, choices: F5_CHOICES });
      await expect(replyTitle(page)).toBeVisible();
      await themed(page, theme);
      expect(await seriousViolations(page)).toEqual([]);
      await page.getByRole("button", { name: "Edit" }).click();
      await expect(
        page.getByRole("textbox", { name: "Reply text" }),
      ).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
      await page.getByRole("button", { name: "Cancel" }).click();
      await page.getByRole("button", { name: "Reject", exact: true }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await dialogSettled(page);
      expect(await seriousViolations(page)).toEqual([]);
    });
    test(`F5 passes accessibility checks in both themes: ${theme}, approved`, async ({
      page,
    }) => {
      const choices = replyVariant("regulatorDeskSent");
      await openFrame(page, REPLY, { theme, choices });
      await bannerSays(page, "Approved by you and sent at", "08:14");
      await themed(page, theme);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
});
// F5's browser tests (F5 §13): the measured regions, the test widths and 320, the keyboard, and axe in both themes.

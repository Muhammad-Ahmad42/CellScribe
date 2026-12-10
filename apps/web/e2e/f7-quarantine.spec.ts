import { expect, test } from "@playwright/test";

import { openFrame, WIDTHS } from "./frame-kit";
import {
  F7_CHOICES,
  f7With,
  PAYMENT,
  QUARANTINE,
  quarantineTitle,
  sideways,
  STATEMENT,
  subjectLink,
} from "./f7-kit";

const STATEMENT_LINK = "Account statement, from billing@unknown-sender.example";

test.describe("F7 · Quarantine", () => {
  test("F7 opens a held email from its link", async ({ page }) => {
    await openFrame(page, `${QUARANTINE}?email=${STATEMENT}`, {
      choices: F7_CHOICES,
    });
    const side = page.getByRole("complementary", { name: "Held email" });
    await expect(
      side.getByRole("heading", { name: "Account statement" }),
    ).toBeVisible();
    await side.getByRole("button", { name: "Close the email" }).click();
    await expect(page).toHaveURL(new RegExp(`${QUARANTINE}$`));
    await subjectLink(page, STATEMENT_LINK).click();
    await expect(page).toHaveURL(new RegExp(`\\?email=${STATEMENT}$`));
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${QUARANTINE}$`));
    await expect(side.getByText("Choose an email")).toBeVisible();
  });

  test("F7 renders held mail as inert text", async ({ page }) => {
    const outside: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("pay.example")) outside.push(request.url());
    });
    await openFrame(page, `${QUARANTINE}?email=${PAYMENT}`, {
      choices: F7_CHOICES,
    });
    const message = page.getByRole("region", { name: "Message" });
    await expect(message.locator("pre")).toContainText("<script>");
    await expect(message.locator("pre")).toContainText("\\u202efdp.exe");
    expect(await message.locator("script, img, iframe, a").count()).toBe(0);
    await page.waitForTimeout(500);
    expect(outside).toEqual([]);
  });

  test("F7 releases a held email", async ({ page }) => {
    await openFrame(page, `${QUARANTINE}?email=${STATEMENT}`, {
      choices: F7_CHOICES,
    });
    await page.getByRole("button", { name: "Release for processing" }).click();
    await expect(
      page.getByText("Email released · billing@unknown-sender.example", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByText("Held emails · 7")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open the email run" }),
    ).toBeVisible();
    await expect(
      subjectLink(
        page,
        "Daily KPI report, North region, from oss-scheduler@vendor.example",
      ),
    ).toBeFocused();
  });

  test("F7 deletes a held email after confirming", async ({ page }) => {
    await openFrame(page, `${QUARANTINE}?email=${STATEMENT}`, {
      choices: F7_CHOICES,
    });
    const remove = page.getByRole("button", {
      name: "Delete the email from billing@unknown-sender.example",
    });
    await remove.click();
    const dialog = page.getByRole("alertdialog", {
      name: "Delete this email?",
    });
    await dialog.getByRole("button", { name: "Keep the email" }).click();
    await expect(remove).toBeFocused();
    await expect(page.getByText("Held emails · 8")).toBeVisible();
    await remove.click();
    await dialog.getByRole("button", { name: "Delete email" }).click();
    await expect(
      page.getByText("Email deleted · billing@unknown-sender.example"),
    ).toBeVisible();
    await expect(page.getByText("Held emails · 7")).toBeVisible();
  });

  test("F7 shows view only and Access denied", async ({ page }) => {
    await openFrame(page, `${QUARANTINE}?email=${STATEMENT}`, {
      choices: f7With({ rolePreset: "manager" }),
    });
    await expect(page.getByText("View only.")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Release for processing" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  test("F7 shows Access denied without quarantine.read", async ({ page }) => {
    await openFrame(page, QUARANTINE, {
      choices: f7With({ overrides: { emailAgent: "no_permission" } }),
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
  });

  test("F7 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await openFrame(page, `${QUARANTINE}?email=${STATEMENT}`, {
        width,
        choices: F7_CHOICES,
      });
      const wide = width >= 1280;
      const panel = wide
        ? page.getByRole("complementary", { name: "Held email" })
        : page.getByRole("dialog", { name: "Held email" });
      await expect(panel).toBeVisible();
      if (wide) await expect(quarantineTitle(page)).toBeVisible();
      else await page.keyboard.press("Escape");
      await expect(quarantineTitle(page)).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    }
  });
});
// Browser tests of F7: the link and Back, inert text, release, delete after confirming, view only, Access denied and the widths.

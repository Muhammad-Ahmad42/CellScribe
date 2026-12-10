import { expect, test } from "@playwright/test";

import {
  f6With,
  F6_CHOICES,
  REPLIES,
  repliesTitle,
  SOUTH_EMAIL,
  SOUTH_REPLY,
  sideways,
  subjectLink,
} from "./f6-kit";
import { openFrame, WIDTHS } from "./frame-kit";

const SOUTH = "Re: South region analysis request";

test.describe("F6 · Sent replies", () => {
  test("F6 keeps its filters in the URL", async ({ page }) => {
    await openFrame(page, REPLIES, { choices: F6_CHOICES });
    await expect(subjectLink(page, SOUTH)).toBeVisible();
    await page.getByRole("button", { name: "After approval" }).click();
    await expect(page).toHaveURL(/\?release=after_approval$/);
    await page.getByRole("button", { name: "Complaint" }).click();
    await expect(page).toHaveURL(/release=after_approval&kind=complaint_reply/);
    await page.getByRole("button", { name: "Previous day" }).click();
    await expect(page).toHaveURL(/day=2026-11-17/);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "After approval" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("button", { name: "Complaint" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Clear the filters" }).click();
    await expect(page).toHaveURL(new RegExp(`${REPLIES}$`));
    await expect(subjectLink(page, SOUTH)).toBeVisible();
  });

  test("F6 opens a reply and its email run", async ({ page }) => {
    await openFrame(page, REPLIES, { choices: F6_CHOICES });
    await subjectLink(page, SOUTH).click();
    await page.waitForURL(`**${REPLIES}/${SOUTH_REPLY}?from=sent-replies`);
    await openFrame(page, REPLIES, { choices: F6_CHOICES });
    await subjectLink(page, `Email run for ${SOUTH}`).click();
    await page.waitForURL(`**/email-agent/emails/${SOUTH_EMAIL}`);
  });

  test("F6 exports the filtered list as CSV", async ({ page }) => {
    await openFrame(page, `${REPLIES}?release=on_its_own`, {
      choices: F6_CHOICES,
    });
    await expect(repliesTitle(page)).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export the list" }).click();
    expect((await download).suggestedFilename()).toBe(
      "sent-replies-2026-11-18.csv",
    );
    await expect(page.getByText(/Export ready · \d+ replies/)).toBeVisible();
  });

  test("F6 handles a failed export", async ({ page }) => {
    const choices = f6With({ variants: { emailAgent: "sentExportFails" } });
    await openFrame(page, REPLIES, { choices });
    await page.getByRole("button", { name: "Export the list" }).click();
    await expect(
      page.getByText(/Couldn't export the replies\./).filter({ visible: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(subjectLink(page, SOUTH)).toBeVisible();
  });

  test("F6 shows Access denied without replies.read", async ({ page }) => {
    const choices = f6With({ overrides: { emailAgent: "no_permission" } });
    await openFrame(page, REPLIES, { choices });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(page.getByRole("region", { name: "Replies" })).toHaveCount(0);
  });

  test("F6 shows a care agent only their complaints' replies", async ({
    page,
  }) => {
    await openFrame(page, REPLIES, {
      choices: f6With({ rolePreset: "care_agent" }),
    });
    await expect(
      subjectLink(page, "Re: Fwd: Calls drop in the evening"),
    ).toBeVisible();
    await expect(page.getByText(SOUTH)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Complaint" })).toHaveCount(
      0,
    );
  });

  test("F6 explains Email run for a role that cannot open runs", async ({
    page,
  }) => {
    await openFrame(page, REPLIES, {
      choices: f6With({ rolePreset: "care_agent" }),
    });
    const run = page
      .getByRole("button", { name: "Email run" })
      .filter({ visible: true })
      .first();
    await expect(run).toHaveAttribute("aria-disabled", "true");
    await expect(run).toHaveAccessibleDescription(
      "Your role can't open email runs.",
    );
  });

  test("F6 shows rows as cards on a phone", async ({ page }) => {
    await openFrame(page, REPLIES, { width: 390, choices: F6_CHOICES });
    await expect(subjectLink(page, SOUTH)).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
    const card = page
      .getByRole("region", { name: "Replies" })
      .getByRole("listitem")
      .filter({ hasText: SOUTH });
    await expect(card).toContainText("Approved and sent");
    await expect(card).toContainText("Approved by You");
    expect(await sideways(page)).toBeLessThanOrEqual(0);
  });

  test("F6 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await openFrame(page, REPLIES, { width, choices: F6_CHOICES });
      await expect(repliesTitle(page)).toBeVisible();
      await expect(subjectLink(page, SOUTH)).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    }
  });
});
// Browser tests of F6: filters in the address, opening a reply and its run, export, access, the care agent, phone cards and widths.

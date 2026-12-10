import { expect, type Locator, type Page } from "@playwright/test";

import { F5_CHOICES } from "./approvals-kit";

export const TITLE = "Send this reply outside the company?";
export const TO = "quality.desk@regulator.example";
export const SEND = `Approve and send the reply to ${TO}`;

export const withSend = (approvalReasons: string) => ({
  ...F5_CHOICES,
  variants: { ...F5_CHOICES.variants, approvalReasons },
});

export const sendDialog = (page: Page) =>
  page.getByRole("dialog", { name: TITLE });

export const sendButton = (page: Page) =>
  sendDialog(page).getByRole("button", { name: SEND });

export async function openSend(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Approve and send" }).click();
  const dialog = sendDialog(page);
  await expect(dialog).toBeVisible();
  await expect(sendButton(page)).not.toHaveAttribute("aria-disabled", "true");
  return dialog;
}

export async function confirmSend(page: Page) {
  await sendButton(page).click();
  await expect(sendDialog(page)).toHaveCount(0);
}
// What O6's browser tests share: the dialog's names, F5's choices with a variant for the read, and the press that opens or confirms it.

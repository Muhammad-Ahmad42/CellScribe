import { expect, test } from "@playwright/test";

import {
  banner,
  bannerSays,
  F5_CHOICES,
  items,
  REPLY,
  replyVariant,
} from "./approvals-kit";
import { NORTH, openFrame } from "./frame-kit";
import { openSend, SEND, sendButton, sendDialog, withSend } from "./o6-kit";

const RUN = `/w/${NORTH}/email-agent/emails/019a8d10-2c3d-7e4f-8a5b-6c7d8e9f0a12`;
const LIST = `/w/${NORTH}/approvals`;
const CARD = "Approve and send the external reply to regulator desk";
const APPROVE = "Approve and send";

test.describe("O6 · Confirm external send, from each opener", () => {
  test("O6 confirms an external send from F5 and hands it the result", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    await openSend(page);
    await expect(banner(page)).not.toContainText("Approved by you");
    await sendButton(page).click();
    await bannerSays(page, "Approved by you and sent at", "08:40");
    await expect(page.locator(":focus")).toContainText(
      "Approved by you and sent at",
    );
  });

  test("O6 confirms an external send from E7 and hands it the result", async ({
    page,
  }) => {
    await openFrame(page, LIST, { choices: F5_CHOICES });
    await expect(items(page)).toHaveCount(3);
    await page.getByRole("button", { name: CARD }).click();
    await expect(sendButton(page)).not.toHaveAttribute("aria-disabled", "true");
    await sendButton(page).click();
    await expect(sendDialog(page)).toHaveCount(0);
    await expect(items(page)).toHaveCount(2);
    const toast = page.locator("[role=status][data-state=open]").filter({
      hasText: "External reply approved · regulator desk",
    });
    await expect(toast).toBeVisible();
    await expect(
      toast.getByRole("button", { name: "View reply" }),
    ).toBeVisible();
  });

  test("O6 confirms an external send from F3 and hands it the result", async ({
    page,
  }) => {
    await openFrame(page, RUN, { choices: F5_CHOICES });
    await page
      .getByRole("button", { name: /^Approve and send the reply/ })
      .click();
    await expect(sendButton(page)).not.toHaveAttribute("aria-disabled", "true");
    await sendButton(page).click();
    await expect(sendDialog(page)).toHaveCount(0);
    await expect(page.getByText(/Approved by you/).first()).toBeVisible();
  });
});

test.describe("O6 · Confirm external send", () => {
  test("O6 closes without sending: Back to edit opens the editor", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    const dialog = await openSend(page);
    await dialog.getByRole("button", { name: "Back to edit" }).click();
    await expect(sendDialog(page)).toHaveCount(0);
    await expect(
      page.getByRole("textbox", { name: "Reply text" }),
    ).toBeFocused();
    await expect(banner(page)).not.toContainText("Approved by you");
  });

  for (const close of ["Close", "Escape", "scrim"]) {
    test(`O6 closes without sending: ${close} returns focus to the button`, async ({
      page,
    }) => {
      await openFrame(page, REPLY, { choices: F5_CHOICES });
      const approve = page.getByRole("button", { name: APPROVE });
      const dialog = await openSend(page);
      if (close === "Close")
        await dialog.getByRole("button", { name: "Close" }).click();
      else if (close === "Escape") await page.keyboard.press("Escape");
      else await page.mouse.click(8, 8);
      await expect(sendDialog(page)).toHaveCount(0);
      await expect(approve).toBeFocused();
      await expect(banner(page)).not.toContainText("Approved by you");
    });
  }

  test("O6 works by keyboard: focus starts on the choice that sends nothing", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    const dialog = await openSend(page);
    const back = dialog.getByRole("button", { name: "Back to edit" });
    await expect(back).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: SEND })).toBeFocused();
    const reached = new Set<string>();
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press("Tab");
      reached.add(
        await page.evaluate(
          () => document.activeElement?.textContent?.trim() ?? "",
        ),
      );
    }
    expect(reached).toContain("Back to edit");
    expect(
      await dialog.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(sendDialog(page)).toHaveCount(0);
  });

  test("O6 handles a failed send: a time-out keeps it open and says nothing was sent", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: replyVariant("decisionTimeout") });
    const dialog = await openSend(page);
    await sendButton(page).click();
    await expect(dialog.getByText("Couldn't approve the reply.")).toBeVisible();
    await expect(dialog).toContainText("Nothing was sent.");
    await expect(banner(page)).not.toContainText("Approved by you");
  });

  test("O6 handles a failed send: already decided closes it with the opener's toast", async ({
    page,
  }) => {
    await openFrame(page, REPLY, {
      choices: replyVariant("decisionAlreadyDecided"),
    });
    await openSend(page);
    await sendButton(page).click();
    await expect(sendDialog(page)).toHaveCount(0);
    await expect(
      page.getByText(
        "Someone already decided this reply. It now shows the latest state.",
        { exact: true },
      ),
    ).toBeVisible();
  });

  test("O6 handles a failed send: a changed message is read again and says so", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: replyVariant("contentChanged") });
    const dialog = await openSend(page);
    await sendButton(page).click();
    await expect(
      dialog.getByText("This reply changed since you opened it."),
    ).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test("O6 refuses a message with a figure held back", async ({ page }) => {
    await openFrame(page, REPLY, { choices: withSend("outgoingFigureHeld") });
    await page.getByRole("button", { name: APPROVE }).click();
    const send = sendButton(page);
    await expect(
      sendDialog(page).getByText("5 of 6 figures match the data"),
    ).toBeVisible();
    await expect(send).toHaveAttribute("aria-disabled", "true");
    await expect(send).toHaveAccessibleDescription(
      "A figure doesn't match its source rows.",
    );
    await send.click({ force: true });
    await expect(sendDialog(page)).toBeVisible();
  });

  test("O6 says it is loading", async ({ page }) => {
    await openFrame(page, REPLY, {
      choices: { ...F5_CHOICES, overrides: { approvalReasons: "slow" } },
    });
    await page.getByRole("button", { name: APPROVE }).click();
    const dialog = sendDialog(page);
    await expect(dialog.locator('[aria-busy="true"]')).toBeVisible();
    await expect(dialog.getByRole("button", { name: APPROVE })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await expect(dialog.getByRole("button", { name: SEND })).toBeVisible({
      timeout: 6000,
    });
  });

  test("O6 says it could not load the message, and offers Retry", async ({
    page,
  }) => {
    await openFrame(page, REPLY, {
      choices: {
        ...withSend("timeout"),
        overrides: { approvalReasons: "error" },
      },
    });
    await page.getByRole("button", { name: APPROVE }).click();
    const dialog = sendDialog(page);
    await expect(dialog.getByText("Couldn't load the message")).toBeVisible();
    await expect(dialog).toContainText("Nothing was sent.");
    await expect(dialog.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});
// O6's browser flows (O6 AC2, AC5, AC6, AC7, AC8, AC11): each opener, its result, closing, the keyboard, failed sends and held figures.

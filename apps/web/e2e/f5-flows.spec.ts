import { expect, test } from "@playwright/test";

import {
  bannerSays,
  F5_CHOICES,
  items,
  openFromRail,
  REPLY,
  replyTitle,
} from "./approvals-kit";
import { approvalsLink, mainNav, NORTH, openFrame } from "./frame-kit";
import { confirmSend, openSend, sendButton } from "./o6-kit";

test.describe("F5 · Reply review, flows", () => {
  test("F5 approves and sends a reply through O6, the rail, E7 and D1 changing with it", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
    await openSend(page);
    await confirmSend(page);
    await bannerSays(page, "Approved by you and sent at", "08:40");
    await expect(
      page.getByRole("button", { name: "Approve and send" }),
    ).toHaveCount(0);
    await expect(page.locator(":focus")).toContainText(
      "Approved by you and sent at",
    );
    await expect(approvalsLink(page, ", 2 waiting for you")).toBeVisible();
    await approvalsLink(page, ", 2 waiting for you").click();
    await expect(items(page)).toHaveCount(2);
    await expect(
      page.getByRole("tab", { name: /^Waiting for you,\s?2$/ }),
    ).toBeVisible();
    await page.getByRole("tab", { name: /^Decided today,\s?5$/ }).click();
    await expect(
      page
        .getByRole("row", { name: /External reply · regulator desk/ })
        .getByText("Approved and sent"),
    ).toBeVisible();
    await openFromRail(page, "Home");
    const card = page.getByRole("region", { name: /^Waiting for you/ });
    await expect(card.getByText("Waiting for you, 2 items")).toBeAttached();
    await expect(card).not.toContainText("regulator desk");
  });

  test("F5 shows the reply decided when E7 decided it, opened from its crumb and back", async ({
    page,
  }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    await expect(replyTitle(page)).toBeVisible();
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Approvals" })
      .click();
    await page
      .getByRole("button", {
        name: "Approve and send the external reply to regulator desk",
      })
      .click();
    await expect(sendButton(page)).not.toHaveAttribute("aria-disabled", "true");
    await confirmSend(page);
    await page.getByRole("tab", { name: /^Decided today,\s?5$/ }).click();
    await page.goBack();
    await expect(replyTitle(page)).toBeVisible();
    await bannerSays(page, "Approved by you and sent at", "08:40");
  });

  test("F5 rejects a reply through O7", async ({ page }) => {
    await openFrame(page, REPLY, { choices: F5_CHOICES });
    const reject = page.getByRole("button", { name: "Reject", exact: true });
    await reject.click();
    const dialog = page.getByRole("dialog", { name: "Reject the reply" });
    await expect(dialog).toContainText(
      "Nothing is sent. The regulator desk email goes back to the queue with your reason.",
    );
    await page.keyboard.press("Escape");
    await expect(reject).toBeFocused();
    await reject.click();
    await dialog
      .getByRole("radio", { name: "Needs a person to answer" })
      .click();
    await dialog.getByRole("button", { name: "Reject reply" }).click();
    await bannerSays(page, "Rejected by you at", "08:40");
    await expect(page.locator(":focus")).toContainText("Rejected by you at");
    const release = page.getByRole("region", { name: "Release" });
    await expect(release).toContainText("Rejected by you");
    await expect(release).toContainText("Not sent");
  });

  test("F5 shows its breadcrumbs and marks Email agent", async ({ page }) => {
    await openFrame(page, `${REPLY}?from=sent-replies`, {
      choices: F5_CHOICES,
    });
    await expect(replyTitle(page)).toBeVisible();
    await expect(
      mainNav(page).getByRole("link", { name: /^Email agent/ }),
    ).toHaveAttribute("aria-current", /page|true/);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("link")).toHaveText([
      "Email agent",
      "Sent replies",
    ]);
    await crumbs.getByRole("link", { name: "Sent replies" }).click();
    await expect(page).toHaveURL(`/w/${NORTH}/email-agent/replies`);
    await page.goBack();
    await page.getByRole("link", { name: "Open the email run" }).click();
    await expect(page).toHaveURL(
      `/w/${NORTH}/email-agent/emails/019a8d10-2c3d-7e4f-8a5b-6c7d8e9f0a12`,
    );
  });

  test("F5 gives a disabled action's reason to the keyboard, at 1440 by 900", async ({
    page,
  }) => {
    const choices = { ...F5_CHOICES, rolePreset: "reviewer" };
    await openFrame(page, REPLY, { choices });
    await expect(replyTitle(page)).toBeVisible();
    const approve = page.getByRole("button", { name: "Approve and send" });
    await expect(approve).toHaveAccessibleDescription(
      "Needs the Manager role.",
    );
    await page.getByRole("button", { name: "Edit" }).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(approve).toBeFocused();
    await expect(page.getByRole("tooltip")).toHaveText(
      "Needs the Manager role.",
    );
  });
});
// F5's browser flows (F5 §13): approve with the rail, E7 and D1, E7's decision seen here, reject, crumbs, the run and a disabled reason.

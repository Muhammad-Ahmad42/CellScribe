import { expect, test } from "@playwright/test";

import { WIDTHS } from "./frame-kit";
import {
  dialogOf,
  fillFirst,
  inviteButton,
  openDialog,
  openInvitations,
  sideways,
  variant,
} from "./b6-kit";

test.describe("O12 · Invite people", () => {
  test("O12 sends and the opener shows the new invitations", async ({
    page,
  }) => {
    await openInvitations(page);
    await openDialog(page);
    await dialogOf(page)
      .getByRole("checkbox", { name: "South region" })
      .check();
    await fillFirst(page, "zara.example@example.com", "Viewer");
    const send = dialogOf(page).getByRole("button", {
      name: "Send 2 invitations",
    });
    await send.click();
    await expect(dialogOf(page)).toBeHidden();
    await expect(page.getByText("2 invitations sent").first()).toBeVisible();
    await expect(
      page.getByRole("row", { name: /zara\.example@example\.com/ }),
    ).toHaveCount(1);
  });

  test("O12 keeps its draft when it is closed", async ({ page }) => {
    await openInvitations(page);
    await openDialog(page);
    const email = dialogOf(page).getByRole("textbox", { name: "Work email" });
    await email.fill("draft.person@example.com");
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toBeHidden();
    await expect(inviteButton(page)).toBeFocused();
    await openDialog(page);
    await expect(
      dialogOf(page).getByRole("textbox", { name: "Work email" }),
    ).toHaveValue("draft.person@example.com");
  });

  test("O12 shows the API's check on its row and keeps the input", async ({
    page,
  }) => {
    await openInvitations(page);
    await openDialog(page);
    await fillFirst(page, "sara.nasser@example.com", "Engineer");
    await dialogOf(page)
      .getByRole("button", { name: "Send 1 invitation" })
      .click();
    await expect(
      dialogOf(page).getByText(
        "An invitation to North region is already waiting for this address. Resend it from Users.",
      ),
    ).toBeVisible();
    await expect(
      dialogOf(page).getByRole("textbox", { name: "Work email" }),
    ).toBeFocused();
  });

  test("O12 shows its failure when the send fails", async ({ page }) => {
    await openInvitations(page, { choices: variant("sendError") });
    await openDialog(page);
    await fillFirst(page, "hina.example@example.com", "Engineer");
    await dialogOf(page)
      .getByRole("button", { name: "Send 1 invitation" })
      .click();
    await expect(
      dialogOf(page).getByText(/Nothing was sent, and your list is kept/),
    ).toBeVisible();
  });

  for (const width of WIDTHS) {
    test(`O12 at the test widths: ${width}`, async ({ page }) => {
      await openInvitations(page, { width });
      await openDialog(page);
      const dialog = dialogOf(page);
      const box = await dialog.boundingBox();
      const viewport = page.viewportSize();
      expect(box).not.toBeNull();
      if (box && viewport) {
        if (width < 768) expect(Math.round(box.width)).toBe(width - 40);
        else expect(Math.round(box.width)).toBe(460);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
      }
      expect(await sideways(page)).toBe(0);
      if (width < 768) {
        const cancel = await dialog
          .getByRole("button", { name: "Cancel" })
          .boundingBox();
        const primary = await dialog
          .getByRole("button", { name: /^Send/ })
          .boundingBox();
        expect(cancel && primary && cancel.y < primary.y).toBe(true);
      }
      for (let step = 0; step < 14; step += 1) await page.keyboard.press("Tab");
      const inside = await page.evaluate(
        () => document.activeElement?.closest("[role=dialog]") !== null,
      );
      expect(inside).toBe(true);
    });
  }
});
// O12 in the browser: sending, the kept draft, the API's row check, a failed send, and the dialog at the six widths with focus held.

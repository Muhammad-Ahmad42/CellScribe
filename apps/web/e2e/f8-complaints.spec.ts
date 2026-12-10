import { expect, test } from "@playwright/test";

import { openFrame, WIDTHS } from "./frame-kit";
import {
  COMPLAINTS,
  complaintPath,
  F8_CHOICES,
  HARBOUR,
  listTitle,
  placeTitle,
  sideways,
} from "./f8-kit";

const PLACE = "Harbour Road, Old Town";

test.describe("F8 · Complaints", () => {
  test("F8 opens a complaint from its link, and Back returns to the list", async ({
    page,
  }) => {
    await openFrame(page, COMPLAINTS, { choices: F8_CHOICES });
    await expect(listTitle(page)).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Complaints · 4" }),
    ).toBeVisible();
    await page.getByRole("link", { name: PLACE, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`\\?complaint=${HARBOUR}$`));
    await expect(placeTitle(page, PLACE)).toBeVisible();
    await expect(placeTitle(page, PLACE)).toBeFocused();
    await page.goBack();
    await expect(listTitle(page)).toBeVisible();
    await expect(
      page.getByRole("link", { name: PLACE, exact: true }),
    ).toBeFocused();
    await page.reload();
    await expect(listTitle(page)).toBeVisible();
  });

  test("F8 sends a reply for approval", async ({ page }) => {
    await openFrame(page, complaintPath(HARBOUR), { choices: F8_CHOICES });
    await expect(placeTitle(page, PLACE)).toBeVisible();
    await page.getByRole("button", { name: "Send for approval" }).click();
    await expect(
      page.getByText(`Sent for approval · ${PLACE}`, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("status").filter({
        hasText: "Waiting for Care lead since 08:40",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Send for approval" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  test("F8 edits the reply in F5's editor, and a held figure holds the send", async ({
    page,
  }) => {
    await openFrame(page, complaintPath(HARBOUR), { choices: F8_CHOICES });
    await page.getByRole("button", { name: "Edit" }).click();
    const field = page.getByRole("textbox", { name: "Reply text" });
    await expect(field).toBeFocused();
    await field.fill("Hello. Of the 3 cells serving the area, one is slow.");
    await page.getByRole("button", { name: "Save the reply" }).click();
    await expect(page.getByText("1 figure doesn't match")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Send for approval" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  for (const width of WIDTHS) {
    test(`F8 at the test widths: ${width}`, async ({ page }) => {
      await openFrame(page, COMPLAINTS, { width, choices: F8_CHOICES });
      await expect(listTitle(page)).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.goto(complaintPath(HARBOUR));
      await expect(placeTitle(page, PLACE)).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      const send = page.getByRole("button", { name: "Send for approval" });
      const box = await send.boundingBox();
      if (width < 768) expect(box?.width ?? 0).toBeGreaterThan(width * 0.7);
      else expect(box?.width ?? 0).toBeLessThan(width / 2);
    });
  }
});
// F8's browser tests (F8 §13, criteria 2, 8, 16): open from a link and back, send for approval, the editor, and the six widths.

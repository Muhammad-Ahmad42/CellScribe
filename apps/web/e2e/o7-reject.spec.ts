import { expect, type Locator, test } from "@playwright/test";

import { maxBlurStack, seriousViolations, WIDTHS } from "./frame-kit";
import {
  noSideways,
  noteButton,
  noteCard,
  openIssue,
  openQueue,
  openReject,
  settled,
} from "./worklist-kit";

const OVER_D4 = { width: 1440, height: 1734 };
const OVER_E7 = { width: 1440, height: 1040 };
const HELD = { delay: 60 };
const CHUNK_DELAY = 300;
const PHONE = 390;
const NOTE = "the note on NR_0412_2";

async function place(dialog: Locator) {
  const box = await dialog.boundingBox();
  if (!box) throw new Error("the dialog has no box");
  return [box.x, box.y, box.width, box.height].map(Math.round);
}

test("O7 places its dialog as measured over D4", async ({ page }) => {
  await openIssue(page);
  await page.setViewportSize(OVER_D4);
  const dialog = await openReject(page);
  expect(await place(dialog)).toEqual([490, 657, 460, 420]);
});

test("O7 places its dialog as measured over E7", async ({ page, channel }) => {
  test.skip(channel === "chrome", "system Chrome wraps the line in two rows");
  await openQueue(page);
  await page.setViewportSize(OVER_E7);
  await page.getByRole("button", { name: `Reject ${NOTE}` }).click();
  const dialog = page.getByRole("dialog", { name: `Reject ${NOTE}` });
  await expect(dialog.getByRole("radio")).toHaveCount(5);
  await settled(dialog);
  expect(await place(dialog)).toEqual([490, 320, 460, 400]);
});

test("O7 opened cold on E7 puts the first focus on the first chip", async ({
  page,
}) => {
  await page.route(/\/_next\/static\/chunks\//, async (route) => {
    if (slow) await new Promise((done) => setTimeout(done, CHUNK_DELAY));
    await route.continue();
  });
  let slow = false;
  await openQueue(page);
  slow = true;
  await page.getByRole("button", { name: `Reject ${NOTE}` }).click();
  const dialog = page.getByRole("dialog", { name: `Reject ${NOTE}` });
  const reasons = dialog.getByRole("radio");
  await expect(reasons).toHaveCount(5);
  await expect(reasons.first()).toBeFocused();
  await expect(reasons.first()).not.toBeChecked();
  await expect(dialog.getByRole("textbox")).not.toBeFocused();
});

test("O7 over D4 keeps at most two blurred layers", async ({ page }) => {
  await openIssue(page);
  await openReject(page);
  expect(await maxBlurStack(page)).toBeLessThanOrEqual(2);
});

test("O7 hands D4 its result: the decided state, with the focus on its line", async ({
  page,
}) => {
  await openIssue(page);
  const dialog = await openReject(page);
  await dialog.getByRole("radio", { name: "Not a real issue" }).click();
  await dialog.getByRole("button", { name: "Reject note" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    noteCard(page).getByText("Rejected by you at 08:40 · not a real issue."),
  ).toBeFocused();
  await expect(noteButton(page, "Reject")).toHaveCount(0);
});

test("O7 works by keyboard from D4", async ({ page }) => {
  await openIssue(page);
  await noteButton(page, "Reject").focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Reject the note" });
  const reasons = dialog.getByRole("radio");
  await expect(reasons).toHaveCount(5);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(reasons.first()).toBeFocused();
  await expect(reasons.first()).not.toBeChecked();
  await page.keyboard.press("ArrowRight", HELD);
  await expect(reasons.nth(1)).toBeFocused();
  await expect(reasons.nth(1)).toBeChecked();
  await page.keyboard.press("ArrowRight", HELD);
  await expect(reasons.nth(2)).toBeChecked();
  await expect(reasons.nth(1)).not.toBeChecked();
  await page.keyboard.press("Tab");
  const field = dialog.getByRole("textbox");
  await expect(field).toBeFocused();
  await page.keyboard.type("Checked overnight");
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Reject note" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(noteButton(page, "Reject")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(reasons.nth(2)).toBeChecked();
  await expect(reasons.nth(2)).toBeFocused();
  await expect(field).toHaveValue("Checked overnight");
});

test("O7's Cancel keeps the draft and returns the focus to Reject", async ({
  page,
}) => {
  await openIssue(page);
  const dialog = await openReject(page);
  await dialog.getByRole("radio", { name: "Not enough evidence" }).click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(noteButton(page, "Reject")).toBeFocused();
  await openReject(page);
  await expect(
    dialog.getByRole("radio", { name: "Not enough evidence" }),
  ).toBeChecked();
});

for (const width of WIDTHS) {
  test(`O7 at the test widths over D4, ${width}`, async ({ page }) => {
    await openIssue(page, { width });
    const dialog = await openReject(page);
    const box = await dialog.boundingBox();
    const phone = width === PHONE;
    expect(Math.round(box?.width ?? 0)).toBe(phone ? 350 : 460);
    expect(Math.round(box?.x ?? 0)).toBe(
      phone ? 20 : Math.round((width - 460) / 2),
    );
    const cancel = await dialog
      .getByRole("button", { name: "Cancel" })
      .boundingBox();
    const submit = await dialog
      .getByRole("button", { name: "Reject note" })
      .boundingBox();
    if (phone) {
      expect(cancel?.width).toBe(submit?.width);
      expect(submit?.y ?? 0).toBeGreaterThan(cancel?.y ?? 0);
    } else {
      expect(submit?.y).toBe(cancel?.y);
      expect(submit?.x ?? 0).toBeGreaterThan(cancel?.x ?? 0);
    }
    await noSideways(page);
  });
}

for (const theme of ["dark", "light"]) {
  for (const width of WIDTHS) {
    test(`O7 passes accessibility checks in both themes over D4, with an error, ${theme} at ${width}`, async ({
      page,
    }) => {
      await openIssue(page, { theme, width });
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        new RegExp(theme),
      );
      const dialog = await openReject(page);
      expect(await seriousViolations(page)).toEqual([]);
      await dialog.getByRole("button", { name: "Reject note" }).click();
      await expect(dialog.getByText("Choose a reason.")).toBeVisible();
      await settled(dialog);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
}
// Browser tests of O7 over D4 (O7 §13): its place, its result, the keyboard, the kept draft, the test widths, and axe with an error.

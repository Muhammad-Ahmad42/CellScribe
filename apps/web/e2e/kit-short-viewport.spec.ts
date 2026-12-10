import { expect, type Locator, type Page, test } from "@playwright/test";

import { openIssue, openReject } from "./worklist-kit";

const SIZES = [
  { width: 640, height: 400 },
  { width: 390, height: 480 },
  { width: 320, height: 256 },
  { width: 900, height: 400 },
];
const EDGE = 20;

async function inView(page: Page, part: Locator) {
  const box = await part.boundingBox();
  const size = page.viewportSize();
  if (!box || !size) throw new Error("the part is not drawn");
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(size.height);
  return box;
}

async function pressable(page: Page, part: Locator) {
  const { x, y, width, height } = await inView(page, part);
  const onTop = await part.evaluate(
    (element, [left, top]) =>
      element.contains(document.elementFromPoint(left ?? 0, top ?? 0)),
    [x + width / 2, y + height / 2],
  );
  expect(onTop).toBe(true);
}

for (const { width, height } of SIZES) {
  test(`2.3 kit: the dialog fits a short viewport and every part is reachable, O7 at ${width} by ${height}`, async ({
    page,
  }) => {
    await openIssue(page);
    const dialog = await openReject(page);
    await page.setViewportSize({ width, height });
    const box = await inView(page, dialog);
    expect(Math.round(box.height)).toBeLessThanOrEqual(height - 2 * EDGE);
    const parts = [
      ...(await dialog.getByRole("radio").all()),
      dialog.getByRole("textbox"),
      dialog.getByRole("button", { name: "Cancel" }),
      dialog.getByRole("button", { name: "Reject note" }),
    ];
    for (const part of parts) {
      await part.scrollIntoViewIfNeeded();
      await pressable(page, part);
    }
  });

  test(`2.3 kit: the keyboard brings the danger button into view, O7 at ${width} by ${height}`, async ({
    page,
  }) => {
    await openIssue(page);
    const dialog = await openReject(page);
    await page.setViewportSize({ width, height });
    await dialog.getByRole("textbox").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const submit = dialog.getByRole("button", { name: "Reject note" });
    await expect(submit).toBeFocused();
    await pressable(page, submit);
  });
}

test("2.3 kit: a short viewport keeps the actions in view beside a scrolling body, from 768", async ({
  page,
}) => {
  await openIssue(page);
  const dialog = await openReject(page);
  await page.setViewportSize({ width: 900, height: 400 });
  await pressable(page, dialog.getByRole("button", { name: "Cancel" }));
  await pressable(page, dialog.getByRole("button", { name: "Reject note" }));
});

test("2.5 kit: a Select's last option stays reachable in a short viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 160 });
  await page.goto("/gallery/inputs");
  await page.waitForLoadState("networkidle");
  const trigger = page.getByRole("combobox").first();
  await trigger.scrollIntoViewIfNeeded();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const list = page.getByRole("listbox").last();
  await expect(list).toBeVisible();
  await page.keyboard.press("End");
  const last = list.getByRole("option").last();
  await expect(last).toBeFocused();
  await inView(page, list);
  await pressable(page, last);
});
// Browser tests of the kit in short viewports: O7's dialog fits and every part is reachable, and so is a Select's last option.

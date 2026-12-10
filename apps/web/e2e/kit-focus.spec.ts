import { expect, type Locator, type Page, test } from "@playwright/test";

import { E7_CHOICES, F5_CHOICES, REPLY } from "./approvals-kit";
import { APPROVALS, openFrame } from "./frame-kit";
import { openHome, openIssue, openResults, settled } from "./worklist-kit";

const CLIPS = ["auto", "scroll", "hidden", "clip"];

const clippedSides = (part: Locator) =>
  part.evaluate((element, clips) => {
    const style = getComputedStyle(element);
    const reach =
      parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    const own = element.getBoundingClientRect();
    const ring = {
      top: own.top - reach,
      left: own.left - reach,
      bottom: own.bottom + reach,
      right: own.right + reach,
    };
    const sides: string[] = [];
    for (let up = element.parentElement; up; up = up.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(up);
      if (up === document.body || up === document.documentElement) break;
      if (!clips.includes(overflowX) && !clips.includes(overflowY)) continue;
      const box = up.getBoundingClientRect();
      const left = box.left + up.clientLeft;
      const top = box.top + up.clientTop;
      if (ring.top < top - 0.5) sides.push("top");
      if (ring.left < left - 0.5) sides.push("left");
      if (ring.bottom > top + up.clientHeight + 0.5) sides.push("bottom");
      if (ring.right > left + up.clientWidth + 0.5) sides.push("right");
    }
    return style.outlineStyle === "none" ? ["no ring"] : sides;
  }, CLIPS);

async function tabTo(page: Page, part: Locator) {
  for (let presses = 0; presses < 80; presses += 1) {
    await page.keyboard.press("Tab");
    if (await part.evaluate((element) => element === document.activeElement)) {
      return;
    }
  }
  throw new Error("the keyboard never reached the part");
}

test("2.3 kit: a Table frame's ring shows on four sides, D1 at 1440", async ({
  page,
}) => {
  await openHome(page);
  const frame = page.getByRole("region", { name: "Top issues table" });
  await tabTo(page, frame);
  expect(await clippedSides(frame)).toEqual([]);
});

test("2.3 kit: a Table frame's ring shows on four sides, E6 at 1280", async ({
  page,
}) => {
  await openResults(page, { width: 1280 });
  const frame = page.locator("main [role=region][tabindex='0']").first();
  await tabTo(page, frame);
  expect(await clippedSides(frame)).toEqual([]);
});

test("2.3 kit: a compact row's action shows its ring on four sides, E6", async ({
  page,
}) => {
  await openResults(page);
  const action = page
    .locator("table[data-density=compact] tbody tr:last-child a")
    .first();
  await tabTo(page, action);
  expect(await clippedSides(action)).toEqual([]);
});

test("2.3 kit: a tab in a scrolling list shows its ring on four sides, E7 at 390", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { width: 390, choices: E7_CHOICES });
  const tab = page.getByRole("tab", { selected: true });
  await tabTo(page, tab);
  expect(await clippedSides(tab)).toEqual([]);
});

test("2.3 kit: a Table frame is a tab stop only while it overflows, E6", async ({
  page,
}) => {
  await openResults(page);
  const stops = page.locator("main [role=region][tabindex='0']");
  await expect(stops).toHaveCount(0);
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(stops.first()).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(stops).toHaveCount(0);
});

test("2.3 kit: a disabled action says why to the keyboard and to screen readers, F5 at 1440 by 900", async ({
  page,
}) => {
  const choices = { ...F5_CHOICES, rolePreset: "viewer" };
  await openFrame(page, REPLY, { choices });
  const approve = page.getByRole("button", { name: "Approve and send" });
  await expect(approve).toHaveAttribute("aria-disabled", "true");
  const reason = await approve.evaluate((button) => {
    const id = button.getAttribute("aria-describedby") ?? "";
    return document.getElementById(id)?.textContent ?? "";
  });
  expect(reason).not.toBe("");
  await expect(approve).toHaveAccessibleDescription(reason);
  await tabTo(page, approve);
  const tip = page.getByRole("tooltip");
  await expect(tip).toBeVisible();
  await page.mouse.wheel(0, 40);
  await expect(tip).toBeVisible();
  await expect(tip).toContainText(reason);
  await expect(approve).toHaveAccessibleDescription(reason);
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
  await expect(approve).toHaveAccessibleDescription(reason);
});

test("2.3 kit: the trend chart under 768 keeps its height and its label size, D4 at 390", async ({
  page,
}) => {
  await openIssue(page, { width: 390 });
  const chart = page.getByRole("img", { name: /^Daily / });
  await chart.scrollIntoViewIfNeeded();
  await settled(chart);
  const box = await chart.boundingBox();
  expect(Math.round(box?.height ?? 0)).toBe(196);
  const labels = chart.locator("text");
  const sizes = await labels.evaluateAll((texts) =>
    texts.map((text) => Math.round(text.getBoundingClientRect().height)),
  );
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
  await expect(chart).toContainText("4 Nov");
  await expect(chart).toContainText("17 Nov");
  await expect(chart).not.toContainText("10 Nov");
  const end = (box?.x ?? 0) + (box?.width ?? 0);
  const ends = await labels.evaluateAll((texts) =>
    texts.map((text) => text.getBoundingClientRect().right),
  );
  expect(Math.max(...ends)).toBeLessThanOrEqual(end + 1);
});
// Browser tests of the kit: focus rings nothing clips, tab stops that scroll, a disabled action's reason, and the narrow trend chart.

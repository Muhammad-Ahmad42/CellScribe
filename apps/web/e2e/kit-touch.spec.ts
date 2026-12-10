import { expect, type Locator, test } from "@playwright/test";

import { E7_CHOICES, F5_CHOICES, REPLY } from "./approvals-kit";
import { APPROVALS, openFrame } from "./frame-kit";
import { openIssue, openReject, openResults } from "./worklist-kit";

test.use({ hasTouch: true, isMobile: true });

const TARGET = 44;
const PHONE = 390;

async function hitArea(part: Locator) {
  return part.evaluate((element) => {
    element.scrollIntoView({ block: "center", inline: "center" });
    const box = element.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = (dx: number, dy: number) => {
      let steps = 0;
      while (steps < 60) {
        const next = steps + 1;
        const at = document.elementFromPoint(x + dx * next, y + dy * next);
        if (!at || !element.contains(at)) break;
        steps = next;
      }
      return steps;
    };
    return {
      width: reach(-1, 0) + reach(1, 0) + 1,
      height: reach(0, -1) + reach(0, 1) + 1,
    };
  });
}

async function smallIn(parts: Locator) {
  await expect(parts.first()).toBeAttached();
  const small: string[] = [];
  for (const part of await parts.all()) {
    if (!(await part.isVisible())) continue;
    const { width, height } = await hitArea(part);
    const name = (await part.innerText()).trim().slice(0, 30);
    if (width < TARGET || height < TARGET) {
      small.push(`${name} ${width}x${height}`);
    }
  }
  return small;
}

test("2.3 kit: D4's buttons, source links, segments and checkboxes reach 44 on a phone", async ({
  page,
}) => {
  await openIssue(page, { width: PHONE });
  const main = page.getByRole("main");
  const controls = main.locator(
    "button:not([aria-haspopup='dialog']), a.inline-flex",
  );
  expect(await smallIn(controls)).toEqual([]);
  expect(
    await smallIn(main.getByRole("button", { name: /^Open the source rows/ })),
  ).toEqual([]);
  const ticks = main.locator("label:has(input[type=checkbox])");
  expect(await smallIn(ticks)).toEqual([]);
});

test("2.3 kit: a tap just above a small button presses it", async ({
  page,
}) => {
  await openIssue(page, { width: PHONE });
  const segment = page.getByRole("button", { name: /by hour$/ });
  await segment.scrollIntoViewIfNeeded();
  const box = await segment.boundingBox();
  if (!box) throw new Error("the segment is not drawn");
  await page.touchscreen.tap(box.x + 4, box.y - 4);
  await expect(segment).toHaveAttribute("aria-pressed", "true");
});

test("2.3 kit: O7's chips and buttons reach 44 on a phone, one clear of the next", async ({
  page,
}) => {
  await openIssue(page, { width: PHONE });
  const dialog = await openReject(page);
  expect(await smallIn(dialog.getByRole("radio"))).toEqual([]);
  expect(await smallIn(dialog.getByRole("button"))).toEqual([]);
});

test("2.3 kit: F5's source links and actions reach 44 on a phone", async ({
  page,
}) => {
  await openFrame(page, REPLY, { width: PHONE, choices: F5_CHOICES });
  const main = page.getByRole("main");
  expect(
    await smallIn(main.getByRole("button", { name: /^Open the source rows/ })),
  ).toEqual([]);
  expect(
    await smallIn(main.getByRole("button", { name: /^(Edit|Reject)$/ })),
  ).toEqual([]);
});

for (const width of [PHONE, 768]) {
  test(`2.3 kit: E7's tabs and buttons reach 44 on touch, at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width, choices: E7_CHOICES });
    expect(await smallIn(page.getByRole("tab"))).toEqual([]);
    expect(
      await smallIn(
        page.getByRole("main").getByRole("article").locator("button"),
      ),
    ).toEqual([]);
  });

  test(`2.3 kit: E7's tab list does not scroll up and down on touch, at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width, choices: E7_CHOICES });
    const over = await page
      .getByRole("tablist")
      .evaluate((list) => list.scrollHeight - list.clientHeight);
    expect(over).toBeLessThanOrEqual(1);
  });
}

test("2.3 kit: E6's compact rows make room for their actions on touch", async ({
  page,
}) => {
  await openResults(page, { width: 768 });
  const table = page.locator("table[data-density=compact]").first();
  expect(await smallIn(table.locator("a, button"))).toEqual([]);
});

test("2.3 kit: a mouse leaves every drawn size and place as it was", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: false,
    isMobile: false,
  });
  const page = await context.newPage();
  await openIssue(page, { width: 1440 });
  const grown = await page.evaluate(() =>
    [...document.querySelectorAll("main button, main label")].filter(
      (control) => getComputedStyle(control, "::after").content !== "none",
    ),
  );
  expect(grown).toHaveLength(0);
  await context.close();
});
// Browser tests of the kit's touch targets (02 · DS5): the real hit areas at 390 and 768, and none of it with a mouse.

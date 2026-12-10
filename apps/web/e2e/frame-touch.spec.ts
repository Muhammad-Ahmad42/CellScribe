import { expect, type Page, test } from "@playwright/test";

import { APPROVALS, openFrame, openSheet, WIDTHS } from "./frame-kit";

test.use({ hasTouch: true, isMobile: true });

const TARGET = 44;
const SCOPE =
  "header a, header button, nav[aria-label='Main'] a, nav[aria-label='Main'] button, [role='dialog'] a, [role='dialog'] button";

const smallControls = (page: Page) =>
  page.evaluate(
    ([selector, target]) => {
      const small: string[] = [];
      for (const control of document.querySelectorAll(String(selector))) {
        const box = control.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) continue;
        const after = getComputedStyle(control, "::after");
        const grown = after.position === "absolute";
        const width = Math.max(box.width, grown ? parseFloat(after.width) : 0);
        const height = Math.max(
          box.height,
          grown ? parseFloat(after.height) : 0,
        );
        const name =
          control.getAttribute("aria-label") ?? control.textContent ?? "";
        if (width < Number(target) || height < Number(target)) {
          small.push(
            `${name.trim().slice(0, 30)} ${Math.round(width)}x${Math.round(height)}`,
          );
        }
      }
      return small;
    },
    [SCOPE, TARGET],
  );

for (const width of WIDTHS) {
  test(`C1 grows touch targets to 44 on coarse pointers: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width });
    expect(
      await page.evaluate(() => matchMedia("(pointer: coarse)").matches),
    ).toBe(true);
    expect(await smallControls(page)).toEqual([]);
    if (width < 1024) {
      await openSheet(page, width);
      expect(await smallControls(page)).toEqual([]);
    }
  });
}
// C1 §13 AC26: every frame control, the sheet's too, reaches a 44 hit area on a coarse pointer at the test widths.

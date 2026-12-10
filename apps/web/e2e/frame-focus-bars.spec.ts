import { expect, type Page, test } from "@playwright/test";

import { APPROVALS, HOME, openFrame } from "./frame-kit";

const PAGES = [
  ["D1", HOME],
  ["E6", `${HOME}/analyses/019a8c3a-4e65-7f76-b087-c19daebfc005`],
  ["D4", `${HOME}/issues/019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01`],
  ["E7", APPROVALS],
  ["F5", `${HOME}/email-agent/replies/019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04`],
] as const;

async function hiddenFocus(
  page: Page,
  key: "Tab" | "Shift+Tab",
  presses: number,
) {
  const hidden: string[] = [];
  for (let press = 0; press < presses; press += 1) {
    await page.keyboard.press(key);
    const found = await page.evaluate(() => {
      const target = document.activeElement;
      if (!(target instanceof HTMLElement) || !target.closest("main#main"))
        return null;
      const box = target.getBoundingClientRect();
      const top =
        document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const foot = [...document.querySelectorAll("nav")]
        .map((nav) => nav.getBoundingClientRect())
        .find(
          (rect) =>
            rect.bottom >= innerHeight - 1 && rect.width > innerWidth / 2,
        );
      const bottom = foot ? foot.top : innerHeight;
      const visible = Math.min(box.bottom, bottom) - Math.max(box.top, top);
      const name = target.textContent?.trim().slice(0, 30) ?? target.tagName;
      return visible < Math.min(box.height, 1) ? name : null;
    });
    if (found) hidden.push(found);
  }
  return hidden;
}

for (const width of [390, 768, 1440]) {
  for (const [name, path] of PAGES) {
    test(`C1 focus never hides behind a bar: ${name} at ${width}, forwards and back`, async ({
      page,
    }) => {
      await openFrame(page, path, { width });
      await expect(page.locator("main#main h1")).toBeVisible();
      expect(await hiddenFocus(page, "Tab", 45)).toEqual([]);
      expect(await hiddenFocus(page, "Shift+Tab", 45)).toEqual([]);
    });
  }
}
for (const width of [1024, 1280]) {
  test(`C1 focus scrolls a table sideways to show the whole control: E6 at ${width}`, async ({
    page,
  }) => {
    await openFrame(
      page,
      `${HOME}/analyses/019a8c3a-4e65-7f76-b087-c19daebfc005`,
      { width },
    );
    const open = page
      .getByRole("table")
      .getByRole("link", { name: "Open", exact: true })
      .first();
    await expect(open).toBeVisible();
    await page.keyboard.press("Tab");
    await open.focus();
    const inside = await open.evaluate((link) => {
      const frame = link.closest(".overflow-x-auto") ?? document.body;
      const box = link.getBoundingClientRect();
      const bounds = frame.getBoundingClientRect();
      return box.left >= bounds.left - 1 && box.right <= bounds.right + 1;
    });
    expect(inside).toBe(true);
  });
}
// C1 WCAG 2.4.11 (design review 3.1, N1): focus moved by keyboard inside main is never covered by the top bar or the phone's bottom bar.

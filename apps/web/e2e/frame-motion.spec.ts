import { expect, type Page, test } from "@playwright/test";

import { HOME, mainNav, openFrame } from "./frame-kit";

async function sampleFrame(page: Page) {
  await page.evaluate(() => {
    const rect = (selector: string) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      return box ? `${box.x},${box.y},${box.width},${box.height}` : "none";
    };
    const log: Record<string, string>[] = [];
    Reflect.set(window, "frameLog", log);
    const tick = () => {
      const layer = document.querySelector("main > div:last-child");
      const style = layer ? getComputedStyle(layer) : null;
      const pill = document.querySelector(
        "a[aria-current='page'] > span[aria-hidden='true']",
      );
      log.push({
        header: rect("header"),
        nav: rect("nav[aria-label='Main']"),
        opacity: style?.opacity ?? "",
        transform: style?.transform ?? "",
        pill: pill ? String(pill.getBoundingClientRect().y) : "",
      });
      if (log.length < 90) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function warm(page: Page) {
  await page.mouse.move(700, 500);
  await page.mouse.move(720, 520);
  await page.waitForTimeout(800);
}

const readLog = (page: Page) =>
  page.evaluate(
    () => Reflect.get(window, "frameLog") as Record<string, string>[],
  );

for (const reduced of [false, true]) {
  test(`C1 animates the page change without moving the frame: ${reduced ? "reduced motion fades only" : "fade and rise"}`, async ({
    page,
  }) => {
    await page.emulateMedia({
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    await openFrame(page, HOME);
    await warm(page);
    await sampleFrame(page);
    await mainNav(page).getByRole("link", { name: "Approvals" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Approvals" }),
    ).toBeVisible();
    await page.waitForTimeout(900);
    const log = await readLog(page);
    expect(new Set(log.map((entry) => entry.header)).size).toBe(1);
    expect(new Set(log.map((entry) => entry.nav)).size).toBe(1);
    expect(log.some((entry) => Number(entry.opacity) < 1)).toBe(true);
    const lifted = log.some(
      (entry) => entry.transform !== "none" && entry.transform !== "",
    );
    expect(lifted).toBe(!reduced);
  });

  test(`C1 slides the current pill between rail items: ${reduced ? "it jumps with reduced motion" : "it slides"}`, async ({
    page,
  }) => {
    await page.emulateMedia({
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    await openFrame(page, HOME);
    await warm(page);
    await sampleFrame(page);
    await mainNav(page).getByRole("link", { name: "Approvals" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Approvals" }),
    ).toBeVisible();
    await page.waitForTimeout(900);
    const rows = (await readLog(page))
      .map((entry) => Number(entry.pill))
      .filter(Boolean);
    const first = rows[0] ?? 0;
    const last = rows[rows.length - 1] ?? 0;
    expect(first).not.toBe(last);
    const between = rows.filter(
      (y) => y > Math.min(first, last) + 1 && y < Math.max(first, last) - 1,
    );
    expect(between.length > 0).toBe(!reduced);
  });
}

for (const reduced of [false, true]) {
  test(`C1 animates the page change without moving the frame: the first change after a cold load ${reduced ? "fades with reduced motion" : "fades and rises"}`, async ({
    page,
  }) => {
    await page.emulateMedia({
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    await openFrame(page, HOME);
    await sampleFrame(page);
    await mainNav(page).getByRole("link", { name: "Approvals" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Approvals" }),
    ).toBeVisible();
    await page.waitForTimeout(900);
    const log = await readLog(page);
    expect(new Set(log.map((entry) => entry.header)).size).toBe(1);
    expect(log.some((entry) => Number(entry.opacity) < 1)).toBe(true);
    const lifted = log.some(
      (entry) => entry.transform !== "none" && entry.transform !== "",
    );
    expect(lifted).toBe(!reduced);
  });
}

// C1 §13 motion criteria: AC16 and AC17 sampled frame by frame, with and without reduced motion, warm and after a cold load (P152).

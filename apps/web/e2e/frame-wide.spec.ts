import { expect, test } from "@playwright/test";

import { E7_CHOICES } from "./approvals-kit";
import { APPROVALS, box, HOME, NORTH, openFrame, seed } from "./frame-kit";
import { ISSUE, noSideways, RESULTS } from "./worklist-kit";

const REPLY = `/w/${NORTH}/email-agent/replies/019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04`;

const SCREENS = [
  ["D1", HOME, "[class*='max-w-split-side-wide']", 383],
  ["E6", RESULTS, "[class*='max-w-split-side-wide']", 383],
  ["D4", ISSUE, "[class*='max-w-detail-side-wide']", 396],
  ["E7", APPROVALS, "[class*='max-w-list-side-wide']", 368],
  ["F5", REPLY, "[class*='max-w-review-side-wide']", 381],
] as const;

const FRAMES = [
  [1599, 1180],
  [1600, 1360],
  [1760, 1520],
  [1920, 1520],
  [2560, 1520],
] as const;

for (const [width, main] of FRAMES) {
  test(`C1 grows main from 1600 and centres it: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width, choices: E7_CHOICES });
    const drawn = await box(page, "main#main");
    expect(drawn.width).toBe(main);
    expect(drawn.x).toBe(240 + (width - 240 - main) / 2);
    const bar = await box(page, "header");
    expect(bar).toMatchObject({ x: 240, width: width - 240, height: 65 });
    await noSideways(page);
  });
}

for (const width of [1600, 1920]) {
  test(`C1 lines the top bar's row up with main from 1600: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width, choices: E7_CHOICES });
    const main = await box(page, "main#main");
    const title = await box(page, "main h1");
    const workspace = await page
      .getByRole("button", { name: /switch workspace/ })
      .last()
      .boundingBox();
    const account = await page
      .getByRole("button", { name: "Your account" })
      .boundingBox();
    expect(workspace?.x).toBe(title.x);
    expect((account?.x ?? 0) + (account?.width ?? 0)).toBe(
      main.x + main.width - 28,
    );
  });
}

test("C1 keeps the drawn top bar below 1600", async ({ page }) => {
  await openFrame(page, APPROVALS, { width: 1599, choices: E7_CHOICES });
  const workspace = await page
    .getByRole("button", { name: /switch workspace/ })
    .last()
    .boundingBox();
  expect(workspace?.x).toBe(268);
});

const SIDES = SCREENS.flatMap((screen) =>
  [1600, 1920].map((width) => [...screen, width] as const),
);

for (const [name, path, side, kept, width] of SIDES) {
  test(`${name} keeps its side column's width from 1600: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, path, { width, choices: E7_CHOICES });
    const column = page.locator(side).last();
    await expect(column.locator("[aria-busy='true']")).toHaveCount(0);
    const gap = () =>
      column.evaluate((card) => {
        const own = card.getBoundingClientRect();
        const row = card.parentElement?.getBoundingClientRect();
        return {
          width: own.width,
          end: Math.round((row?.right ?? 0) - own.right),
        };
      });
    await expect.poll(gap).toEqual({ width: kept, end: 0 });
    await noSideways(page);
  });
}

for (const width of [1440, 1600, 1920]) {
  test(`D4's chart is as high as its skeleton: at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page, { ...E7_CHOICES, overrides: { worklist: "slow" } });
    await page.goto(ISSUE, { waitUntil: "commit" });
    const shape = await page.waitForFunction(() => {
      const shapes = document.querySelectorAll(
        "main [aria-busy='true'] > span",
      );
      for (const each of shapes) {
        const { height } = each.getBoundingClientRect();
        if (each.querySelector("svg") && height > 0) return height;
      }
      return null;
    });
    const waiting = await shape.jsonValue();
    const chart = page
      .getByRole("region", { name: "What happened" })
      .getByRole("img");
    await expect(chart).toBeVisible({ timeout: 15000 });
    const drawn = await chart.boundingBox();
    expect(waiting).toBeCloseTo(drawn?.height ?? 0, 0);
    expect(drawn?.height).toBeCloseTo(width >= 1600 ? 196 : 205.2, 0);
  });
}

test("D1's network card is held to its width only beside another card", async ({
  page,
}) => {
  await openFrame(page, HOME, { width: 1920, choices: E7_CHOICES });
  const side = page
    .locator("[class*='max-w-split-side-wide']:not([aria-busy])")
    .filter({ has: page.getByRole("heading", { name: "Network health" }) });
  await expect(side).toBeVisible();
  const alone = await side.evaluate((card) => {
    card.parentElement?.replaceChildren(card);
    return card.getBoundingClientRect().width;
  });
  expect(alone).toBe(1464);
});
// Browser tests of the wide breakpoint (P156, C1 §10): main's width, the top bar's row, the side columns, and none of it below 1600.

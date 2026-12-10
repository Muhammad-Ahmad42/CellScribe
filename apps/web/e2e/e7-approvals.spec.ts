import { expect, type Page, test } from "@playwright/test";

import {
  E7_CHOICES,
  items,
  NOTE,
  rounded,
  rulesShown,
  sideways,
} from "./approvals-kit";
import { APPROVALS, openFrame, WIDTHS } from "./frame-kit";

const PANELS = [
  ["waiting for you", ""],
  ["waiting for others", "?tab=waiting-for-others"],
  ["decided today", "?tab=decided-today"],
] as const;

async function wholeInList(page: Page, name: RegExp) {
  const tab = page.getByRole("tab", { name });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect
    .poll(async () => {
      const own = await tab.boundingBox();
      const list = await page.getByRole("tablist").boundingBox();
      if (!own || !list) return false;
      const end = Math.round(own.x + own.width);
      const left = Math.round(own.x) >= Math.round(list.x);
      return left && end <= Math.round(list.x + list.width);
    })
    .toBe(true);
}

test.describe("E7 · Approvals", () => {
  test("E7 places its regions as measured", async ({ page }) => {
    await openFrame(page, APPROVALS, { choices: E7_CHOICES });
    await expect(items(page)).toHaveCount(3);
    expect(await rounded(page, "main h1 >> xpath=../..")).toMatchObject({
      x: 278,
      y: 89,
      width: 1124,
      height: 50,
    });
    expect(await rounded(page, "[role=tablist]")).toMatchObject({
      x: 278,
      y: 159,
      width: 736,
    });
    const cards = [
      [259, 148],
      [419, 144],
      [575, 144],
    ];
    for (const [index, [y, height]] of cards.entries()) {
      expect(await rounded(page, "main article", index)).toMatchObject({
        y,
        height,
      });
    }
    expect(await rounded(page, "main aside")).toMatchObject({
      x: 1034,
      y: 159,
      width: 368,
      height: 468,
    });
  });

  for (const width of WIDTHS) {
    test(`E7 at the test widths: ${width}`, async ({ page }) => {
      await openFrame(page, APPROVALS, { width, choices: E7_CHOICES });
      await expect(items(page)).toHaveCount(3);
      expect(await sideways(page)).toBe(0);
      const list = await rounded(page, "[role=tablist]");
      const side = await rounded(page, "main aside");
      if (width >= 1280) expect(side?.y).toBe(list?.y);
      else expect(side?.y ?? 0).toBeGreaterThan(list?.y ?? 0);
    });
  }

  for (const [name, search] of PANELS) {
    test(`E7 does not widen the page at 390: ${name}`, async ({ page }) => {
      await openFrame(page, `${APPROVALS}${search}`, {
        width: 390,
        choices: E7_CHOICES,
      });
      await rulesShown(page);
      const panel = page.getByRole("tabpanel");
      await expect(
        panel.getByRole(search ? "list" : "article").first(),
      ).toBeVisible();
      expect(await sideways(page)).toBe(0);
    });
  }

  test("E7 shows its tables as cards at 390", async ({ page }) => {
    await openFrame(page, `${APPROVALS}?tab=waiting-for-others`, {
      width: 390,
      choices: E7_CHOICES,
    });
    await expect(
      page.getByRole("list", { name: "Waiting for others" }),
    ).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
  });

  test("E7 keeps the selected tab whole in its list at 390: as it opens, and by arrow key both ways", async ({
    page,
  }) => {
    await openFrame(page, `${APPROVALS}?tab=decided-today`, {
      width: 390,
      choices: E7_CHOICES,
    });
    await expect(
      page.getByRole("list", { name: "Decided today" }),
    ).toBeVisible();
    await wholeInList(page, /^Decided today/);
    await page.getByRole("tab", { name: /^Decided today/ }).focus();
    await page.keyboard.press("ArrowLeft");
    await wholeInList(page, /^Waiting for others/);
    await page.keyboard.press("ArrowLeft");
    await wholeInList(page, /^Waiting for you/);
    await page.keyboard.press("ArrowLeft");
    await wholeInList(page, /^Decided today/);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await sideways(page)).toBe(0);
  });

  test("E7 works by keyboard: the tabs, a chip, and a decision with focus on the next card", async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { choices: E7_CHOICES });
    const first = page.getByRole("tab", { name: /^Waiting for you/ });
    await first.focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("tab", { name: /^Waiting for others/ }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/\?tab=waiting-for-others/);
    await page.keyboard.press("ArrowLeft");
    await expect(page).not.toHaveURL(/tab=/);
    const chips = page.getByRole("group", { name: "Filter by type" });
    const chip = chips.getByRole("button", { name: /^Notes/ });
    await chip.focus();
    await page.keyboard.press("Enter");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/type=note/);
    await chips.getByRole("button", { name: "All types" }).focus();
    await page.keyboard.press("Enter");
    await expect(items(page)).toHaveCount(3);
    await page.getByRole("button", { name: `Approve ${NOTE}` }).focus();
    await page.keyboard.press("Enter");
    await expect(items(page)).toHaveCount(2);
    await expect(
      page.getByRole("link", {
        name: "Regulator desk · weekly availability, North region",
      }),
    ).toBeFocused();
  });
});
// E7's browser tests (E7 §13): the measured regions, the test widths, no widening at 390, the tab in view, cards and the keyboard.

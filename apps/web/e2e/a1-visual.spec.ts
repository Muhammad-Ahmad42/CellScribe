import { expect, type Page, test } from "@playwright/test";

import {
  badgeBox,
  banner,
  COMPANY,
  emailField,
  openSignIn,
  shareDifferent,
  signInWith,
} from "./a1-kit";
import { WIDTHS } from "./frame-kit";

const THEMES = { midnight: "dark", daylight: "light" } as const;
const TOLERANCE = 0.001;

const card = (page: Page) =>
  page.getByRole("region", { name: "Sign in to CellScribe" });

async function capture(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  return page.screenshot({ animations: "disabled", caret: "hide" });
}

test.describe("A1 against the corrected reference", () => {
  test.use({ reducedMotion: "reduce", deviceScaleFactor: 1 });
  test.skip(
    ({ channel }) => Boolean(channel),
    "The reference set is rendered by Playwright's own Chromium; Chrome rasterises text differently.",
  );

  for (const [name, theme] of Object.entries(THEMES)) {
    test(`A1 matches the reference at 1440 in Midnight and Daylight (V1): ${name}`, async ({
      page,
      browser,
    }) => {
      await openSignIn(page, { theme });
      await page.getByRole("button", { name: COMPANY }).waitFor();
      const png = await capture(page);
      const file = `a1-sign-in--${name}.png`;
      const share = await shareDifferent(
        browser,
        file,
        png,
        await badgeBox(page),
      );
      expect(share).toBeLessThanOrEqual(TOLERANCE);
    });

    test(`A1 wrong-password state matches the reference: ${name}`, async ({
      page,
      browser,
    }) => {
      await openSignIn(page, { theme });
      await page.getByRole("button", { name: COMPANY }).waitFor();
      await signInWith(page, "name@company.com", "not-the-password");
      await banner(page).waitFor();
      await emailField(page).fill("");
      await page.mouse.click(5, 5);
      const png = await capture(page);
      const file = `a1-sign-in--${name}--wrong-password.png`;
      const share = await shareDifferent(
        browser,
        file,
        png,
        await badgeBox(page),
      );
      expect(share).toBeLessThanOrEqual(TOLERANCE);
    });
  }
});

test("A1 card sits as measured at 1440 in V1, default and wrong password", async ({
  page,
}) => {
  await openSignIn(page);
  await page.getByRole("button", { name: COMPANY }).waitFor();
  expect(await card(page).boundingBox()).toEqual({
    x: 510,
    y: 171,
    width: 420,
    height: 518,
  });
  await signInWith(page, "name@company.com", "not-the-password");
  await banner(page).waitFor();
  expect(await card(page).boundingBox()).toMatchObject({ y: 128, height: 604 });
});

test("A1 hides company sign-in with release MVP, and the card is 410 high", async ({
  page,
}) => {
  await openSignIn(page, { choices: { release: "mvp" } });
  await expect(page.getByRole("button", { name: COMPANY })).toHaveCount(0);
  await expect(page.getByText("or", { exact: true })).toHaveCount(0);
  expect(await card(page).boundingBox()).toMatchObject({ y: 225, height: 410 });
});

test("A1 card sits as measured at 1440 in MVP, wrong password", async ({
  page,
}) => {
  await openSignIn(page, { choices: { release: "mvp" } });
  await signInWith(page, "name@company.com", "not-the-password");
  await banner(page).waitFor();
  expect(await card(page).boundingBox()).toMatchObject({ y: 182, height: 496 });
});

async function layoutAt(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    const footer = document.querySelector("footer");
    const section = document.querySelector("main section");
    const style = (element: Element | null) =>
      element ? getComputedStyle(element) : null;
    return {
      scrolls: document.documentElement.scrollWidth > window.innerWidth,
      mainPadding: style(main)?.paddingInlineStart,
      footerPadding: style(footer)?.paddingInlineStart,
      footerRowGap: style(footer)?.rowGap,
      footerHeight: footer?.getBoundingClientRect().height ?? 0,
      card: section?.getBoundingClientRect().toJSON() as DOMRect,
      videos: document.querySelectorAll("video").length,
      poster: [...document.querySelectorAll("body [aria-hidden='true']")].some(
        (layer) =>
          getComputedStyle(layer).backgroundImage.includes("ground-app") &&
          layer.getBoundingClientRect().width === window.innerWidth,
      ),
    };
  });
}

for (const width of WIDTHS.filter((each) => each !== 1440)) {
  test(`A1 at 1280, 1024, 768 and 390: at ${width}`, async ({ page }) => {
    await openSignIn(page, { width });
    await page.getByRole("button", { name: COMPANY }).waitFor();
    const layout = await layoutAt(page);
    const inline = width < 768 ? "16px" : "20px";
    expect(layout).toMatchObject({
      scrolls: false,
      mainPadding: inline,
      footerPadding: inline,
      footerRowGap: "6px",
      videos: 0,
      poster: true,
    });
    expect(layout.card.width).toBe(Math.min(420, width - 2 * parseInt(inline)));
    expect(layout.card.x * 2 + layout.card.width).toBe(width);
    expect(layout.footerHeight > 40).toBe(width < 768);
  });
}

test("A1 scrolls on a short phone screen and never clips the card's top", async ({
  page,
}) => {
  await openSignIn(page, { width: 390 });
  await page.setViewportSize({ width: 390, height: 480 });
  await page.getByRole("button", { name: COMPANY }).waitFor();
  const { card: box, scrolls } = await layoutAt(page);
  expect(scrolls).toBe(false);
  expect(box.y).toBe(48);
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight > 480),
  ).toBe(true);
});
// A1's browser checks at 1440 and the other widths: the pixel match (AC1, AC2), the card's place, MVP (AC3) and the narrow widths (AC12).

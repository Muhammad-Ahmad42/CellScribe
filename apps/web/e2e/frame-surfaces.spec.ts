import { expect, type Page, test } from "@playwright/test";

import {
  APPROVALS,
  maxBlurStack,
  mainNav,
  openFrame,
  openSheet,
  WIDTHS,
} from "./frame-kit";

const CONTROLS =
  "a[href], button, input, select, textarea, [role='button'], [tabindex]:not([tabindex='-1']):not([role='tabpanel'])";

const SCROLLED = `
  document.querySelector("main").style.minHeight = "3000px";
  window.scrollTo(0, 400);
`;

test("C1 never stacks more than two blurred layers: the top bar turns glass once content scrolls under it", async ({
  page,
}) => {
  await openFrame(page, APPROVALS);
  const bar = page.locator("header");
  await expect(bar).toHaveCSS("backdrop-filter", "none");
  await page.evaluate(SCROLLED);
  await expect(bar).not.toHaveCSS("backdrop-filter", "none");
  expect(await maxBlurStack(page)).toBeLessThanOrEqual(2);
});

test("C1 never stacks more than two blurred layers: with a top-bar menu open", async ({
  page,
}) => {
  await openFrame(page, APPROVALS);
  await page.evaluate(SCROLLED);
  await page.getByRole("button", { name: "Help", exact: true }).click();
  await expect(
    page.getByRole("menu").or(page.getByRole("dialog")),
  ).toBeVisible();
  await expect(page.locator("header")).toHaveCSS("backdrop-filter", "none");
  expect(await maxBlurStack(page)).toBeLessThanOrEqual(2);
});

for (const width of [768, 390]) {
  test(`C1 never stacks more than two blurred layers: with the sheet open at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width });
    await page.evaluate(SCROLLED);
    await openSheet(page, width);
    expect(await maxBlurStack(page)).toBeLessThanOrEqual(2);
  });
}

const groundShown = (page: Page) =>
  page.locator("body > div[aria-hidden='true']").first().isVisible();

const blurredCount = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll("*")].filter((element) => {
        const filter = getComputedStyle(element).backdropFilter;
        return filter !== "none" && filter !== "";
      }).length,
  );

test("C1 turns surfaces solid for reduced transparency and solid surfaces: Midnight sits on the image with a glass rail", async ({
  page,
}) => {
  await openFrame(page, APPROVALS);
  await expect(page.locator("html")).toHaveAttribute("data-ground", "image");
  expect(await groundShown(page)).toBe(true);
  await expect(mainNav(page)).not.toHaveCSS("backdrop-filter", "none");
});

test("C1 turns surfaces solid for reduced transparency and solid surfaces: Daylight is solid", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { theme: "light" });
  expect(await groundShown(page)).toBe(false);
  await expect(mainNav(page)).toHaveCSS("backdrop-filter", "none");
  await page.evaluate(SCROLLED);
  expect(await maxBlurStack(page)).toBeLessThanOrEqual(2);
});

test("C1 turns surfaces solid for reduced transparency and solid surfaces: solid surfaces remove every blur", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { theme: "dark-solid" });
  await page.evaluate(SCROLLED);
  expect(await groundShown(page)).toBe(false);
  expect(await blurredCount(page)).toBe(0);
});

test("C1 turns surfaces solid for reduced transparency and solid surfaces: reduced transparency removes every blur", async ({
  page,
}) => {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await openFrame(page, APPROVALS);
  await page.evaluate(SCROLLED);
  expect(await blurredCount(page)).toBe(0);
  await expect(mainNav(page)).toHaveCSS("backdrop-filter", "none");
});

const underBadge = (page: Page) =>
  page.evaluate((selector) => {
    const area = document
      .querySelector("[data-demo-badge]")
      ?.getBoundingClientRect();
    if (!area) return ["no badge"];
    return [...document.querySelectorAll(selector)]
      .filter((control) => {
        const box = control.getBoundingClientRect();
        const shown = box.width > 0 && box.height > 0;
        const apart =
          box.right <= area.left ||
          box.left >= area.right ||
          box.bottom <= area.top ||
          box.top >= area.bottom;
        return shown && !apart;
      })
      .map((control) => control.outerHTML.slice(0, 80));
  }, CONTROLS);

for (const width of WIDTHS) {
  test(`C1 leaves the Demo data badge clear of frame controls: at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width });
    const badge = page.locator("[data-demo-badge]");
    await expect(badge).toBeVisible();
    expect(await underBadge(page)).toEqual([]);
    if (width < 1024) {
      await openSheet(page, width);
      await expect(badge).toBeVisible();
    }
  });
}
// C1 §13 surface criteria: AC21, AC22 and AC28 through themes, reduced transparency, scrolling and the open sheet.

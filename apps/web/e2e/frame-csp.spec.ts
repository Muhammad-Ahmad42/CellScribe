import { expect, type Page, test } from "@playwright/test";

import {
  HOME,
  mainNav,
  openFrame,
  openSheet,
  recordViolations,
  violations,
} from "./frame-kit";

const banner = (page: Page) => page.getByRole("banner");

const OVERLAYS: [string, string | RegExp][] = [
  ["O1", "North region, switch workspace"],
  ["O2", "Your account"],
  ["O3", /^Notifications/],
  ["O4", "Help"],
];

for (const [id, name] of OVERLAYS) {
  test(`C1 breaks no content security policy rule: ${id} opens`, async ({
    page,
  }) => {
    await recordViolations(page);
    await openFrame(page, HOME);
    await banner(page).getByRole("button", { name }).first().click();
    await expect(
      page.getByRole("menu").or(page.getByRole("dialog")).first(),
    ).toBeVisible();
    await page.waitForTimeout(400);
    expect(await violations(page)).toEqual([]);
  });
}

for (const width of [768, 390]) {
  test(`C1 breaks no content security policy rule: the menu sheet opens at ${width}`, async ({
    page,
  }) => {
    await recordViolations(page);
    await openFrame(page, HOME, { width });
    await openSheet(page, width);
    await page.waitForTimeout(400);
    expect(await violations(page)).toEqual([]);
  });
}

test("C1 breaks no content security policy rule: an icon-rail tooltip shows", async ({
  page,
}) => {
  await recordViolations(page);
  await openFrame(page, HOME, { width: 1024 });
  await mainNav(page)
    .getByRole("link", { name: /^Approvals/ })
    .hover();
  await expect(page.getByRole("tooltip").first()).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test("C1 breaks no content security policy rule: a toast shows", async ({
  page,
}) => {
  await recordViolations(page);
  await openFrame(page, "/data", { choices: { open: true } });
  await page.getByRole("button", { name: "Show a toast" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "sample toast" }).first(),
  ).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test("C1 breaks no content security policy rule: O14 the session-ending dialog opens", async ({
  page,
}) => {
  await recordViolations(page);
  await openFrame(page, HOME, { choices: { open: true } });
  await page.getByRole("button", { name: "Session ending soon" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.waitForTimeout(400);
  expect(await violations(page)).toEqual([]);
});

test("C1 breaks no content security policy rule: the rail pill slides after the pointer moved", async ({
  page,
}) => {
  await recordViolations(page);
  await openFrame(page, HOME);
  await page.mouse.move(700, 500);
  await page.mouse.move(720, 520);
  await mainNav(page)
    .getByRole("link", { name: /^Approvals/ })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Approvals" }),
  ).toBeVisible();
  await page.waitForTimeout(900);
  expect(await violations(page)).toEqual([]);
});

test("C1 breaks no content security policy rule: a page change", async ({
  page,
}) => {
  await recordViolations(page);
  await openFrame(page, HOME);
  await mainNav(page).getByRole("link", { name: "Analyses" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Analyses" }),
  ).toBeVisible();
  await page.waitForTimeout(600);
  expect(await violations(page)).toEqual([]);
});

test("C1 enforces the content security policy these checks listen to", async ({
  page,
}) => {
  await recordViolations(page);
  await openFrame(page, HOME);
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = "body { outline: 0 }";
    document.head.append(style);
  });
  await expect
    .poll(() => violations(page))
    .toEqual([expect.stringContaining("style-src")]);
});
// C1 content-security-policy checks: the frame's overlays, sheet, tooltip, toast, O14, rail pill and page change raise no violation.

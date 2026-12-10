import { expect, type Page, test } from "@playwright/test";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const APPROVALS = `/w/${NORTH}/approvals`;

async function box(page: Page, selector: string) {
  const found = await page.locator(selector).first().boundingBox();
  if (!found) throw new Error(`${selector} has no box`);
  return found;
}

const mainNav = (page: Page) =>
  page.getByRole("navigation", { name: "Main" }).locator("visible=true");

test("C1 frame at 1440: the rail, the top bar and main as measured, with Approvals current", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(APPROVALS);
  const rail = mainNav(page);
  await expect(rail).toHaveCount(1);
  const approvals = rail.getByRole("link", { name: /^Approvals/ });
  await expect(approvals).toHaveAttribute("aria-current", "page");
  await expect(approvals).toHaveAccessibleName("Approvals, 3 waiting for you");
  await expect(rail.getByRole("link", { name: "Settings" })).toBeVisible();
  const railBox = await rail.boundingBox();
  expect(railBox).toMatchObject({ x: 0, width: 240 });
  const bar = await box(page, "header");
  expect(bar).toMatchObject({ x: 240, width: 1200 });
  expect(bar.height).toBe(65);
  const main = await box(page, "main#main");
  expect(main).toMatchObject({ x: 250, width: 1180 });
  await expect(
    page.getByRole("button", { name: "Notifications, 2 unread" }),
  ).toBeVisible();
});

test("C1 frame at 1440: the skip link is the first tab stop and moves focus to main", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(APPROVALS);
  await expect(mainNav(page)).toHaveCount(1);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("C1 frame at 390: the compact top bar and the bottom bar, More opening a sheet that traps focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(APPROVALS);
  const bar = mainNav(page);
  await expect(bar).toHaveCount(1);
  await expect(bar.getByRole("link")).toHaveText([
    "Home",
    "Approvals",
    "Reports",
  ]);
  expect((await box(page, "header")).height).toBe(48);
  await expect(page.locator("header").getByText("Approvals")).toBeVisible();
  const more = bar.getByRole("button", { name: "More" });
  await more.click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet).toBeVisible();
  const close = sheet.getByRole("button", { name: "Close the menu" });
  await expect(close).toBeFocused();
  const stops = await sheet.locator("a, button").count();
  for (let step = 0; step < stops; step += 1) await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await expect(sheet.getByRole("link", { name: "Settings" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(more).toBeFocused();
});
// The frame's short e2e (C1 AC2, AC11 to AC14): the rail and its boxes at 1440, the skip link, and the phone bar with its sheet at 390.

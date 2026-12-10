import { expect, type Page, test } from "@playwright/test";

import { APPROVALS, NORTH, openFrame, seriousViolations } from "./frame-kit";

const LONG = { variants: { session: "longNames" } };
const NORTH_NAME = /^North region, its coastal highway sites/;

const workspace = (page: Page) =>
  page.getByRole("button", { name: /switch workspace/ }).last();

const tip = (page: Page) => page.getByRole("tooltip").first();

async function showsWhole(page: Page, text: RegExp) {
  await expect(tip(page)).toHaveText(text);
  const bubble = page.locator("[data-radix-popper-content-wrapper]").last();
  const box = await bubble.boundingBox();
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  expect(box?.x).toBeGreaterThanOrEqual(0);
  expect(box?.y).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(height);
}

test("C1 names a cut workspace in a tooltip on hover and on focus", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { width: 768, choices: LONG });
  await workspace(page).hover();
  await showsWhole(page, NORTH_NAME);
  await page.mouse.move(600, 600, { steps: 5 });
  await expect(tip(page)).toBeHidden();
  await page.getByRole("button", { name: "Open the menu" }).focus();
  await page.keyboard.press("Tab");
  await expect(workspace(page)).toBeFocused();
  await expect(tip(page)).toHaveText(NORTH_NAME);
  await page.keyboard.press("Escape");
  await expect(tip(page)).toBeHidden();
});

test("C1 shows no tooltip for a workspace name that fits", async ({ page }) => {
  await openFrame(page, APPROVALS, { width: 1440 });
  await workspace(page).hover();
  await page.waitForTimeout(1200);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("C1 opens O1 from a cut workspace button, with no tooltip until asked", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { width: 768, choices: LONG });
  await workspace(page).click();
  const menu = page.getByRole("menu", { name: "Workspaces" });
  await expect(menu).toBeVisible();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await showsWhole(page, /^South region, its mountain sites/);
});

test("O1 closes on one Escape from a cut item, and focus returns", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { width: 768, choices: LONG });
  await workspace(page).focus();
  await page.keyboard.press("ArrowDown");
  const menu = page.getByRole("menu", { name: "Workspaces" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await showsWhole(page, /^South region, its mountain sites/);
  expect(await seriousViolations(page, "[role='menu']")).toEqual([]);
  await expect(page.locator("[role='menu'] [aria-describedby]")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(workspace(page)).toBeFocused();
});

test("O1 names a cut workspace in its phone rows", async ({ page }) => {
  await openFrame(page, APPROVALS, { width: 390, choices: LONG });
  await page
    .getByRole("button", { name: /switch workspace/ })
    .first()
    .click();
  const row = page.getByRole("button", { name: NORTH_NAME }).last();
  await expect(row).toBeVisible();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await row.hover();
  await showsWhole(page, NORTH_NAME);
  const found = await seriousViolations(page, "[role='dialog']");
  expect(found).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

for (const width of [1440, 768]) {
  test(`O1 names a cut workspace in its search rows: at ${width}`, async ({
    page,
  }) => {
    const choices = { variants: { session: "manyLongNames" } };
    await openFrame(page, APPROVALS, { width, choices });
    await workspace(page).click();
    const search = page.getByRole("combobox");
    await expect(search).toBeFocused();
    await page.keyboard.type("desert");
    await showsWhole(page, /^Region 5, its desert sites/);
    expect(await seriousViolations(page, "[role='dialog']")).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(search).toHaveValue("");
    await page.keyboard.press("Escape");
    await expect(search).toBeHidden();
  });
}

test("O1 names a cut workspace in the phone's search, off the field and Escape", async ({
  page,
}) => {
  const choices = { variants: { session: "manyLongNames" } };
  await openFrame(page, APPROVALS, { width: 390, choices });
  const mark = page.getByRole("button", { name: /switch workspace/ }).first();
  await mark.click();
  const search = page.getByRole("combobox");
  await search.fill("desert");
  await page.waitForTimeout(900);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await showsWhole(page, /^Region 5, its desert sites/);
  const field = await search.boundingBox();
  const bubble = await page
    .locator("[data-radix-popper-content-wrapper]")
    .last()
    .boundingBox();
  expect(bubble?.y).toBeGreaterThan((field?.y ?? 0) + (field?.height ?? 0));
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(search).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
});

test("C1 names a cut area on the phone in a tooltip", async ({ page }) => {
  await openFrame(page, `/w/${NORTH}/network-health`, { width: 320 });
  const area = page.locator("header").getByText("Network health");
  expect(
    await area.evaluate((text) => text.scrollWidth > text.clientWidth),
  ).toBe(true);
  await area.hover();
  await showsWhole(page, /^Network health$/);
});

test("O2 keeps the name and the role line to one line each with tooltips", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { choices: LONG });
  await page.getByRole("button", { name: "Your account" }).click();
  const menu = page.getByRole("menu", { name: "Your account" });
  const name = menu.getByText("Muhammad Abdulrahman Aziz Example-Lastname");
  const line = menu.getByText(/^Manager · North region/);
  for (const text of [name, line]) {
    const cut = await text.evaluate((element) => ({
      wider: element.scrollWidth > element.clientWidth,
      lines: element.getClientRects().length,
      tall: element.getBoundingClientRect().height,
    }));
    expect(cut).toMatchObject({ wider: true, lines: 1 });
    expect(cut.tall).toBeLessThan(24);
  }
  await name.hover();
  await showsWhole(page, /^Muhammad Abdulrahman Aziz Example-Lastname$/);
  await line.hover();
  await showsWhole(page, /^Manager · North region, its coastal/);
  expect(await seriousViolations(page, "[role='menu']")).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("C1 keeps the first press on a trigger whose tooltip is still loading", async ({
  page,
  context,
}) => {
  await openFrame(page, APPROVALS, { width: 1024 });
  const link = page.getByRole("link", { name: "Reports" }).first();
  const drawn = await link.boundingBox();
  if (!drawn) throw new Error("the icon rail is not drawn");
  const point = { x: drawn.x + drawn.width / 2, y: drawn.y + drawn.height / 2 };
  const devtools = await context.newCDPSession(page);
  const button = { button: "left", clickCount: 1, ...point } as const;
  await devtools.send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    buttons: 1,
    ...button,
  });
  await page.waitForTimeout(400);
  await devtools.send("Input.dispatchMouseEvent", {
    type: "mouseReleased",
    buttons: 0,
    ...button,
  });
  await page.waitForURL("**/reports");
});
// Browser tests of cut names (C1 §12, O1, O2; B58): a tooltip on hover and focus only while cut, one line each, no first press lost.

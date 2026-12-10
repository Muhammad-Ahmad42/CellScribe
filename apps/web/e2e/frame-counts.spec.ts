import { expect, test } from "@playwright/test";

import {
  APPROVALS,
  approvalsLink,
  bell,
  emit,
  mainNav,
  openFrame,
} from "./frame-kit";

const PAUSE_MS = 30_000;
const LIVE = '[role="status"][aria-live="polite"]';

const dotOf = (page: Parameters<typeof bell>[0], name: string) =>
  bell(page, name).locator("span[aria-hidden='true']");

test("C1 shows the approvals count: 3 by default", async ({ page }) => {
  await openFrame(page, APPROVALS);
  const item = approvalsLink(page, ", 3 waiting for you");
  await expect(item).toBeVisible();
  await expect(item.locator("span[aria-hidden='true']").last()).toHaveText("3");
});

test("C1 shows the approvals count: nothing at 0", async ({ page }) => {
  await openFrame(page, APPROVALS, {
    choices: { variants: { approvals: "none" } },
  });
  const item = approvalsLink(page);
  await expect(item).toBeVisible();
  await expect(item).toHaveText("Approvals");
  await expect(item).not.toContainText(/\d/);
});

test("C1 shows the approvals count: 99+ at 120", async ({ page }) => {
  await openFrame(page, APPROVALS, {
    choices: { variants: { approvals: "many" } },
  });
  const item = approvalsLink(page, ", 120 waiting for you");
  await expect(item).toContainText("99+");
});

test("C1 refreshes and announces the approvals count on live events: nothing on first load", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { choices: { open: true } });
  const region = page.locator(LIVE);
  await expect(region).toHaveCount(1);
  await expect(region).toHaveText("");
  await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
});

test("C1 refreshes and announces the approvals count on live events: an event reads it again without a reload", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { choices: { open: true } });
  await page.evaluate(() => Reflect.set(window, "kept", "same page"));
  await emit(page, "Approval requested");
  await emit(page, "Approval decided");
  await emit(page, "Reset");
  await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "kept"))).toBe(
    "same page",
  );
  await expect(page.locator(LIVE)).toHaveText("");
});

test("C1 refreshes and announces the approvals count on live events: a changed unread count is announced once", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { choices: { open: true } });
  await emit(page, "Notification created");
  await expect(bell(page, "Notifications, 3 unread")).toBeVisible();
  const region = page.locator(LIVE);
  await expect(region).toHaveText("3 unread notifications");
  await expect(region).toHaveAttribute("aria-live", "polite");
});

test("C1 shows a dash when a count fails: Approvals", async ({ page }) => {
  await openFrame(page, APPROVALS, {
    choices: { overrides: { approvals: "partial" } },
  });
  const item = approvalsLink(page, ", count not loaded");
  await expect(item).toContainText("–");
  await expect(item).not.toContainText("0");
  await mainNav(page).getByRole("link", { name: "Analyses" }).focus();
  await page.keyboard.press("Tab");
  await expect(item).toBeFocused();
  await expect(page.getByRole("tooltip").first()).toHaveText(
    "Couldn't load the count",
  );
});

test("C1 shows a dash when a count fails: the bell drops its dot and says so", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, {
    choices: { overrides: { account: "error" } },
  });
  await expect(
    bell(page, "Notifications, unread count not loaded"),
  ).toBeVisible();
  await expect(
    dotOf(page, "Notifications, unread count not loaded"),
  ).toHaveCount(0);
  await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
});

test("C1 names the bell with the unread count: 2 unread with the dot", async ({
  page,
}) => {
  await openFrame(page, APPROVALS);
  await expect(bell(page, "Notifications, 2 unread")).toBeVisible();
  await expect(dotOf(page, "Notifications, 2 unread")).toHaveCount(1);
});

test("C1 names the bell with the unread count: none unread, no dot", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, {
    choices: { variants: { account: "none" } },
  });
  await expect(bell(page, "Notifications")).toBeVisible();
  await expect(dotOf(page, "Notifications")).toHaveCount(0);
});

test("C1 updates the rail when a membership changes", async ({ page }) => {
  await openFrame(page, APPROVALS, { choices: { open: true, release: "mvp" } });
  await page.evaluate(() => Reflect.set(window, "kept", "same page"));
  await expect(
    mainNav(page).getByRole("link", { name: "Settings" }),
  ).toBeVisible();
  const before = await mainNav(page).getByRole("link").allInnerTexts();
  await emit(page, "Membership changed");
  await expect(
    mainNav(page).getByRole("link", { name: "Settings" }),
  ).toBeVisible();
  expect(await mainNav(page).getByRole("link").allInnerTexts()).toEqual(before);
  expect(await page.evaluate(() => Reflect.get(window, "kept"))).toBe(
    "same page",
  );
  await expect(
    page.getByRole("button", { name: "North region, switch workspace" }),
  ).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`C1 shows live updates paused after the stream drops: at ${width}`, async ({
    page,
  }) => {
    await page.clock.install();
    await openFrame(page, APPROVALS, { width, choices: { open: true } });
    const pill = page
      .getByRole("banner")
      .getByText("Live updates paused")
      .locator("visible=true");
    await expect(pill).toHaveCount(0);
    await emit(page, "Stream dropped");
    await page.clock.runFor(PAUSE_MS - 1000);
    await expect(pill).toHaveCount(0);
    await page.clock.runFor(1000);
    await expect(pill).toBeVisible();
    if (width === 390) {
      const label = page
        .getByRole("banner")
        .getByText("Approvals", { exact: true });
      await expect(label.locator("visible=true")).toHaveCount(0);
    }
    await expect(page.locator(LIVE)).toHaveText(
      "Live updates paused. Counts may be out of date until CellScribe reconnects.",
    );
    await emit(page, "Stream restored");
    await expect(pill).toHaveCount(0);
    await expect(page.locator(LIVE)).toHaveText("Live updates are back.");
  });
}
// C1 §13 count and live criteria: AC7, AC8, AC9, AC10, AC23 and AC29 through the stored variants, scenarios and mock live events.

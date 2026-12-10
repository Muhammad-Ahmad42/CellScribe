import { expect, test } from "@playwright/test";

import {
  boxOf,
  CHECKLIST,
  expectNoSideways,
  openSetupPage,
  side,
  step,
  toast,
  withVariant,
} from "./checklist-kit";
import { NORTH, WIDTHS } from "./frame-kit";

const W = `/w/${NORTH}`;
const LOAD = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const STEPS = [
  ["Open Connect data", "/settings/data-sources", "Data sources"],
  ["Open Upload a first file", "/analyses/uploads", "Upload files"],
  ["Start Check data health", `/analyses/loads/${LOAD}`, /^Data health check/],
  ["Start Set the schedule", "/settings/schedules", /^Schedules/],
  [
    "Resume Review the action library",
    "/settings/action-library",
    "Action library",
  ],
  ["Start Invite the team", "/setup/invitations", "Invite your team"],
  ["Start Import sites and cells", "/settings/sites", /^Sites and cells/],
] as const;

test("B5 opens each step's page", async ({ page }) => {
  await openSetupPage(page, CHECKLIST, { choices: { release: "v1" } });
  for (const [name, path, title] of STEPS) {
    await page.getByRole("link", { name }).click();
    await page.waitForURL(`**${W}${path}?from=setup`);
    await expect(
      page.getByRole("main").getByRole("heading", { level: 1 }),
    ).toHaveText(title);
    await page.goBack();
    await expect(page.getByRole("link", { name })).toBeVisible();
  }
});

test("B5 opens Setup complete once the required steps are done", async ({
  page,
}) => {
  await openSetupPage(page, CHECKLIST, {
    choices: withVariant("setupRequiredDone"),
  });
  await page.getByRole("link", { name: "Finish setup" }).click();
  await page.waitForURL(`**${CHECKLIST}/complete`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Setup complete" }),
  ).toBeVisible();
});

test("B5 shows the ready banner once, and a reload does not repeat it", async ({
  page,
}) => {
  await openSetupPage(page, `${CHECKLIST}?created=1`);
  const banner = page.getByText("North region is ready.");
  await expect(banner).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${CHECKLIST}$`));
  await expect(banner).toBeVisible();
  await page.reload();
  await expect(step(page, "Connect data")).toBeVisible();
  await expect(banner).toHaveCount(0);
});

test("B5 skips a step, says so, and Undo puts it back", async ({ page }) => {
  await openSetupPage(page, CHECKLIST);
  const invite = step(page, "Invite the team");
  await invite.getByRole("button", { name: "Skip Invite the team" }).click();
  await expect(toast(page, "Step skipped · Invite the team")).toBeVisible();
  await expect(invite.getByText("Skipped", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    toast(page, "Step back on the checklist · Invite the team"),
  ).toBeVisible();
  await expect(invite.getByText("To do", { exact: true })).toBeVisible();
});

test("B5 copies the mailbox address to the clipboard", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openSetupPage(page, CHECKLIST);
  await side(page).getByRole("button", { name: "Copy the address" }).click();
  await expect(toast(page, "Address copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "kpi-reports@mail.cellscribe.example",
  );
});

test("B5 takes the keyboard in order, and a disabled button says why on focus", async ({
  page,
}) => {
  await openSetupPage(page, CHECKLIST, {
    choices: withVariant("setupNew"),
  });
  await page.getByRole("main").focus();
  const names: string[] = [];
  for (let press = 0; press < 11; press += 1) {
    await page.keyboard.press("Tab");
    names.push(
      await page.evaluate(
        () => document.activeElement?.textContent?.trim() ?? "",
      ),
    );
  }
  expect(names).toEqual([
    "Finish setup",
    "Start",
    "Start",
    "Start",
    "Start",
    "Start",
    "Skip",
    "Start",
    "Skip",
    "",
    "Open email agent settings",
  ]);
  await page.getByRole("button", { name: "Start Check data health" }).focus();
  await expect(page.getByRole("tooltip")).toHaveText(
    "Upload a first file first",
  );
});

test("B5 shows Access denied without settings.manage", async ({ page }) => {
  await openSetupPage(page, CHECKLIST, { choices: { rolePreset: "manager" } });
  await expect(
    page.getByRole("heading", { name: "You can't open this page" }),
  ).toBeVisible();
  await expect(step(page, "Connect data")).toHaveCount(0);
});

test("B5 keeps its place while the setup loads", async ({ page }) => {
  await page.addInitScript(() => {
    const held = { shift: 0 };
    Object.defineProperty(window, "layoutShift", { value: held });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        held.shift += Number(Reflect.get(entry, "value"));
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await openSetupPage(page, CHECKLIST, {
    choices: { overrides: { workspaces: "slow" } },
  });
  await expect(step(page, "Connect data")).toBeVisible();
  const shift = await page.evaluate(
    () => (Reflect.get(window, "layoutShift") as { shift: number }).shift,
  );
  expect(shift).toBeLessThan(0.1);
});

test("B5 at the test widths", async ({ page }) => {
  for (const width of WIDTHS) {
    await openSetupPage(page, CHECKLIST, { width });
    const first = await boxOf(page, step(page, "Connect data"));
    const last = await boxOf(page, step(page, "Invite the team"));
    const mailbox = await boxOf(page, side(page));
    const finish = await boxOf(
      page,
      page.getByRole("button", { name: "Finish setup" }),
    );
    const main = await boxOf(page, page.getByRole("main"));
    await expectNoSideways(page);
    if (width >= 1280) {
      expect(mailbox.y).toBe(first.y);
      expect(mailbox.x).toBeGreaterThan(first.x + first.width);
    } else {
      expect(mailbox.y).toBeGreaterThan(last.y + last.height);
      expect(Math.round(mailbox.width)).toBe(Math.round(first.width));
    }
    if (width === 1920) expect(mailbox.width).toBe(368);
    const states = await page
      .getByText("State", { exact: true })
      .evaluateAll((labels) =>
        labels.map((label) => Math.round(label.getBoundingClientRect().x)),
      );
    expect(states).toHaveLength(6);
    expect(new Set(states).size).toBe(1);
    const padding = width >= 1280 ? 28 : width >= 768 ? 24 : 16;
    expect(Math.round(first.x - main.x)).toBe(padding);
    const open = await boxOf(
      page,
      step(page, "Connect data").getByRole("link"),
    );
    const inner = main.width - 2 * padding;
    if (width < 768) {
      expect(Math.round(finish.width)).toBe(Math.round(inner));
      expect(Math.round(open.width)).toBe(Math.round(inner - 2 * 18 - 2));
    } else {
      expect(finish.width).toBeLessThan(inner / 2);
      expect(Math.round(open.x + open.width)).toBe(
        Math.round(first.x + first.width - 19),
      );
    }
  }
});
// B5 in the browser (AC3, AC5, AC7, AC8, AC12): each step's page, Finish, the banner, skips, the copy, the keyboard, A8 and the widths.

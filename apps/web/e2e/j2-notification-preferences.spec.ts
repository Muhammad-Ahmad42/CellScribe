import { expect, type Page, test } from "@playwright/test";

import { type Choices, openFrame, seriousViolations, SOUTH } from "./frame-kit";

const PATH = "/account/notification-preferences";
const MANAGER: Choices = { rolePreset: "manager", release: "mvp" };

const switchOf = (page: Page, event: string) =>
  page.getByRole("switch", { name: `${event}, email` });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

async function open(page: Page, width: number, choices: Choices = {}) {
  await openFrame(page, PATH, { width, choices: { ...MANAGER, ...choices } });
  await expect(
    page.getByRole("heading", { level: 1, name: "Notification preferences" }),
  ).toBeVisible();
}

for (const width of [1440, 390]) {
  test.describe(`J2 at ${width}`, () => {
    test(`J2 saves a change at ${width}`, async ({ page }) => {
      await open(page, width);
      const reports = switchOf(page, "Reports");
      await expect(reports).toBeChecked();
      await reports.click();
      await expect(reports).not.toBeChecked();
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(
        page.getByText("Notification preferences saved").first(),
      ).toBeVisible();
      await expect(page.getByText("Applies to North region")).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    });

    test(`J2 passes accessibility checks at ${width}`, async ({ page }) => {
      await open(page, width);
      await expect(switchOf(page, "Alerts")).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  });
}

test("J2 opens the workspace the address names", async ({ page }) => {
  await openFrame(page, `${PATH}?workspace=${SOUTH}`, { choices: MANAGER });
  await expect(page.getByText("Applies to South region")).toBeVisible();
  await expect(page.getByRole("switch")).toHaveCount(2);
});

test("J2 keeps the changes after a failed save", async ({ page }) => {
  await open(page, 1440, { variants: { account: "preferencesSaveFails" } });
  await switchOf(page, "Alerts").click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByText("Couldn't save your notification settings.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(switchOf(page, "Alerts")).not.toBeChecked();
});

test("J2 locks service alerts for workspace admins", async ({ page }) => {
  await open(page, 1440, {
    variants: { account: "preferencesWorkspaceAdmin" },
  });
  const locked = switchOf(page, "Service alerts");
  await expect(locked).toBeChecked();
  await expect(locked).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByText("Always on for workspace admins")).toBeVisible();
});
// J2's flow in the browser at 1440 and 390: a save with its toast, the address's workspace, a failed save, the locked row and axe.

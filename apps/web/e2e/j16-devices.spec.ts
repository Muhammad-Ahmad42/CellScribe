import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const DEVICES = `/w/${NORTH}/settings/devices`;
const CODE = "K7Q2-M9XD";
const OPEN: Choices = {
  release: "v1",
  rolePreset: "workspace_admin",
  clock: "referenceMorning",
};

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

async function codeOnPage(page: Page) {
  return page.evaluate(
    (code) =>
      document.body.innerText.includes(code) ||
      [...document.querySelectorAll("input")].some((box) => box.value === code),
    CODE,
  );
}

test.describe("J16 · Devices", () => {
  test("J16 lists the devices and issues a code once at 1440 and 390", async ({
    page,
  }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, DEVICES, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Devices" }),
      ).toBeVisible();
      await expect(
        page.getByText("Pixel 8").filter({ visible: true }).first(),
      ).toBeVisible();
      await page.getByRole("button", { name: "Issue a code" }).click();
      await page.getByRole("button", { name: "Issue code" }).click();
      await expect(page.getByText("Choose a person.")).toBeVisible();
      await page.getByRole("combobox", { name: "Owner" }).click();
      await page.getByRole("option", { name: "Hamza Qureshi" }).click();
      await page.getByRole("button", { name: "Issue code" }).click();
      const field = page.getByLabel("One-time code");
      await expect(field).toHaveValue(CODE);
      await expect(
        page.getByText("It works once and won't be shown again."),
      ).toBeVisible();
      await noSideways(page);
      await page.getByRole("button", { name: "I've shared it" }).click();
      await expect(field).toHaveCount(0);
      expect(await codeOnPage(page)).toBe(false);
      await expect(
        page.getByRole("button", { name: "Issue a code" }),
      ).toBeFocused();
    }
  });

  test("J16 revokes a device after confirming", async ({ page }) => {
    await openFrame(page, DEVICES, { choices: OPEN });
    const revoke = page.getByRole("button", {
      name: "Revoke Hamza Qureshi's Pixel 8",
    });
    await revoke.click();
    const confirm = page.getByRole("button", { name: "Revoke device" });
    await expect(confirm).toHaveAttribute("aria-disabled", "true");
    await page.getByRole("button", { name: "Keep the device" }).click();
    await expect(revoke).toBeFocused();
    await revoke.click();
    await page
      .getByLabel("Type Hamza Qureshi to confirm")
      .fill("Hamza Qureshi");
    await confirm.click();
    await expect(
      page.getByText("Device revoked · Hamza Qureshi's Pixel 8"),
    ).toBeVisible();
    await expect(revoke).toHaveCount(0);
  });

  test("J16 shows cards on a phone", async ({ page }) => {
    await openFrame(page, DEVICES, { width: 390, choices: OPEN });
    await expect(page.getByRole("table")).toBeHidden();
    const list = page.getByRole("list", { name: "Enrolled devices" });
    await expect(list.getByRole("listitem").first()).toBeVisible();
    await expect(list.getByText("Owner: Hamza Qureshi")).toBeVisible();
    await noSideways(page);
  });

  test("J16 explains the disabled actions without the right", async ({
    page,
  }) => {
    await openFrame(page, DEVICES, {
      choices: { ...OPEN, rolePreset: "manager" },
    });
    const issue = page.getByRole("button", { name: "Issue a code" });
    await expect(issue).toHaveAttribute("aria-disabled", "true");
    await issue.focus();
    await expect(issue).toBeFocused();
    await expect(issue).toHaveAccessibleDescription(
      "Issuing a code needs the Workspace admin role.",
    );
  });

  test("J16 passes accessibility checks in both themes", async ({ page }) => {
    for (const [width, theme] of [
      [1440, "dark"],
      [390, "light"],
    ] as const) {
      await openFrame(page, DEVICES, { width, choices: OPEN, theme });
      await expect(
        page.getByText("Pixel 8").filter({ visible: true }).first(),
      ).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    }
  });

  test("J16 is not found with the flag off", async ({ page }) => {
    await openFrame(page, DEVICES, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
// Browser tests of J16: the code shown once at 1440 and 390, revoking after O13, phone cards, disabled actions, both themes, the flag off.

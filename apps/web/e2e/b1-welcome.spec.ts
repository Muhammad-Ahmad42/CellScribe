import { expect, test } from "@playwright/test";

import { openFrame, ORGANISATION } from "./frame-kit";
import {
  ADMIN,
  atEachWidth,
  expectCardFits,
  expectNoSeriousViolations,
  openSetup,
  PATHS,
} from "./setup-kit";

test("B1 opens Organisation details from Start setup", async ({ page }) => {
  await openSetup(page, PATHS.welcome);
  await page.getByRole("link", { name: "Start setup" }).click();
  await page.waitForURL(`**${PATHS.organisation}`);
  await expect(
    page.getByRole("heading", { level: 1, name: /Organisation details/ }),
  ).toBeVisible();
});

test("B1 opens from the root for a first admin", async ({ page }) => {
  await openFrame(page, "/", { choices: ADMIN });
  await page.waitForURL(`**${PATHS.welcome}`);
  await expect(
    page.getByRole("heading", { level: 1, name: /^Welcome, / }),
  ).toBeVisible();
  expect(page.url()).toContain(ORGANISATION);
});

test("B1 shows Access denied without organisations.manage", async ({
  page,
}) => {
  await openSetup(page, PATHS.welcome, { choices: { rolePreset: "manager" } });
  await expect(
    page.getByRole("heading", { name: "You can't open this page" }),
  ).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(PATHS.welcome);
});

test("B1 signs out to Sign in", async ({ page }) => {
  await openSetup(page, PATHS.welcome);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/sign-in");
});

test("B1 shows the steps and the organisation's workspaces", async ({
  page,
}) => {
  await openSetup(page, PATHS.welcome, {
    choices: { variants: { workspaces: "organisationWithWorkspaces" } },
  });
  await expect(page.getByRole("list", { name: "Setup steps" })).toBeVisible();
  await expect(page.getByText("already has 2 workspaces")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Manage workspaces" }),
  ).toBeVisible();
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test(`B1 passes accessibility checks in both themes: ${theme} at ${width}`, async ({
      page,
    }) => {
      await openSetup(page, PATHS.welcome, { theme, width });
      await page.getByRole("link", { name: "Start setup" }).waitFor();
      await expectNoSeriousViolations(page);
    });
  }
}

test("B1 at the test widths", async ({ page }) => {
  await atEachWidth(page, PATHS.welcome, async (width) => {
    await expect(page.getByRole("link", { name: "Start setup" })).toBeVisible();
    await expectCardFits(page, width);
  });
});
// B1's flows (AC3 to AC6), its Q1 line, accessibility in both themes (AC8) and the six test widths (AC9).

import { expect, type Page, test } from "@playwright/test";

import { ORGANISATION } from "./frame-kit";
import {
  atEachWidth,
  expectCardFits,
  expectNoSeriousViolations,
  openSetup,
  PATHS,
} from "./setup-kit";

const SAVED = { variants: { workspaces: "organisationDetailsSaved" } };
const create = (page: Page) =>
  page.getByRole("button", { name: "Create the workspace" });

async function fillAll(page: Page) {
  await page.getByLabel("Workspace name").fill("North region");
  await page.getByLabel("Region").fill("North");
  await page.getByLabel("Mailbox address").fill("kpi-reports");
  await page.getByRole("combobox", { name: "Time zone" }).click();
  await page.getByRole("option", { name: /^Asia\/Riyadh/ }).click();
}

test("B3 opens the new workspace's checklist after creating it", async ({
  page,
}) => {
  await openSetup(page, PATHS.workspace, { choices: SAVED });
  await fillAll(page);
  await create(page).click();
  await page.waitForURL(/\/w\/[^/]+\/setup\?created=1$/);
});

test("B3 keeps the typed values when the address is taken", async ({
  page,
}) => {
  await openSetup(page, PATHS.workspace, {
    choices: { variants: { workspaces: "mailboxTaken" } },
  });
  await page.getByLabel("Operator name").fill("Sample Telecom");
  await fillAll(page);
  await create(page).click();
  await expect(
    page.getByText("That address is taken. Try another."),
  ).toBeVisible();
  await expect(page.getByLabel("Mailbox address")).toHaveValue("kpi-reports");
});

test("B3 returns to Workspaces when opened from there", async ({ page }) => {
  await openSetup(page, `${PATHS.workspace}?from=workspaces`, {
    choices: SAVED,
  });
  await expect(page.getByText("Step 2 of 3")).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.waitForURL(`**/org/${ORGANISATION}/workspaces`);
});

test("B3 shows Access denied without workspaces.manage", async ({ page }) => {
  await openSetup(page, PATHS.workspace, {
    choices: { rolePreset: "manager" },
  });
  await expect(
    page.getByRole("heading", { name: "You can't open this page" }),
  ).toBeVisible();
});

test("B3 shows the creating status while the request runs", async ({
  page,
}) => {
  await openSetup(page, PATHS.workspace, {
    choices: { ...SAVED, overrides: { workspaces: "slow" } },
  });
  await fillAll(page);
  await create(page).click();
  await expect(create(page)).toHaveAttribute("aria-busy", "true");
  await expect(page.getByText("Creating the workspace")).toBeAttached();
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test(`B3 passes accessibility checks in both themes: ${theme} at ${width}`, async ({
      page,
    }) => {
      await openSetup(page, PATHS.workspace, { theme, width });
      await create(page).waitFor();
      await create(page).click();
      await page.getByText("Enter a name for the workspace").waitFor();
      await expectNoSeriousViolations(page);
    });
  }
}

test("B3 at the test widths", async ({ page }) => {
  await atEachWidth(page, PATHS.workspace, async (width) => {
    await expect(create(page)).toBeVisible();
    await expectCardFits(page, width);
  });
});
// B3's flows (AC8 to AC10), the taken address, the working state, accessibility in both themes (AC11) and the test widths (AC12).

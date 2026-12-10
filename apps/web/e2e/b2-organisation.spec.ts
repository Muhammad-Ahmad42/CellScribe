import { expect, type Page, test } from "@playwright/test";

import {
  atEachWidth,
  chooseCountry,
  expectCardFits,
  expectNoSeriousViolations,
  openSetup,
  PATHS,
} from "./setup-kit";

const save = (page: Page) =>
  page.getByRole("button", { name: "Save and continue" });

test("B2 saves the details and opens Create workspace", async ({ page }) => {
  await openSetup(page, PATHS.organisation);
  await expect(page.getByLabel("Organisation name")).toHaveValue(
    "Sample Telecom",
  );
  await page.getByRole("radio", { name: /^Operator/ }).check();
  await chooseCountry(page);
  await save(page).click();
  await page.waitForURL(`**${PATHS.workspace}`);
  await expect(page.getByText("Step 2 of 3")).toBeVisible();
});

test("B2 keeps the typed values when the save fails", async ({ page }) => {
  await openSetup(page, PATHS.organisation, {
    choices: { variants: { workspaces: "saveError" } },
  });
  await page.getByRole("radio", { name: /^Managed service provider/ }).check();
  await chooseCountry(page);
  await save(page).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Couldn't save the details. Nothing you typed was lost.",
  );
  await expect(
    page.getByRole("radio", { name: /^Managed service provider/ }),
  ).toBeChecked();
});

test("B2 shows the error state under scenario error", async ({ page }) => {
  await openSetup(page, PATHS.organisation, {
    choices: { overrides: { workspaces: "error" } },
  });
  await expect(
    page.getByText("Couldn't load the organisation details"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

test("B2 shows the loading card under scenario slow", async ({ page }) => {
  await openSetup(page, PATHS.organisation, {
    choices: { overrides: { workspaces: "slow" } },
  });
  await expect(page.getByRole("status", { name: /Loading/ })).toBeVisible();
  await expect(page.getByLabel("Organisation name")).toBeVisible();
});

test("B2 opened from settings has no step line and saves in place", async ({
  page,
}) => {
  await openSetup(page, `${PATHS.organisation}?from=settings`, {
    choices: { variants: { workspaces: "organisationDetailsSaved" } },
  });
  await expect(page.getByText("Step 1 of 3")).toHaveCount(0);
  await page.getByLabel("Organisation name").fill("Sample Telecom Group");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Details saved").first()).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(PATHS.organisation);
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    for (const withErrors of [false, true]) {
      test(`B2 passes accessibility checks in both themes: ${theme} at ${width}${withErrors ? " with errors" : ""}`, async ({
        page,
      }) => {
        await openSetup(page, PATHS.organisation, { theme, width });
        await save(page).waitFor();
        if (withErrors) {
          await save(page).click();
          await page.getByText("Choose the type of organisation").waitFor();
        }
        await expectNoSeriousViolations(page);
      });
    }
  }
}

test("B2 at the test widths", async ({ page }) => {
  await atEachWidth(page, PATHS.organisation, async (width) => {
    await expect(save(page)).toBeVisible();
    await expectCardFits(page, width);
  });
});
// B2's flows (AC7, AC11), its failed save and error states, accessibility with and without errors (AC10) and the test widths (AC12).

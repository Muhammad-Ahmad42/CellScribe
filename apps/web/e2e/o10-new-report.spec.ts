import { expect, type Page, test } from "@playwright/test";

import { NORTH, openFrame } from "./frame-kit";

const REPORTS = `/w/${NORTH}/reports`;
const CHOICES = { release: "v1", clock: "referenceMorning" };

const dialogOf = (page: Page) =>
  page.getByRole("dialog", { name: "Create a report" });

async function openO10(page: Page, width: number) {
  await openFrame(page, REPORTS, { width, choices: CHOICES, theme: "dark" });
  await page.getByRole("button", { name: "Create a report" }).first().click();
  const dialog = dialogOf(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

for (const width of [1440, 390]) {
  test.describe(`O10 · New report at ${width}`, () => {
    test(`O10 opens with its defaults at ${width}`, async ({ page }) => {
      const dialog = await openO10(page, width);
      await expect(dialog.getByLabel("First day")).toHaveValue("2026-11-17");
      await expect(
        dialog.getByRole("radio", { name: "All cells" }),
      ).toBeChecked();
      await expect(
        dialog.getByRole("radio", { name: "All KPIs" }),
      ).toBeChecked();
    });

    test(`O10 creates a report and closes at ${width}`, async ({ page }) => {
      const dialog = await openO10(page, width);
      await dialog.getByRole("button", { name: "Create the report" }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByText(/Report created ·/).first()).toBeVisible();
    });

    test(`O10 keeps its draft at ${width}`, async ({ page }) => {
      const dialog = await openO10(page, width);
      await dialog.getByRole("radio", { name: "Chosen cells" }).check();
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await page
        .getByRole("button", { name: "Create a report" })
        .first()
        .click();
      await expect(dialogOf(page)).toContainText("Your last choices are back.");
    });
  });
}
// O10's flow specs (O10 §13): the drawer opening from Reports with its defaults, a create that closes it, and its draft, at 1440 and 390.

import { expect, test } from "@playwright/test";

import { openFrame, seriousViolations } from "./frame-kit";
import {
  COMPLAINTS,
  complaintPath,
  F8_CHOICES,
  f8With,
  HARBOUR,
  listTitle,
  placeTitle,
} from "./f8-kit";

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test.describe(`F8 passes accessibility checks in both themes: ${theme} at ${width}`, () => {
      test("list", async ({ page }) => {
        await openFrame(page, COMPLAINTS, {
          width,
          theme,
          choices: F8_CHOICES,
        });
        await expect(listTitle(page)).toBeVisible();
        await expect(page.getByRole("article").first()).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("complaint and editor", async ({ page }) => {
        await openFrame(page, complaintPath(HARBOUR), {
          width,
          theme,
          choices: F8_CHOICES,
        });
        await expect(placeTitle(page, "Harbour Road, Old Town")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
        await page.getByRole("button", { name: "Edit" }).click();
        await expect(
          page.getByRole("textbox", { name: "Reply text" }),
        ).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("empty", async ({ page }) => {
        const empty = f8With({ scenario: "empty" });
        await openFrame(page, COMPLAINTS, { width, theme, choices: empty });
        await expect(
          page.getByText("No complaints assigned to you"),
        ).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });

      test("stale", async ({ page }) => {
        const stale = f8With({ scenario: "stale" });
        await openFrame(page, complaintPath(HARBOUR), {
          width,
          theme,
          choices: stale,
        });
        await expect(page.getByText("Stale data.")).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    });
  }
}
// F8's accessibility checks (F8 AC17): axe on the list, the complaint, the editor and its empty and stale states, in both themes.

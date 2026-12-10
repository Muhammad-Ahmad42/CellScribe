import { expect, type Page, test } from "@playwright/test";

import {
  ANALYSES,
  maxBlurStack,
  openFrame,
  seriousViolations,
  WIDTHS,
} from "./frame-kit";

const RESULTS = `${ANALYSES}/019a8c3a-4e65-7f76-b087-c19daebfc005`;
const DESIGNED = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};
const FORM = 460;
const PHONE = 390;
const PHONE_FORM = 350;

const trigger = (page: Page) =>
  page.getByRole("button", { name: "Export the report as a PDF" });
const dialogOf = (page: Page) =>
  page.getByRole("dialog", { name: "Export the report" });

async function openO9(page: Page, width = 1440, theme = "dark") {
  await openFrame(page, RESULTS, { width, choices: DESIGNED, theme });
  await expect(page.getByText("Sent 07:00").first()).toBeVisible();
  await trigger(page).click();
  const dialog = dialogOf(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe("O9 · Export", () => {
  test("O9 opens with PDF and Light from G2 and E6", async ({ page }) => {
    const dialog = await openO9(page);
    await expect(dialog.getByRole("radio", { name: "PDF" })).toBeChecked();
    await expect(dialog.getByRole("radio", { name: "PDF" })).toBeFocused();
    await expect(dialog.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(dialog).toContainText("Daily KPI report · 17 Nov");
  });

  test("O9 downloads a dark PDF and returns focus", async ({ page }) => {
    const dialog = await openO9(page);
    await dialog.getByRole("button", { name: "Dark" }).click();
    const download = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Download PDF" }).click();
    expect((await download).suggestedFilename()).toBe(
      "Daily KPI report 17 Nov (dark).pdf",
    );
    await expect(
      page.getByText("PDF downloaded · Daily KPI report · 17 Nov").first(),
    ).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test("O9 shows the banner for a failed export and keeps the choices", async ({
    page,
  }) => {
    await openFrame(page, RESULTS, {
      choices: {
        ...DESIGNED,
        variants: { ...DESIGNED.variants, reports: "exportTooLarge" },
      },
    });
    await trigger(page).click();
    const dialog = dialogOf(page);
    await dialog.getByRole("button", { name: "Dark" }).click();
    await dialog.getByRole("button", { name: "Download PDF" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "This report is too large to export at once.",
    );
    await expect(dialog.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  for (const width of WIDTHS) {
    test(`O9 at the test widths: ${width}`, async ({ page }) => {
      const dialog = await openO9(page, width);
      const expected = width === PHONE ? PHONE_FORM : FORM;
      await expect
        .poll(async () => Math.round((await dialog.boundingBox())?.width ?? 0))
        .toBe(expected);
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      expect(sideways).toBe(false);
      expect(await maxBlurStack(page)).toBeLessThanOrEqual(2);
      if (width === PHONE) {
        const cancel = await dialog
          .getByRole("button", { name: "Cancel" })
          .boundingBox();
        const go = await dialog
          .getByRole("button", { name: "Download PDF" })
          .boundingBox();
        expect(cancel?.y ?? 0).toBeLessThan(go?.y ?? 0);
        expect(Math.round(cancel?.width ?? 0)).toBe(Math.round(go?.width ?? 1));
      }
    });
  }

  for (const theme of ["dark", "light"]) {
    test(`O9 passes accessibility checks in both themes: ${theme}`, async ({
      page,
    }) => {
      const dialog = await openO9(page, 1440, theme);
      expect(await seriousViolations(page)).toEqual([]);
      await dialog.getByRole("radio", { name: "Excel" }).click();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
});
// Browser tests of O9 over E6: its defaults, a dark PDF with focus back, a failure banner, the six widths and axe in both themes.

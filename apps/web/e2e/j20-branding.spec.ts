import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const BRANDING = `/w/${NORTH}/settings/branding`;
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "mvp" };

const open = (page: Page, width = 1440, choices: Choices = {}) =>
  openFrame(page, BRANDING, { width, choices: { ...ADMIN, ...choices } });

const preview = (page: Page) =>
  page.getByRole("region", { name: "Report preview" });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

async function chooseDrawnLogo(page: Page, width: number, height: number) {
  await page.evaluate(
    async ([w, h]) => {
      const canvas = document.createElement("canvas");
      canvas.width = w ?? 0;
      canvas.height = h ?? 0;
      const blob = await new Promise<Blob | null>((done) =>
        canvas.toBlob(done, "image/png"),
      );
      if (!blob) return;
      const transfer = new DataTransfer();
      transfer.items.add(
        new File([blob], "logo-wide.png", { type: "image/png" }),
      );
      const input = document.querySelector<HTMLInputElement>(
        'input[type="file"][aria-label="Choose a PNG or JPEG logo"]',
      );
      if (!input) return;
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    },
    [width, height],
  );
}

test.describe("J20 · Branding", () => {
  for (const width of [1440, 390]) {
    test(`J20 at ${width}: the card, the preview and no sideways scroll`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Branding", level: 1 }),
      ).toBeVisible();
      await expect(
        page.getByRole("textbox", { name: "Name on reports" }),
      ).toHaveValue("Sample Telecom");
      await expect(page.getByText("sample-telecom.png")).toBeVisible();
      await expect(preview(page).getByText("Sample Telecom")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Replace the logo" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J20 caps a wide logo at 160 pixels", async ({ page }) => {
    await open(page, 1440, { scenario: "empty" });
    await expect(
      page.getByRole("button", { name: "Choose a file" }),
    ).toBeVisible();
    await chooseDrawnLogo(page, 400, 80);
    await expect(
      page.getByText("Ready to save", { exact: true }),
    ).toBeVisible();
    const logo = preview(page).locator("img");
    await expect(logo).toHaveAttribute("src", /^blob:/);
    const box = await logo.boundingBox();
    expect(Math.round(box?.width ?? 0)).toBe(160);
    expect(Math.round(box?.height ?? 0)).toBe(40);
    await expect(
      preview(page).getByText("Showing changes not saved yet."),
    ).toBeVisible();
  });

  test("J20 removes the logo after confirming", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Remove the logo" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Remove the logo?" });
    await expect(dialog).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    await dialog.getByRole("button", { name: "Remove the logo" }).click();
    await expect(page.getByText("Logo removed")).toBeVisible();
    await expect(preview(page).locator("img")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Choose a file" }),
    ).toBeFocused();
  });
});
// Browser tests of J20: the page at 1440 and 390 with axe, a wide logo capped at 160 × 40, and removing the logo through O13.

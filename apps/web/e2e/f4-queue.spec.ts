import { expect, test } from "@playwright/test";

import {
  F4_CHOICES,
  f4With,
  JOBS,
  queueTitle,
  rounded,
  sideways,
} from "./f4-kit";
import { openFrame, WIDTHS } from "./frame-kit";

test.describe("F4 · Processing queue", () => {
  test("F4 keeps its state filter in the URL", async ({ page }) => {
    await openFrame(page, JOBS, { choices: F4_CHOICES });
    await expect(queueTitle(page)).toBeVisible();
    await page.getByRole("button", { name: "Failed · 1" }).click();
    await expect(page).toHaveURL(/\?state=failed$/);
    await expect(page.getByRole("table").getByRole("row")).toHaveCount(2);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Failed · 1" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "All · 8" }).click();
    await expect(page).not.toHaveURL(/state=/);
    await page.goto(`${JOBS}?state=bogus`);
    await expect(page.getByRole("button", { name: "All · 8" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("F4 shows Access denied without jobs.read", async ({ page }) => {
    await openFrame(page, JOBS, {
      choices: f4With({ rolePreset: "care_agent" }),
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
  });

  test("F4 retries a failed job and moves focus to its label", async ({
    page,
  }) => {
    await openFrame(page, JOBS, { choices: F4_CHOICES });
    await expect(queueTitle(page)).toBeVisible();
    await page
      .getByRole("button", { name: "Retry Load a file" })
      .first()
      .click();
    await expect(page.getByText("Retry queued · Load a file")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Failed · 0" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Retry Load a file" }),
    ).toHaveCount(0);
    await expect(page.locator("#job-row-label-1838")).toBeFocused();
  });

  for (const width of [...WIDTHS, 320]) {
    test(`F4 at the test widths: ${width}`, async ({ page }) => {
      await openFrame(page, JOBS, { width, choices: F4_CHOICES });
      await expect(queueTitle(page)).toBeVisible();
      await expect(
        page.getByRole("complementary", { name: "Files in progress" }),
      ).toBeVisible();
      expect(await sideways(page)).toBe(0);
      const frame = await rounded(page, "main section");
      const side = await rounded(page, "main aside");
      if (width >= 1280) expect(side?.y).toBe(frame?.y);
      else expect(side?.y ?? 0).toBeGreaterThan(frame?.y ?? 0);
      const table = page.getByRole("table");
      if (width < 768) {
        await expect(table).toBeHidden();
        await expect(
          page.getByRole("list").getByRole("link", { name: "Analyse a day" }),
        ).toBeVisible();
      } else {
        await expect(table).toBeVisible();
      }
    });
  }
});
// F4's browser tests: its filter in the URL, access denied, a retry with focus on the label, and the layout at the test widths.

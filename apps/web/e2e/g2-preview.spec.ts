import { expect, test } from "@playwright/test";

import { NORTH, openFrame } from "./frame-kit";

const REPORT = `/w/${NORTH}/reports/019a8c5a-1b32-7c43-8d54-9e65af7b8c90`;
const DESIGNED = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

for (const width of [1440, 390]) {
  test(`G2 shows the report, scrolls a sheet inside its frame and opens a figure at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, REPORT, { width, choices: DESIGNED });
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Daily KPI report · 17 Nov",
      }),
    ).toBeVisible();
    await expect(page.getByText("Sample Telecom")).toBeVisible();
    await expect(page.getByText("Showing 9 of 9 rows")).toBeVisible();
    const scrolls = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(scrolls).toBe(true);
    await page.getByRole("tab", { name: "Notes" }).click();
    await expect(page).toHaveURL(/[?&]sheet=notes/);
    await page
      .getByRole("button", { name: "51.5%, open its source" })
      .first()
      .click();
    await expect(page).toHaveURL(/[?&]figure=[^&]+/);
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).not.toHaveURL(/[?&]figure=/);
  });
}
// Browser flow of G2 (G2 §13): the report, no sideways page scroll, the Notes tab in the address and a figure's source, at 1440 and 390.

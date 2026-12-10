import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame } from "./frame-kit";

const PACKS = `/w/${NORTH}/compliance-packs`;
const WEEK46 = "019a8d16-7d8e-7f90-a1b2-c3d4e5f60718";
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

const withVariant = (variant: string): Choices => ({
  ...OPEN,
  variants: { ...OPEN.variants, reports: variant },
});

test.describe("G3 · Compliance packs", () => {
  test("G3 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, PACKS, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Compliance packs" }),
      ).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: "Packs" }),
      ).toBeVisible();
      await expect(page.getByText("Waiting for A manager")).toBeVisible();
      await expect(
        page.getByRole("region", { name: "Regulator KPIs" }),
      ).toBeVisible();
      await noSideways(page);
    }
    await expect(
      page.getByRole("table", { name: "Cells pulling the average down" }),
    ).toBeHidden();
  });

  test("G3 selects a pack and a KPI through the URL", async ({ page }) => {
    await openFrame(page, `${PACKS}?pack=${WEEK46}&kpi=3`, { choices: OPEN });
    await expect(page.getByText("NR_0412_2").first()).toBeVisible();
    await page.reload();
    await expect(page.getByText("NR_0412_2").first()).toBeVisible();
  });

  test("G3 sends a pack for approval", async ({ page }) => {
    await openFrame(page, `${PACKS}?pack=${WEEK46}`, {
      choices: withVariant("packDraft"),
    });
    await page.getByRole("button", { name: "Send for approval" }).click();
    await expect(page.getByText(/^Sent for approval · /)).toBeVisible();
    await expect(page.getByText("Waiting for A manager")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Edit the cover note" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  test("G3 approves a pack through O6", async ({ page }) => {
    await openFrame(page, `${PACKS}?pack=${WEEK46}`, { choices: OPEN });
    await page.getByRole("button", { name: /^Approve and send/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page.getByText("Waiting for A manager")).toBeVisible();
    await dialog
      .getByRole("button", { name: /^Approve and send the pack/ })
      .click();
    await expect(page.getByText(/^Compliance pack approved · /)).toBeVisible();
    await expect(page.getByText(/^Sent on /)).toBeVisible();
  });

  test("G3 rejects a pack with a reason", async ({ page }) => {
    await openFrame(page, `${PACKS}?pack=${WEEK46}`, { choices: OPEN });
    await page.getByRole("button", { name: "Reject", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("radio").first().check();
    await dialog
      .getByRole("button", { name: /^Reject/ })
      .last()
      .click();
    await expect(page.getByText(/rejected this pack/)).toBeVisible();
  });

  test("G3 shows Access denied without compliance_packs.read", async ({
    page,
  }) => {
    await openFrame(page, PACKS, {
      choices: { ...OPEN, overrides: { reports: "no_permission" } },
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
  });

  test("G3 gives Page not found with its flag off", async ({ page }) => {
    await openFrame(page, PACKS, { choices: { ...OPEN, release: "mvp" } });
    await expect(page.getByText(/Page not found/i).first()).toBeVisible();
  });
});
// Browser tests of G3: the page at 1440 and 390, the address, send for approval, O6, O7, access denied and the flag off.

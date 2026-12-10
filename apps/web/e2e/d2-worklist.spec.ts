import { expect, type Page, test } from "@playwright/test";

import { NORTH, openFrame, seriousViolations } from "./frame-kit";

const WORKLIST = `/w/${NORTH}/issues`;
const CHOICES = {
  release: "v1",
  rolePreset: "engineer",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const table = (page: Page) =>
  page.getByRole("table", { name: /Issues on 17 Nov 2026/ });

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test("D2 restores its view from the address", async ({ page }) => {
  await openFrame(page, `${WORKLIST}?severity=critical&sort=cell`, {
    choices: CHOICES,
  });
  await expect(table(page)).toBeVisible();
  await expect(page.getByLabel("Severity", { exact: true })).toHaveText("Critical");
  const sorted = table(page).getByRole("columnheader", { name: "Cell" });
  await expect(sorted).toHaveAttribute("aria-sort", "ascending");
});

test("D2 moves through the worklist with j, k and o", async ({ page }) => {
  await openFrame(page, WORKLIST, { choices: CHOICES });
  const rows = table(page).getByRole("row");
  await rows.nth(2).click({ position: { x: 600, y: 10 } });
  await expect(page).toHaveURL(/issue=019a8c3e-5f12/);
  await expect(
    page.getByRole("complementary", { name: "Issue preview" }),
  ).toBeVisible();
  await page.keyboard.press("j");
  await expect(rows.nth(3)).toBeFocused();
  await expect(page).toHaveURL(/issue=019a8c3e-6a23/);
  await page.keyboard.press("k");
  await expect(rows.nth(2)).toBeFocused();
  await expect(page).toHaveURL(/issue=019a8c3e-5f12/);
  await page.keyboard.press("o");
  await page.waitForURL(/\/issues\/019a8c3e-5f12/);
});

test("D2 previews an issue without leaving the list", async ({ page }) => {
  await openFrame(page, WORKLIST, { choices: CHOICES });
  const row = table(page).getByRole("row").nth(2);
  await row.focus();
  await page.keyboard.press("Enter");
  const preview = page.getByRole("complementary", { name: "Issue preview" });
  await expect(preview.getByText("4,812 failed")).toBeVisible();
  await preview.getByRole("button", { name: "Close the preview" }).click();
  await expect(page).not.toHaveURL(/issue=/);
  await expect(row).toBeFocused();
});

test("D2 shows issue cards on a phone", async ({ page }) => {
  await openFrame(page, WORKLIST, { width: 390, choices: CHOICES });
  const cards = page.getByRole("list", { name: "Worklist" });
  await expect(cards).toBeVisible();
  await expect(table(page)).toBeHidden();
  await cards.getByRole("checkbox", { name: "Select NR_0412_2" }).check();
  await expect(
    page.getByRole("toolbar", { name: "Bulk actions" }),
  ).toBeVisible();
  await noSideways(page);
});

test("D2 is not found with the flag off", async ({ page }) => {
  await openFrame(page, WORKLIST, { choices: { ...CHOICES, release: "mvp" } });
  await expect(page.getByText("Page not found").first()).toBeVisible();
  await expect(table(page)).toHaveCount(0);
});

for (const width of [1440, 390]) {
  test(`D2 passes accessibility checks: ${width}`, async ({ page }) => {
    await openFrame(page, WORKLIST, { width, choices: CHOICES });
    await expect(
      page.getByText("NR_0412_2").filter({ visible: true }).first(),
    ).toBeVisible();
    await expect(page.locator("main [aria-busy=true]")).toHaveCount(0);
    expect(await seriousViolations(page)).toEqual([]);
  });
}
// Browser tests of D2 with O15 and O16 at 1440 and 390: the address, keys, the preview, phone cards, the flag off and accessibility.

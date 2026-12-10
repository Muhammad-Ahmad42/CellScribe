import { expect, type Page, test } from "@playwright/test";

import { NORTH, WIDTHS } from "./frame-kit";
import { noSideways, openHome } from "./worklist-kit";

const RANKED = [
  ["NR_0412_2", "Critical"],
  ["NR_0291_3", "Major"],
  ["NR_0388_1", "Major"],
  ["NR_0107_2", "Major"],
  ["NR_0614_3", "Minor"],
] as const;

const card = (page: Page) =>
  page.getByRole("region", { name: "Top issues · 17 Nov", exact: true });

test("D1 opens the worklist from Top issues in V1", async ({ page }) => {
  await openHome(page);
  await card(page).getByRole("link", { name: "Open worklist" }).click();
  await page.waitForURL(`**/w/${NORTH}/issues?day=2026-11-17`);
});

test("D1 lists the top issues in rank order and opens each one", async ({
  page,
}) => {
  await openHome(page);
  const table = card(page).getByRole("table");
  const rows = table.getByRole("row");
  await expect(rows).toHaveCount(RANKED.length + 1);
  const links = table.getByRole("link");
  expect(await links.allTextContents()).toEqual(RANKED.map(([name]) => name));
  for (const [index, [, severity]] of RANKED.entries()) {
    const row = rows.nth(index + 1);
    await expect(row.getByText(severity, { exact: true })).toBeVisible();
    const icon = row.getByText(severity, { exact: true }).locator("svg");
    await expect(icon).toHaveCount(1);
  }
  await expect(rows.filter({ hasText: "NR_0107_2" })).toContainText(
    "Not enough data",
  );
  for (const [name] of RANKED) {
    await links.filter({ hasText: name }).click();
    await page.waitForURL(/\/issues\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
    await page.goBack();
    await expect(rows).toHaveCount(RANKED.length + 1);
  }
});

for (const width of WIDTHS) {
  test(`D1's top issues at the test widths: ${width}`, async ({ page }) => {
    await openHome(page, { width });
    await expect(card(page).getByText("NR_0412_2").last()).toBeAttached();
    const phone = width < 768;
    await expect(card(page).getByRole("table")).toBeVisible({
      visible: !phone,
    });
    await expect(card(page).getByRole("listitem").first()).toBeVisible({
      visible: phone,
    });
    await noSideways(page);
  });
}
// Browser tests of D1's Top issues (D1 §13): the worklist link in V1, the five rows by rank with their severity, each its own D4, widths.

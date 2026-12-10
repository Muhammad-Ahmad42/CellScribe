import { expect, test } from "@playwright/test";

import { mainNav, NORTH, seriousViolations, WIDTHS } from "./frame-kit";
import {
  noSideways,
  noteCard,
  openIssue,
  RUN_ID,
  worklist,
} from "./worklist-kit";

const part = (name: string) => ({ name, exact: true }) as const;
const CELL_PAGE = "Open cell page";

test("D4 shows its breadcrumbs and marks Analyses", async ({ page }) => {
  await openIssue(page);
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" }).last();
  await expect(crumbs).toContainText("Analyses/Daily load · 17 Nov/NR_0412_2");
  await expect(
    crumbs.getByRole("link", part("Daily load · 17 Nov")),
  ).toHaveAttribute("href", `/w/${NORTH}/analyses/${RUN_ID}`);
  await expect(crumbs.getByRole("link", part("Analyses"))).toHaveAttribute(
    "href",
    `/w/${NORTH}/analyses`,
  );
  const current = mainNav(page).getByRole("link", { name: "Analyses" });
  await expect(current).toHaveAttribute("aria-current", /page|true|location/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "NR_0412_2 · PSCell change success",
  );
  await expect(page).toHaveTitle(/^NR_0412_2 · PSCell change success/);
});

test("D4 names its zone in a tooltip and in the line's own text (P59)", async ({
  page,
}) => {
  await openIssue(page);
  const line = page.getByText("17 Nov · site 0412, sector 2 · n78");
  await expect(line).toContainText(", times in Asia/Riyadh");
  await expect(line).not.toHaveAttribute("aria-label", /.*/);
  await page.keyboard.press("Tab");
  await line.focus();
  await expect(page.getByRole("tooltip")).toContainText(
    "Times in Asia/Riyadh (UTC+03:00)",
  );
});

test("D4 hides the V1 parts at the MVP release", async ({ page, browser }) => {
  const parts = (on: typeof page) => [
    on.getByRole("link", { name: "Ask about this issue" }),
    on.getByRole("link", { name: CELL_PAGE }),
    on.getByRole("group", { name: "Chart period" }),
    on.getByText("Raise a P1 ticket"),
    on.getByRole("button", { name: /alarms_17nov\.csv/ }),
  ];
  const drawn = await browser.newPage();
  await openIssue(drawn);
  for (const shown of parts(drawn)) await expect(shown).toBeVisible();
  await drawn.close();
  await openIssue(page, { choices: { release: "mvp" } });
  await expect(
    page.getByText("4 of 4 figures match the source rows"),
  ).toBeVisible();
  for (const gone of parts(page)) await expect(gone).toHaveCount(0);
});

test("D4 draws the trend against the cell's normal: headline, gap, chart and a table for screen readers", async ({
  page,
}) => {
  await openIssue(page);
  const card = page.getByRole("region", part("What happened"));
  await expect(card.getByText("51.5%", { exact: true }).first()).toBeVisible();
  await expect(
    card.getByText(
      /^vs 74\.5% normal for this cell \(range 71\.8 to 77\.2%\)$/,
    ),
  ).toBeVisible();
  await expect(
    card.getByText("23.0 points below · lowest in 90 days"),
  ).toBeVisible();
  await expect(
    card.getByRole("img", {
      name: /^Daily PSCell change success for NR_0412_2 from 4 to 17 November\. It stayed inside its normal range of 71\.8 to 77\.2 percent for 12 days/,
    }),
  ).toBeVisible();
  const table = page.getByRole("table", {
    name: "PSCell change success on NR_0412_2, by day",
  });
  await expect(table.getByRole("row")).toHaveCount(15);
  await expect(table.getByRole("row").last()).toContainText("51.5%");
  await expect(table.getByRole("row").last()).toContainText("71.8 to 77.2%");
});

test("D4 puts a figure's source in the address from the note and the evidence", async ({
  page,
}) => {
  await openIssue(page);
  await noteCard(page)
    .getByRole("button", { name: "51.5%, open its source" })
    .click();
  await expect(page).toHaveURL(/[?&]figure=[^&]+/);
  const fromNote = page.url();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/[?&]figure=/);
  await page
    .getByRole("button", { name: /^Open the source rows: / })
    .first()
    .click();
  await expect.poll(() => page.url()).not.toBe(fromNote);
  await expect(page).toHaveURL(/[?&]figure=[^&]+/);
});

test("D4 records cause feedback by accepting a cause", async ({ page }) => {
  await openIssue(page);
  const causes = page.getByRole("region", part("Likely causes"));
  await causes
    .getByRole("button", { name: /^Accept / })
    .first()
    .click();
  await expect(causes.getByText("Accepted by you")).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Cause accepted" }),
  ).toHaveCount(1);
  const reject = causes.getByRole("button", { name: /^Reject / }).first();
  await expect(reject).not.toHaveAttribute("aria-disabled", "true");
});

test("D4 says why cause feedback was not saved", async ({ page }) => {
  await openIssue(page, { choices: worklist("labelFails") });
  const causes = page.getByRole("region", part("Likely causes"));
  await causes
    .getByRole("button", { name: /^Accept / })
    .first()
    .click();
  await expect(page.getByText(/^Couldn't save your feedback\. /)).toBeVisible();
  await expect(causes.getByText("Accepted by you")).toHaveCount(0);
});

test("D4 opens all fault signatures", async ({ page }) => {
  await openIssue(page);
  await page.getByRole("link", { name: "All fault signatures" }).click();
  await page.waitForURL(`**/w/${NORTH}/fault-signatures`);
});

for (const width of WIDTHS) {
  test(`D4 stacks its columns on narrow screens, ${width}`, async ({
    page,
  }) => {
    await openIssue(page, { width });
    const trend = page.getByRole("region", part("What happened"));
    const main = await trend.boundingBox();
    const aside = await noteCard(page).boundingBox();
    const beside = (aside?.x ?? 0) > (main?.x ?? 0) + (main?.width ?? 0);
    expect(beside).toBe(width >= 1280);
    const jump = page.getByRole("button", { name: "Go to the note" });
    await expect(jump).toHaveCount(beside ? 0 : 1);
    await noSideways(page);
    if (beside) return;
    await jump.click();
    await expect(noteCard(page)).toBeFocused();
    await expect(noteCard(page)).toBeInViewport();
  });
}

for (const theme of ["dark", "light"]) {
  for (const width of WIDTHS) {
    test(`D4 passes accessibility checks in both themes, ${theme} at ${width}`, async ({
      page,
    }) => {
      await openIssue(page, { theme, width });
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        new RegExp(theme),
      );
      await expect(page.getByText("Suggested actions")).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
}
// Browser tests of D4's page (D4 §13): crumbs, the zone, MVP, the trend, figures, causes, signatures, widths and axe.

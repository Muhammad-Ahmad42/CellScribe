import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  NORTH,
  openFrame,
  seriousViolations,
  WIDTHS,
} from "./frame-kit";

const EMAILS = `/w/${NORTH}/email-agent/emails`;
const DAILY = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const subject = (page: Page, name: string | RegExp) =>
  page.getByRole("link", { name }).filter({ visible: true }).first();

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

async function choose(page: Page, field: string, option: string) {
  await page.getByRole("combobox", { name: field }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.describe("F2 · Emails", () => {
  test("F2 keeps its filters in the URL", async ({ page }) => {
    await openFrame(page, EMAILS, { choices: OPEN });
    await expect(subject(page, /Daily KPI report/)).toBeVisible();
    await choose(page, "Type", "Customer complaint");
    await expect(page).toHaveURL(/\?type=complaint$/);
    await choose(page, "State", "Waiting");
    await expect(page).toHaveURL(/\?type=complaint&state=waiting$/);
    await page.getByRole("button", { name: "Previous day" }).click();
    await expect(page).toHaveURL(/day=2026-11-17/);
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Type" })).toHaveText(
      "Customer complaint",
    );
    await expect(page.getByRole("combobox", { name: "State" })).toHaveText(
      "Waiting",
    );
    await expect(page.getByText("No emails match these filters")).toBeVisible();
    await page
      .getByRole("button", { name: "Clear the filters" })
      .last()
      .click();
    await expect(page).toHaveURL(new RegExp(`${EMAILS}$`));
    await expect(subject(page, /Daily KPI report/)).toBeVisible();
  });

  test("F2 opens filtered from the overview", async ({ page }) => {
    await openFrame(page, `${EMAILS}?type=analysis_request&day=2026-11-18`, {
      choices: OPEN,
    });
    await expect(page.getByRole("table")).toContainText("08:37");
    await expect(page.getByRole("table")).not.toContainText("Daily KPI report");
    await openFrame(page, `${EMAILS}?state=waiting&day=2026-11-18`, {
      choices: OPEN,
    });
    const rows = page.getByRole("table").getByRole("row");
    await expect(rows).toHaveCount(4);
    await expect(page.getByRole("table")).toContainText("Care lead · 1 h");
  });

  test("F2 opens an email run", async ({ page }) => {
    await openFrame(page, EMAILS, { choices: OPEN });
    await subject(
      page,
      "Daily KPI report, North region, open the email run",
    ).click();
    await page.waitForURL(`**${EMAILS}/${DAILY}`);
  });

  test("F2 shows Access denied without threads.read", async ({ page }) => {
    await openFrame(page, EMAILS, {
      choices: { ...OPEN, overrides: { emailAgent: "no_permission" } },
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(page.getByRole("region", { name: "Emails" })).toHaveCount(0);
  });

  test("F2 shows emails as cards on a phone", async ({ page }) => {
    await openFrame(page, EMAILS, { width: 390, choices: OPEN });
    await expect(subject(page, /Daily KPI report/)).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
    const cards = page
      .getByRole("region", { name: "Emails" })
      .getByRole("listitem");
    await expect(
      cards.filter({ hasText: "Daily KPI report" }).first(),
    ).toContainText("Scheduled KPI report · High · 99%");
    await noSideways(page);
  });

  for (const theme of ["dark", "light"]) {
    test(`F2 passes accessibility checks in both themes: ${theme}`, async ({
      page,
    }) => {
      for (const width of [1440, 1024, 390]) {
        await openFrame(page, EMAILS, { width, theme, choices: OPEN });
        await expect(subject(page, /Daily KPI report/)).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      }
    });
  }

  test("F2 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await openFrame(page, EMAILS, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Emails" }),
      ).toBeVisible();
      await expect(subject(page, /Daily KPI report/)).toBeVisible();
      await noSideways(page);
    }
  });
});
// Browser tests of F2: filters in the address, the overview's links, opening a run, access denied, phone cards, accessibility and widths.

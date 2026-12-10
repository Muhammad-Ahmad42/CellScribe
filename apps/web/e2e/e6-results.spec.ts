import { expect, type Page, test } from "@playwright/test";

import {
  ANALYSES,
  NORTH,
  openFrame,
  seriousViolations,
  SOUTH,
  WIDTHS,
} from "./frame-kit";

const RESULTS = `${ANALYSES}/019a8c3a-4e65-7f76-b087-c19daebfc005`;
const DESIGNED = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const summary = (page: Page) => page.getByRole("list", { name: "Summary" });
const report = (page: Page) => page.getByRole("region", { name: "The report" });

const shown = (page: Page, text: string | RegExp) =>
  page.locator("main").getByText(text).filter({ visible: true }).first();

async function loaded(page: Page) {
  await expect(summary(page)).toContainText("147 of 148");
  await expect(
    page.getByRole("heading", { name: "Transport drop · ring R-12" }),
  ).toBeVisible();
  await expect(shown(page, /4,812 failed/)).toBeVisible();
  await expect(shown(page, "5 of 5 match")).toBeVisible();
  await expect(report(page).getByText("Sent 07:00")).toBeVisible();
}

test.describe("E6 · Analysis results", () => {
  test("E6 shows the run and its summary", async ({ page }) => {
    await openFrame(page, RESULTS, { choices: DESIGNED });
    await loaded(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Analysis results · 17 Nov",
    );
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs).toContainText("Daily load · 17 Nov");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Analyses" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page).toHaveTitle("Analysis results · 17 Nov · CellScribe");
  });

  test("E6 names its time zone to the keyboard, after the crumbs", async ({
    page,
  }) => {
    await openFrame(page, RESULTS, { choices: DESIGNED });
    await loaded(page);
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Analyses" })
      .focus();
    await page.keyboard.press("Tab");
    const line = page.getByText(/^Finished 06:38/);
    await expect(line).toBeFocused();
    await expect(line).not.toHaveCSS("outline-style", "none");
    await expect(page.getByRole("tooltip")).toHaveText(
      "Times in Asia/Riyadh (UTC+03:00)",
    );
  });

  test("E6 downloads the report and opens it", async ({ page }) => {
    await openFrame(page, RESULTS, { choices: DESIGNED });
    await loaded(page);
    for (const [button, file, toast] of [
      [
        page.getByRole("button", { name: "Download Excel" }).first(),
        "xlsx",
        "Excel",
      ],
      [
        report(page).getByRole("button", { name: "Download Excel" }),
        "xlsx",
        "Excel",
      ],
      [
        report(page).getByRole("button", {
          name: "Export the report as a PDF",
        }),
        "pdf",
        "PDF",
      ],
    ] as const) {
      const download = page.waitForEvent("download");
      await button.click();
      if (file === "pdf") {
        await page
          .getByRole("dialog", { name: "Export the report" })
          .getByRole("button", { name: "Download PDF" })
          .click();
      }
      expect((await download).suggestedFilename()).toBe(
        `Daily KPI report 17 Nov.${file}`,
      );
      await expect(
        page
          .getByText(`${toast} downloaded · Daily KPI report · 17 Nov`)
          .first(),
      ).toBeVisible();
    }
    await page.getByRole("link", { name: "Open the report" }).first().click();
    await page.waitForURL(
      `**/w/${NORTH}/reports/019a8c5a-1b32-7c43-8d54-9e65af7b8c90`,
    );
  });

  test("E6 keeps working when one part fails: the report's error beside the rest", async ({
    page,
  }) => {
    const overrides = { reports: "error" };
    await openFrame(page, RESULTS, { choices: { ...DESIGNED, overrides } });
    const failed = page.getByRole("alert").filter({ hasText: "the report" });
    await expect(failed).toContainText("Couldn't load the report");
    await expect(failed.getByRole("button", { name: "Retry" })).toBeEnabled();
    await expect(summary(page)).toContainText("147 of 148");
    await expect(shown(page, /4,812 failed/)).toBeVisible();
    await expect(shown(page, "5 of 5 match")).toBeVisible();
  });

  test("E6 shows a note approved on D4 when it opens again", async ({
    page,
  }) => {
    await openFrame(page, RESULTS, { choices: DESIGNED });
    await loaded(page);
    await expect(summary(page)).toContainText("1 for you · 5 for others");
    await page.getByRole("link", { name: "Review" }).first().click();
    await page.getByRole("button", { name: "Approve note" }).first().click();
    await expect(page.getByText(/Approved/).first()).toBeVisible();
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Daily load · 17 Nov" })
      .click();
    await page.waitForURL(`**${RESULTS}`);
    await expect(summary(page)).toContainText("5 for others · 10 approved");
    await expect(summary(page)).not.toContainText("for you");
  });

  test("E6 shows its empty states: a run that found nothing", async ({
    page,
  }) => {
    const choices = { ...DESIGNED, scenario: "empty" };
    await openFrame(page, RESULTS, { choices });
    for (const line of [
      "None found",
      "None today",
      "Nothing waiting",
      "No figures to check",
    ]) {
      await expect(summary(page).getByText(line)).toBeVisible();
    }
    await expect(page.getByText("No issues on 17 Nov")).toBeVisible();
    const empty = page.getByRole("region", { name: /^Issues, ranked/ }).first();
    await expect(
      empty.getByRole("link", { name: "Open the report" }),
    ).toHaveAttribute("href", /\/reports\/019a8c5a-/);
    await expect(page.getByText("No notes waiting")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Episodes" })).toHaveCount(
      0,
    );
  });

  test("E6 shows A9 for North's run under another workspace, with none of its figures", async ({
    page,
  }) => {
    const choices = { ...DESIGNED, rolePreset: "manager" };
    await openFrame(page, RESULTS.replace(NORTH, SOUTH), { choices });
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
    await expect(page.getByText(/147|956/)).toHaveCount(0);
  });

  for (const width of WIDTHS) {
    test(`E6 at the test widths: ${width}`, async ({ page }) => {
      await openFrame(page, RESULTS, { width, choices: DESIGNED });
      await loaded(page);
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(sideways).toBeLessThanOrEqual(0);
      const top = (element: Element) =>
        Math.round(element.getBoundingClientRect().top);
      const tops = await summary(page)
        .getByRole("listitem")
        .evaluateAll((all) =>
          all.map((each) => Math.round(each.getBoundingClientRect().top)),
        );
      const perRow = { 1920: 4, 1440: 4, 1280: 3, 1024: 3, 768: 2, 390: 1 }[
        width
      ];
      expect(tops.filter((each) => each === tops[0])).toHaveLength(perRow);
      const notes = page
        .getByRole("region", { name: "Notes waiting for review" })
        .first();
      const beside =
        (await notes.evaluate(top)) === (await report(page).evaluate(top));
      expect(beside).toBe(width >= 1024);
      const phone = width === 390;
      const tables = page.locator("main").getByRole("table", {
        name: /Issues, ranked by impact|Notes waiting for review/,
      });
      if (phone) await expect(tables).toHaveCount(0);
      else await expect(tables.first()).toBeVisible();
    });
  }

  for (const theme of ["dark", "light"]) {
    for (const width of WIDTHS) {
      test(`E6 passes accessibility checks in both themes: ${theme}, ${width}`, async ({
        page,
      }) => {
        await openFrame(page, RESULTS, { width, theme, choices: DESIGNED });
        await loaded(page);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
});
// E6's browser tests: the run, its zone, downloads and G2, a failing part, the empty run, another workspace, the test widths, and axe.

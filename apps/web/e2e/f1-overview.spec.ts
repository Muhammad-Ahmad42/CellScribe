import { expect, type Page, test } from "@playwright/test";

import {
  F1_CHOICES,
  f1With,
  OVERVIEW,
  outcomeCards,
  overviewTitle,
  sideways,
} from "./f1-kit";
import { openFrame, WIDTHS } from "./frame-kit";

const table = (page: Page) =>
  page.getByRole("table", { name: "Emails today by type" });

test.describe("F1 · Email agent overview", () => {
  test("F1 opens the emails of a type", async ({ page }) => {
    await openFrame(page, OVERVIEW, { choices: F1_CHOICES });
    await expect(overviewTitle(page)).toBeVisible();
    await table(page)
      .getByRole("link", { name: "Analysis request, 4 emails today" })
      .click();
    await page.waitForURL(
      /\/email-agent\/emails\?type=analysis_request&day=2026-11-18/,
    );
    await expect(page.getByRole("combobox", { name: "Type" })).toHaveText(
      "Analysis request",
    );
  });

  test("F1 shows a type with no email as plain text", async ({ page }) => {
    await openFrame(page, OVERVIEW, {
      choices: f1With({ variants: { emailAgent: "overviewNoneToday" } }),
    });
    await expect(overviewTitle(page)).toBeVisible();
    await expect(table(page).getByRole("link")).toHaveCount(0);
    await expect(table(page)).toContainText("Scheduled KPI report");
  });

  test("F1 opens the list behind each outcome", async ({ page }) => {
    const cases: [string, RegExp][] = [
      [
        "Open sent replies, 2 today",
        /\/email-agent\/replies\?release=on_its_own&day=2026-11-18/,
      ],
      [
        "Open waiting emails, 1 today",
        /\/email-agent\/emails\?state=waiting&day=2026-11-18/,
      ],
      ["Open quarantine, 1 today", /\/email-agent\/quarantine$/],
      [
        "Open failed emails, 1 today",
        /\/email-agent\/emails\?state=failed&day=2026-11-18/,
      ],
    ];
    for (const [name, url] of cases) {
      await openFrame(page, OVERVIEW, { choices: F1_CHOICES });
      await expect(overviewTitle(page)).toBeVisible();
      await page.getByRole("link", { name }).click();
      await page.waitForURL(url);
    }
  });

  test("F1 shows Access denied without threads.read", async ({ page }) => {
    await openFrame(page, OVERVIEW, {
      choices: f1With({ rolePreset: "care_agent" }),
    });
    await expect(page.getByText("You can't open this page")).toBeVisible();
    await expect(table(page)).toHaveCount(0);
  });

  test("F1 shows its errors in place and keeps the side column", async ({
    page,
  }) => {
    await openFrame(page, OVERVIEW, {
      choices: f1With({ overrides: { emailAgent: "error" } }),
    });
    await expect(
      page.getByText("Couldn't load today's emails").first(),
    ).toBeVisible();
    await expect(table(page)).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Email agent pages" }),
    ).toBeVisible();
  });

  test("F1 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await openFrame(page, OVERVIEW, { width, choices: F1_CHOICES });
      await expect(overviewTitle(page)).toBeVisible();
      await expect(outcomeCards(page).first()).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      const tops = await outcomeCards(page).evaluateAll((nodes) =>
        nodes
          .slice(0, 4)
          .map((node) => Math.round(node.getBoundingClientRect().top)),
      );
      const perRow = tops.filter((top) => top === tops[0]).length;
      const expected = width >= 1280 ? 4 : width >= 768 ? 3 : 1;
      expect(perRow, `outcome cards in a row at ${width}`).toBe(expected);
      if (width <= 390) {
        await expect(table(page)).toBeHidden();
        await expect(
          page
            .getByRole("list")
            .getByText("Replies on its own to the internal sender")
            .first(),
        ).toBeVisible();
      } else {
        await expect(table(page)).toBeVisible();
      }
    }
  });
});
// F1's browser tests (F1 AC3, AC4, AC12): the type and outcome links, a missing permission, one error, and the six widths.

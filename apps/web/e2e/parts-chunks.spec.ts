import { expect, type Page, test } from "@playwright/test";

import {
  issuesCard,
  notesCard,
  openHome,
  openIssue,
  openResults,
} from "./worklist-kit";

const TOP_ISSUES_CODE = "justify-between gap-2 ps-card-inline pe-4";
const ISSUES_CODE = "justify-between gap-3 ps-card-inline pe-4";
const ISSUE_PAGE_CODE = "items-baseline gap-x-4 gap-y-stack-tight";

async function broken(page: Page, marker: string) {
  const state = { down: true, refused: 0 };
  await page.route(/\/_next\/static\/chunks\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!state.down || !body.includes(marker)) {
      return route.fulfill({ response, body });
    }
    state.refused += 1;
    return route.abort();
  });
  return state;
}

const retry = (page: Page) =>
  page.locator("main").getByRole("button", { name: "Retry" });

test.describe("parts in their own chunks fail alone", () => {
  test("D1 keeps the page when the Top issues code does not arrive, and Retry brings the card", async ({
    page,
  }) => {
    const code = await broken(page, TOP_ISSUES_CODE);
    await openHome(page);
    await expect(
      page.getByText("Couldn't load issues", { exact: true }),
    ).toBeVisible();
    expect(code.refused).toBeGreaterThan(0);
    await expect(
      page.getByRole("region", { name: "Latest report" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    code.down = false;
    await retry(page).click();
    await expect(
      page.getByRole("region", { name: "Top issues · 17 Nov", exact: true }),
    ).toBeVisible();
  });

  test("E6 keeps the page when the issues table code does not arrive, and Retry brings it", async ({
    page,
  }) => {
    const code = await broken(page, ISSUES_CODE);
    await openResults(page);
    await expect(
      page.getByText("Couldn't load the issues", { exact: true }),
    ).toBeVisible();
    expect(code.refused).toBeGreaterThan(0);
    await expect(notesCard(page)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    code.down = false;
    await retry(page).click();
    await expect(issuesCard(page)).toBeVisible();
  });

  test("D4's page shows its error when its code does not arrive, and Retry brings it", async ({
    page,
  }) => {
    const code = await broken(page, ISSUE_PAGE_CODE);
    await openIssue(page);
    await expect(
      page.getByText("Couldn't load this issue", { exact: true }),
    ).toBeVisible();
    expect(code.refused).toBeGreaterThan(0);
    code.down = false;
    await retry(page).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "NR_0412_2 · PSCell change success",
    );
  });
});
// The parts of D1, E6 and D4 in their own chunks (P147): each fails alone, with its own error, and Retry brings it back.

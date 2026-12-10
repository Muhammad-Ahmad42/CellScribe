import { expect, test } from "@playwright/test";

import { NORTH, WIDTHS } from "./frame-kit";
import {
  ISSUE,
  ISSUE_ID,
  issuesCard,
  noSideways,
  noteCard,
  notesCard,
  openResults,
  worklist,
} from "./worklist-kit";

const GROUP_ID = "019a7c44-2d3e-7f40-8a51-b6c7d8e9f0a1";
const DRAWN_NOTES = [
  ["NR_0412_2", "5 of 5", "You", "Review"],
  ["NR_0388_1", "3 of 4", "RAN optimisation", "Open"],
  ["NR_0415_1", "5 of 5", "Transport team", "Open"],
  ["NR_0291_3", "4 of 4", "RAN optimisation", "Open"],
  ["NR_0416_2", "6 of 6", "Transport team", "Open"],
  ["NR_0502_1", "3 of 3", "RAN optimisation", "Open"],
] as const;

test("E6 ranks issues by impact with counts and units", async ({ page }) => {
  await openResults(page);
  const card = issuesCard(page);
  await expect(card.getByText("Showing 8 of 31")).toBeVisible();
  const ranks = await card.getByLabel(/^Rank \d+$/).allTextContents();
  expect(ranks.slice(0, 8)).toEqual([..."12345678"]);
  const first = card.getByRole("row").nth(1);
  await expect(first).toContainText("NR_0412_2");
  await expect(first).toContainText("51.5% vs 74.5%");
  await expect(first).toContainText("4,812 failed");
  await expect(card).not.toContainText(/score/i);
});

test("E6 filters issues by severity through the address", async ({ page }) => {
  await openResults(page);
  const card = issuesCard(page);
  const critical = card.getByRole("button", { name: "Critical 4" });
  await critical.click();
  await expect(critical).toBeFocused();
  await expect(page).toHaveURL(/[?&]severity=critical/);
  await expect(card.getByText("Showing 4 of 4")).toBeVisible();
  await expect(critical).toBeFocused();
  await expect(critical).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(card.getByText("Showing 4 of 4")).toBeVisible();
  await expect(critical).toHaveAttribute("aria-pressed", "true");
});

test("E6 filters to a group from the alert email", async ({ page }) => {
  await openResults(page, {}, `?group=${GROUP_ID}`);
  const card = issuesCard(page);
  const remove = card.getByRole("button", { name: "Remove the group filter" });
  await expect(remove).toBeVisible();
  await expect(card.getByText(/^Group · /)).toBeVisible();
  await expect(card.getByText("Showing 8 of 31")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Summary" })).toContainText("31");
  await remove.click();
  await expect(card.getByText("Showing 8 of 31")).toBeVisible();
  await expect(page).not.toHaveURL(/group=/);
});

test("E6 drops a group in the address that is not an ID", async ({ page }) => {
  await openResults(page, {}, "?group=..%2F..%2Fadmin");
  const card = issuesCard(page);
  await expect(card.getByText("Showing 8 of 31")).toBeVisible();
  await expect(card.getByText(/^Group · /)).toHaveCount(0);
});

test("E6 shows all issues on request", async ({ page }) => {
  await openResults(page);
  const card = issuesCard(page);
  await card.getByRole("button", { name: "Show all 31 issues" }).click();
  await expect(
    card.getByText("Showing 31 of 31", { exact: true }),
  ).toBeVisible();
  await expect(card.getByRole("status")).toHaveText("Showing 31 of 31 issues");
  await expect(card.getByRole("link", { name: /^NR_/ })).toHaveCount(31);
  await card.getByRole("button", { name: "Show the top 8" }).click();
  await expect(card.getByText("Showing 8 of 31")).toBeVisible();
});

test("E6 opens issue analysis from both tables, each on its own issue", async ({
  page,
}) => {
  await openResults(page);
  const card = issuesCard(page);
  await card.getByRole("link", { name: "NR_0412_2" }).first().click();
  await page.waitForURL(`**${ISSUE}`);
  await expect(page).toHaveTitle(/^NR_0412_2 · PSCell change success/);
  await page.goBack();
  const second = card.getByRole("row").nth(2).getByRole("link").first();
  const name = (await second.textContent()) ?? "";
  await second.click();
  await page.waitForURL(/\/issues\//);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
  await page.goBack();
  await card.getByRole("link", { name: "Waiting for you" }).first().click();
  await page.waitForURL(`**${ISSUE}`);
  await page.goBack();
  const note = notesCard(page).getByRole("row").nth(2);
  const cell = ((await note.textContent()) ?? "").slice(0, "NR_0000_0".length);
  await note.getByRole("link", { name: /^(Open|Review)$/ }).click();
  await page.waitForURL(/\/issues\//);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(cell);
  await expect(noteCard(page)).toBeVisible();
});

test("E6 shows each note state in the notes table", async ({ page }) => {
  await openResults(page);
  const rows = notesCard(page).getByRole("row");
  await expect(rows).toHaveCount(DRAWN_NOTES.length + 1);
  const tones: string[] = [];
  for (const [
    index,
    [cell, check, reviewer, action],
  ] of DRAWN_NOTES.entries()) {
    const row = rows.nth(index + 1);
    for (const words of [cell, `${check} match`, reviewer, "2 h"])
      await expect(row).toContainText(words);
    await expect(row.getByRole("link")).toHaveText(action);
    const pill = row.getByText(`${check} match`);
    await expect(pill.locator("svg")).toHaveCount(1);
    tones.push(await pill.evaluate((mark) => getComputedStyle(mark).color));
  }
  const [matching, held, ...others] = tones;
  expect(new Set([matching, ...others]).size).toBe(1);
  expect(held).not.toBe(matching);
  await expect(rows.nth(1).getByRole("link")).toHaveAttribute(
    "href",
    `/w/${NORTH}/issues/${ISSUE_ID}`,
  );
});

test("E6 hides the V1 episode link at the MVP release, and its episodes show days", async ({
  page,
  browser,
}) => {
  const episodes = (on: typeof page) =>
    on.getByRole("region", { name: "Episodes" });
  const drawn = await browser.newPage();
  await openResults(drawn);
  await expect(episodes(drawn)).toContainText("16 Nov 01:00 · still open");
  await expect(episodes(drawn)).toContainText("17 Nov 18:00 to 23:00");
  await expect(
    episodes(drawn).getByRole("link", { name: "Open episode" }),
  ).toHaveCount(2);
  await drawn.close();
  await openResults(page, { choices: { release: "mvp" } });
  await expect(episodes(page)).toContainText("16 Nov · still open");
  await expect(episodes(page).getByRole("article").last()).toContainText(
    "17 Nov",
  );
  await expect(episodes(page)).not.toContainText(/\d\d:\d\d/);
  await expect(episodes(page).getByRole("link")).toHaveCount(0);
});

test("E6's phone cards are links to D4 that lift, with the confidence word and a pill at its own width", async ({
  page,
}) => {
  await openResults(page, { width: 390 });
  const cards = issuesCard(page).getByRole("listitem").getByRole("link");
  await expect(cards).toHaveCount(8);
  const first = cards.first();
  await expect(first).toContainText("NR_0412_2");
  await expect(first).toContainText("High · 82%");
  const shadow = () =>
    first.evaluate((card) => getComputedStyle(card).boxShadow);
  const flat = await shadow();
  await first.hover();
  await expect.poll(shadow).not.toBe(flat);
  const bare = cards.filter({ hasText: "NR_0107_2" });
  const pill = await bare.getByText("Not enough data").boundingBox();
  const card = await bare.boundingBox();
  expect(pill?.width ?? 0).toBeLessThan((card?.width ?? 0) / 2);
  await first.click();
  await page.waitForURL(`**${ISSUE}`);
});

test("E6 says a run found no issue on the card itself, with the report beside the words", async ({
  page,
}) => {
  await openResults(page, { choices: { overrides: { worklist: "empty" } } });
  const card = issuesCard(page);
  await expect(card.getByText("No issues on 17 Nov")).toBeVisible();
  const title = await card.getByText("No issues on 17 Nov").boundingBox();
  const heading = await card.getByRole("heading", { level: 2 }).boundingBox();
  expect(Math.round(title?.x ?? 0)).toBe(Math.round(heading?.x ?? 1));
  await expect(
    card.getByRole("link", { name: "Open the report" }),
  ).toBeVisible();
});

for (const [variant, words] of [
  ["issuesFails", "Couldn't load the issues"],
  ["notesFails", "Couldn't load the notes"],
  ["episodesFails", "Couldn't load the episodes"],
] as const) {
  test(`E6 keeps working when one part fails, ${variant}`, async ({ page }) => {
    await openResults(page, { choices: worklist(variant) });
    await expect(page.getByText(words)).toBeVisible();
    const parts = {
      issuesFails: issuesCard(page),
      notesFails: notesCard(page),
      episodesFails: page.getByRole("region", { name: "Episodes" }),
    };
    for (const [name, part] of Object.entries(parts)) {
      if (name !== variant) await expect(part).toBeVisible();
    }
  });
}

for (const width of WIDTHS) {
  test(`E6's issues and notes at the test widths: ${width}`, async ({
    page,
  }) => {
    await openResults(page, { width });
    const card = issuesCard(page);
    await expect(card.getByText("Showing 8 of 31")).toBeVisible();
    const cards = width < 768;
    await expect(card.getByRole("table")).toBeVisible({ visible: !cards });
    await expect(card.getByRole("listitem").first()).toBeVisible({
      visible: cards,
    });
    const notes = notesCard(page);
    await expect(notes.getByRole("table")).toBeVisible({ visible: !cards });
    await noSideways(page);
  });
}
// Browser tests of E6's worklist parts (E6 §13): rank, severity, group, show all, opening D4, notes, episodes, failures and widths.

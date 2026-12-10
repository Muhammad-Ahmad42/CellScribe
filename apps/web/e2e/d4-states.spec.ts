import { expect, test } from "@playwright/test";

import { seriousViolations } from "./frame-kit";
import { LOAD_ID, noteCard, openIssue, worklist } from "./worklist-kit";

const part = (name: string) => ({ name, exact: true }) as const;
const CARD_AT_MOST = 200;

test("D4 says not enough data instead of guessing", async ({ page }) => {
  await openIssue(page, { choices: { scenario: "empty" } });
  await expect(page.getByText("No likely cause")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "See what is missing" }),
  ).toHaveAttribute("href", new RegExp(`${LOAD_ID}/?$`));
  await expect(page.getByText("No note written")).toBeVisible();
  await expect(page.getByText("Evidence for the leading cause")).toHaveCount(0);
  await expect(page.getByText("1,204")).toBeVisible();
  await expect(page.getByText("4,812")).toHaveCount(0);
});

test("D4 marks partial and stale issues", async ({ page, browser }) => {
  await openIssue(page, { choices: { scenario: "partial" } });
  await expect(page.getByText(/3 of 4 files loaded for 17 Nov/)).toBeVisible();
  const other = await browser.newPage();
  await openIssue(other, { choices: { scenario: "stale" } });
  await expect(other.getByText("Stale data.")).toBeVisible();
  await other.close();
});

test("D4 disables the note's writes, Accept and the ticks on a superseded issue, with the reason", async ({
  page,
  browser,
}) => {
  const current = await browser.newPage();
  await openIssue(current);
  const accepts = (on: typeof page) =>
    on.getByRole("button", { name: /^Accept ./ });
  await expect(accepts(current).first()).not.toHaveAttribute("aria-disabled");
  await current.close();
  await openIssue(page, { choices: worklist("issueSuperseded") });
  await expect(
    page.getByRole("link", { name: "Open the newer analysis" }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  const writes = [
    ...(await noteCard(page)
      .getByRole("button", { name: /^(Approve note|Edit|Reject)$/ })
      .all()),
    ...(await accepts(page).all()),
  ];
  expect(writes).toHaveLength(6);
  for (const button of writes) {
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await button.focus();
    await expect(page.getByRole("tooltip")).toContainText(
      "A newer analysis replaced this issue.",
    );
  }
  const boxes = page.getByRole("checkbox");
  expect(await boxes.count()).toBeGreaterThan(0);
  for (const box of await boxes.all()) await expect(box).toBeDisabled();
});

for (const width of [1440, 390] as const) {
  test(`D4's page error is one in-card error with Retry beside it and a heading, ${width}`, async ({
    page,
  }) => {
    await openIssue(page, {
      width,
      choices: { overrides: { worklist: "error" } },
    });
    const error = page
      .getByRole("alert")
      .filter({ hasText: "Couldn't load this issue" });
    await expect(error).toBeVisible();
    const box = await error.boundingBox();
    expect(box?.height ?? 0).toBeLessThan(CARD_AT_MOST);
    await expect(error.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Issue analysis",
    );
    await expect(noteCard(page)).toHaveCount(0);
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test("D4 shows the note's own error and keeps the rest", async ({ page }) => {
  await openIssue(page, { choices: worklist("noteFails") });
  await expect(page.getByText("Couldn't load the note")).toBeVisible();
  await expect(page.getByRole("region", part("What happened"))).toBeVisible();
});

test("D4 shows the trend's own error and keeps the rest", async ({ page }) => {
  await openIssue(page, { choices: worklist("trendFails") });
  const trend = page.getByRole("region", part("What happened"));
  await expect(trend.getByRole("button", { name: "Retry" })).toBeVisible();
  await expect(noteCard(page).getByText("Number check:")).toBeVisible();
});

test("D4 shows not found", async ({ page }) => {
  await openIssue(page, { choices: worklist("issueNotFound") });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Page not found",
  );
});

test("D4 shows access denied", async ({ page }) => {
  await openIssue(page, {
    choices: { overrides: { worklist: "no_permission" } },
  });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "You can't open this page",
  );
});

test("D4 keeps the check, Data used and Not checked in the card while editing", async ({
  page,
}) => {
  await openIssue(page);
  const card = noteCard(page);
  await card.getByRole("button", { name: "Edit", exact: true }).click();
  const field = card.getByRole("textbox", { name: "Note text" });
  await expect(field).toBeFocused();
  for (const kept of ["Number check:", "Data used", "Not checked"])
    await expect(card.getByText(kept, { exact: true })).toBeVisible();
  const { y: text } = (await field.boundingBox())!;
  const { y: check } = (await card.getByText("Number check:").boundingBox())!;
  const save = card.getByRole("button", { name: "Save the note" });
  const { y: actions } = (await save.boundingBox())!;
  expect(text).toBeLessThan(check);
  expect(check).toBeLessThan(actions);
  await expect(card.getByText(/^Approved notes go into/)).toHaveCount(0);
});
// Browser tests of D4's states (D4 §8): not enough data, partial, stale, superseded, its errors, not found, denied, and editing.

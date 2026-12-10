import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame } from "./frame-kit";

const ASK = `/w/${NORTH}/ask`;
const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};
const QUESTION = "Why did NR_0412_2 drop on 17 Nov?";

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

async function ask(page: Page, text = QUESTION) {
  await page.getByRole("textbox", { name: "Your question" }).fill(text);
  await page.getByRole("button", { name: "Ask", exact: true }).click();
}

test.describe("D11 · Ask CellScribe", () => {
  test("D11 asks and answers at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, ASK, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Ask CellScribe" }),
      ).toBeVisible();
      await expect(page.getByText("No questions yet")).toBeVisible();
      await ask(page);
      await expect(page.getByText(/Number check:/)).toBeVisible();
      await expect(page.getByText("High · 82%")).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^51\.5%, PSCell change success/ }),
      ).toBeVisible();
      await noSideways(page);
    }
  });

  test("D11 opens a figure's source over the page", async ({ page }) => {
    await openFrame(page, ASK, { choices: OPEN });
    await ask(page);
    await page
      .getByRole("button", { name: /^51\.5%, PSCell change success/ })
      .click();
    await expect(page).toHaveURL(/figure=kpi_value\.Q2hYv7Lk/);
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("D11 adds an answer to an issue's note", async ({ page }) => {
    await openFrame(page, ASK, { choices: OPEN });
    await ask(page);
    await page.getByRole("button", { name: "Add to note" }).click();
    await expect(page.getByText("Added to the note · NR_0412_2")).toBeVisible();
    await expect(
      page.getByText(/Added to the note of NR_0412_2 at/),
    ).toBeVisible();
  });

  test("D11 lays out the answer on a phone", async ({ page }) => {
    await openFrame(page, ASK, { width: 390, choices: OPEN });
    const box = page.getByRole("textbox", { name: "Your question" });
    const size = await box.evaluate((el) => getComputedStyle(el).fontSize);
    expect(parseFloat(size)).toBeGreaterThanOrEqual(16);
    await ask(page);
    await expect(page.getByText(/Number check:/)).toBeVisible();
    const answer = await page.getByRole("article").boundingBox();
    const steps = await page
      .getByRole("complementary", { name: "Steps" })
      .boundingBox();
    expect(steps?.y ?? 0).toBeGreaterThan(answer?.y ?? 0);
  });

  test("D11 holds back an answer whose numbers fail the check", async ({
    page,
  }) => {
    await openFrame(page, ASK, {
      choices: {
        ...OPEN,
        variants: { ...OPEN.variants, ask: "answerFactsOnly" },
      },
    });
    await ask(page);
    await expect(page.getByText(/Two attempts did not pass/)).toBeVisible();
  });

  test("D11 is not found with the flag off", async ({ page }) => {
    await openFrame(page, ASK, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
// Browser tests of D11: 1440 and 390, a figure opening O5, add to note, the phone layout, a held-back answer and the flag off.

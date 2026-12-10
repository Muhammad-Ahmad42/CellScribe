import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";
import { noSideways, type Opening, worklist } from "./worklist-kit";

const R12 = "019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const EPISODE = `/w/${NORTH}/episodes/${R12}`;

const SETTINGS = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
} satisfies Choices;

function openEpisode(page: Page, opening: Opening = {}, search = "") {
  const { choices = {}, width, theme } = opening;
  const variants = { ...SETTINGS.variants, ...choices.variants };
  const all = { ...SETTINGS, ...choices, variants };
  return openFrame(page, `${EPISODE}${search}`, { width, theme, choices: all });
}

const title = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Transport drop · ring R-12" });

for (const width of [1440, 390] as const) {
  test(`D3 opens a cell from the episode, ${width}`, async ({ page }) => {
    await openEpisode(page, { width });
    await expect(title(page)).toBeVisible();
    await expect(
      page.getByText("23 cells on 8 sites · 3 KPIs", { exact: false }),
    ).toBeVisible();
    await noSideways(page);
    const cell = page.getByRole("link", { name: "NR_0412_2" }).filter({
      visible: true,
    });
    await expect(cell).toHaveAttribute("href", `/w/${NORTH}/cells/4182`);
    await cell.click();
    await expect(page).toHaveURL(new RegExp(`/w/${NORTH}/cells/4182`));
  });

  test(`D3 passes accessibility checks, ${width}`, async ({ page }) => {
    await openEpisode(page, { width });
    await expect(title(page)).toBeVisible();
    await expect(page.getByText("Showing 23 of 23 cells")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test("D3 stacks on a phone", async ({ page }) => {
  await openEpisode(page, { width: 390 });
  await expect(title(page)).toBeVisible();
  await expect(
    page.getByRole("table", { name: /Cells affected/ }),
  ).toBeHidden();
  const cards = page.getByRole("listitem").filter({ hasText: "NR_0412_2" });
  await expect(cards.first()).toBeVisible();
  const main = await page
    .getByRole("region", { name: "What happened" })
    .boundingBox();
  const side = await page
    .getByRole("complementary", { name: "Episode" })
    .boundingBox();
  expect(side?.y ?? 0).toBeGreaterThan(main?.y ?? 0);
});

test("D3 switches the KPI and shows the table view, 1440", async ({ page }) => {
  await openEpisode(page, { width: 1440 });
  const card = page.getByRole("region", { name: "What happened" });
  await card.getByRole("combobox").click();
  await page.getByRole("option", { name: "Downlink throughput" }).click();
  await expect(page).toHaveURL(/kpi=dl_throughput/);
  await expect(
    card.locator("span").filter({ hasText: /^24 Mbps$/ }),
  ).toBeVisible();
  await card.getByRole("button", { name: "Table" }).click();
  await expect(page).toHaveURL(/view=table/);
  await expect(
    card.getByRole("columnheader", { name: "Coverage" }),
  ).toBeVisible();
});

test("D3 shows the superseded banner, 1440", async ({ page }) => {
  await openEpisode(page, { choices: worklist("episodeSuperseded") });
  await expect(page.getByText("A later run replaced this one.")).toBeVisible();
});

test("D3 is not found with the flag off", async ({ page }) => {
  await openEpisode(page, { choices: { release: "mvp" } });
  await expect(page.getByText("Page not found").first()).toBeVisible();
  await expect(title(page)).toHaveCount(0);
});
// D3's browser tests at 1440 and 390: opening a cell, accessibility, phone cards, the KPI and table view, a banner and the flag off.

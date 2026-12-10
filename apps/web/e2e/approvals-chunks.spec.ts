import { expect, type Page, test } from "@playwright/test";

import {
  E7_CHOICES,
  F5_CHOICES,
  items,
  REPLY,
  replyTitle,
  rulesShown,
} from "./approvals-kit";
import { APPROVALS, approvalsLink, HOME, seed } from "./frame-kit";

const CARD_CODE = "rounded-sm text-text no-underline hover:underline";
const SCREEN_CODE = "approval-title-";
const REPLY_CODE = "text-email-subject";

interface Gate {
  held: () => number;
  open: () => void;
}

async function gate(page: Page, marker: string): Promise<Gate> {
  const waiting: Array<() => void> = [];
  const state = { open: false, held: 0 };
  await page.route(/\/_next\/static\/chunks\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!state.open && body.includes(marker)) {
      state.held += 1;
      await new Promise<void>((done) => waiting.push(done));
    }
    await route.fulfill({ response, body });
  });
  return {
    held: () => state.held,
    open: () => {
      state.open = true;
      for (const go of waiting) go();
    },
  };
}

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

async function go(page: Page, path: string, choices: object) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seed(page, choices);
  await page.goto(path);
}

async function boxOf(page: Page, selector: string) {
  const found = await page.locator(selector).first().boundingBox();
  if (!found) throw new Error(`${selector} has no box`);
  const { x, y, width, height } = found;
  return [x, y, width, height].map(Math.round);
}

const report = (page: Page) =>
  page.getByRole("region", { name: "Latest report" }).boundingBox();

const card = (page: Page) =>
  page.getByRole("region", { name: /^Waiting for you/ });

test.describe("a part in its own chunk", () => {
  test("D1's Waiting for you card holds its place while its code arrives", async ({
    page,
  }) => {
    const code = await gate(page, CARD_CODE);
    await go(page, HOME, F5_CHOICES);
    const place = ".bg-card-tint[aria-busy=true]";
    await expect(page.locator(place)).toBeVisible();
    await expect.poll(code.held).toBeGreaterThan(0);
    await expect(
      page.getByRole("region", { name: "Latest report" }),
    ).toBeVisible();
    const before = await boxOf(page, place);
    const beside = await report(page);
    code.open();
    await expect(card(page).getByText("NR_0412_2")).toBeVisible();
    expect(await boxOf(page, "section.bg-card-tint")).toEqual(before);
    expect(await report(page)).toEqual(beside);
  });

  test("D1's card fails alone when its code does not arrive", async ({
    page,
  }) => {
    const code = await broken(page, CARD_CODE);
    await go(page, HOME, F5_CHOICES);
    await expect(page.getByText("Couldn't load your approvals")).toBeVisible();
    expect(code.refused).toBeGreaterThan(0);
    await expect(
      page.getByRole("region", { name: "Latest report" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    code.down = false;
    await page.locator("main").getByRole("button", { name: "Retry" }).click();
    await expect(card(page).getByText("NR_0412_2")).toBeVisible();
  });

  test("E7 keeps its title, tabs' row, cards and side card in the same boxes while its code arrives", async ({
    page,
  }) => {
    const code = await gate(page, SCREEN_CODE);
    await go(page, APPROVALS, E7_CHOICES);
    await expect(page.getByText("Loading approvals")).toBeAttached();
    await expect.poll(code.held).toBeGreaterThan(0);
    const held = [
      await boxOf(page, "main h1 >> xpath=../.."),
      await boxOf(page, "main .h-control.border-b"),
      await boxOf(page, "main .p-4[aria-busy=true] >> nth=0"),
      await boxOf(page, "main .p-4[aria-busy=true] >> nth=1"),
      await boxOf(page, "main .p-4[aria-busy=true] >> nth=2"),
      await boxOf(page, "main h2 >> xpath=../.."),
    ];
    code.open();
    await expect(items(page)).toHaveCount(3);
    await rulesShown(page);
    expect([
      await boxOf(page, "main h1 >> xpath=../.."),
      await boxOf(page, "[role=tablist]"),
      await boxOf(page, "main article >> nth=0"),
      await boxOf(page, "main article >> nth=1"),
      await boxOf(page, "main article >> nth=2"),
      await boxOf(page, "main aside"),
    ]).toEqual(held);
  });

  test("E7 fails inside the frame when its code does not arrive, and Retry brings it", async ({
    page,
  }) => {
    const code = await broken(page, SCREEN_CODE);
    await go(page, APPROVALS, E7_CHOICES);
    await expect(page.getByText("Couldn't load approvals")).toBeVisible();
    expect(code.refused).toBeGreaterThan(0);
    await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
    code.down = false;
    await page.locator("main").getByRole("button", { name: "Retry" }).click();
    await expect(items(page)).toHaveCount(3);
  });

  test("F5 fails inside the frame when its code does not arrive, and Retry brings it", async ({
    page,
  }) => {
    const code = await broken(page, REPLY_CODE);
    await go(page, REPLY, F5_CHOICES);
    await expect(page.getByText("Couldn't load this reply")).toBeVisible();
    expect(code.refused).toBeGreaterThan(0);
    await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
    code.down = false;
    await page.locator("main").getByRole("button", { name: "Retry" }).click();
    await expect(replyTitle(page)).toBeVisible();
  });
});
// The parts in their own chunks (P147): each holds its place while its code is held back, and fails alone, with Retry, when it is refused.

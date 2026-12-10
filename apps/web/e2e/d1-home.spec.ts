import { expect, type Locator, type Page, test } from "@playwright/test";

import {
  APPROVALS,
  approvalsLink,
  HOME,
  openFrame,
  SOUTH,
  WIDTHS,
} from "./frame-kit";

const DESIGNED = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";

async function measured(part: Locator) {
  const box = await part.boundingBox();
  if (!box) throw new Error("the part has no box");
  return [box.x, box.y, box.width, box.height].map(Math.round);
}

const card = (page: Page, name: string | RegExp) =>
  page.getByRole("region", { name, exact: typeof name === "string" });

const firstIssue = (page: Page) =>
  card(page, /^Top issues ·/)
    .getByText("NR_0412_2")
    .filter({ visible: true });

async function loaded(page: Page) {
  await expect(page.getByText("Analysed 06:38")).toBeVisible();
  await expect(page.getByText("Sent 07:00 to the Optimisation")).toBeVisible();
  await expect(firstIssue(page)).toHaveCount(1);
}

const tops = (parts: Locator) =>
  parts.evaluateAll((all) =>
    all.map((each) => Math.round(each.getBoundingClientRect().top)),
  );

test.describe("D1 · Home", () => {
  test("D1 places its regions as measured", async ({ page }) => {
    await openFrame(page, HOME, { choices: DESIGNED });
    await loaded(page);
    const header = page
      .getByRole("heading", { level: 1 })
      .locator("xpath=../..");
    expect(await measured(header)).toEqual([278, 89, 1124, 50]);
    for (const [name, x] of [
      ["Today's load", 278],
      [/^Waiting for you/, 658],
      ["Latest report", 1038],
    ] as const) {
      expect(await measured(card(page, name))).toEqual([x, 159, 364, 188]);
    }
    const kpis = page.getByRole("article");
    for (const [index, x] of [278, 563, 848, 1133].entries()) {
      expect(await measured(kpis.nth(index))).toEqual([x, 403, 269, 110]);
    }
    const issues = await measured(card(page, /^Top issues ·/));
    const health = await measured(card(page, "Network health"));
    expect(issues).toEqual([278, 533, 725, 337]);
    expect(health).toEqual([1019, 533, 383, 337]);
  });

  test("D1 hides the V1 cards at release MVP", async ({ page }) => {
    await openFrame(page, HOME, { choices: { ...DESIGNED, release: "mvp" } });
    await loaded(page);
    await expect(page.getByText("Key KPIs · North region")).toHaveCount(0);
    await expect(card(page, "Network health")).toHaveCount(0);
    const issues = card(page, /^Top issues ·/);
    const [x, y, width] = await measured(issues);
    expect([x, y, width]).toEqual([278, 367, 1124]);
    await issues.getByRole("link", { name: /^Open results/ }).click();
    await page.waitForURL(`**/analyses/${RUN}`);
  });

  test("D1, the rail and E7 agree on the approvals count", async ({ page }) => {
    await openFrame(page, HOME, { choices: DESIGNED });
    await loaded(page);
    const waiting = card(page, /^Waiting for you/);
    await expect(waiting.getByRole("heading")).toBeVisible();
    await expect(waiting.getByRole("listitem")).toHaveCount(3);
    await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
    await waiting.getByRole("link", { name: /^Open approvals/ }).click();
    await page.waitForURL(`**${APPROVALS}`);
    await expect(
      page.getByRole("tab", { name: /^Waiting for you/ }),
    ).toContainText("3");
    await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
  });

  test("D1 keeps the page working when one card fails", async ({ page }) => {
    const overrides = { reports: "error" };
    await openFrame(page, HOME, { choices: { ...DESIGNED, overrides } });
    const failed = page.getByRole("alert").filter({ hasText: "latest report" });
    await expect(failed).toContainText("Couldn't load the latest report");
    await expect(page.getByText("Analysed 06:38")).toBeVisible();
    await expect(card(page, /^Waiting for you/)).toBeVisible();
    await expect(firstIssue(page)).toHaveCount(1);
    await failed.getByRole("button", { name: "Retry" }).click();
    await expect(failed).toContainText("Couldn't load the latest report");
    await page.getByRole("link", { name: "Open results for 17 Nov" }).click();
    await page.waitForURL(`**/analyses/${RUN}`);
  });

  test("D1 shows another workspace none of North's figures", async ({
    page,
  }) => {
    await openFrame(page, `/w/${SOUTH}`, { choices: DESIGNED });
    await expect(page.getByText("No data yet")).toBeVisible();
    await expect(page.getByText(/956 cells|Sent 07:00|NR_0412_2/)).toHaveCount(
      0,
    );
  });

  for (const width of WIDTHS) {
    test(`D1 at the test widths: ${width}`, async ({ page }) => {
      await openFrame(page, HOME, { width, choices: DESIGNED });
      await loaded(page);
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(sideways).toBeLessThanOrEqual(0);
      const report = page.getByRole("link", { name: "Open today's report" });
      const upload = page.getByRole("button", { name: "Upload files" });
      const [[, first, wide], [, last]] = [
        await measured(upload),
        await measured(report),
      ];
      const phone = width === 390;
      expect(last! - first!).toBe(phone ? 48 : 0);
      if (phone) expect(wide).toBe(width - 32);
      const summary = [
        card(page, "Today's load"),
        card(page, /^Waiting for you/),
        card(page, "Latest report"),
      ];
      const rows = await Promise.all(summary.map((each) => tops(each)));
      const perRow = { 1920: 3, 1440: 3, 1280: 3, 1024: 2, 768: 2, 390: 1 }[
        width
      ];
      expect(rows.flat().filter((top) => top === rows[0]?.[0])).toHaveLength(
        perRow,
      );
      const kpiTops = await tops(page.getByRole("article"));
      const kpiRow = { 1920: 4, 1440: 4, 1280: 4, 1024: 3, 768: 3, 390: 1 }[
        width
      ];
      expect(kpiTops.filter((top) => top === kpiTops[0])).toHaveLength(kpiRow);
      const issues = card(page, /^Top issues ·/);
      const beside =
        (await measured(issues))[1] ===
        (await measured(card(page, "Network health")))[1];
      expect(beside).toBe(width >= 1024);
      await expect(issues.getByRole("table")).toBeVisible({ visible: !phone });
    });
  }
});
// D1's browser tests: the measured regions, MVP, the approvals count on E7 too, a failing card, another workspace, the test widths.

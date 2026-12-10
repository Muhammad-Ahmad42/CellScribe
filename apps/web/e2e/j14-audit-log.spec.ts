import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const PAGE = `/w/${NORTH}/settings/audit-log`;
const RUN = "019b8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const BASE: Choices = {
  rolePreset: "workspace_admin",
  release: "mvp",
  clock: "referenceMorning",
};

const open = (page: Page, width: number, path = PAGE, choices: Choices = {}) =>
  openFrame(page, path, { width, choices: { ...BASE, ...choices } });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J14 · Audit log", () => {
  for (const width of [1440, 390]) {
    test(`J14 at ${width} shows the chain and the events`, async ({ page }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Audit log", level: 1 }),
      ).toBeVisible();
      await expect(
        page.getByRole("region", { name: "Chain check" }),
      ).toContainText("Unbroken");
      await expect(page.getByText("Showing 24 events").first()).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j14-${width}.png`),
        fullPage: true,
      });
      expect(await seriousViolations(page, "main")).toEqual([]);
      await page.locator('[data-open-event="48228"]:visible').click();
      const drawer = page.getByRole("dialog", { name: "Event 48,228" });
      await expect(drawer).toContainText("Gemini Flash-Lite");
      await expect(page).toHaveURL(/event=48228/);
      await page.screenshot({
        path: test.info().outputPath(`j14-${width}-drawer.png`),
      });
      expect(await seriousViolations(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(page).not.toHaveURL(/event=/);
    });
  }

  test("J14 opens the agent's history from F3", async ({ page }) => {
    await open(page, 1440, `${PAGE}?actor=agent:${RUN}`);
    await expect(page.getByText("Showing 9 events").first()).toBeVisible();
    await expect(
      page.getByText("Only Email agent · Daily KPI report, 18 Nov"),
    ).toBeVisible();
  });

  test("J14 keeps its filters in the URL", async ({ page }) => {
    await open(page, 1440);
    await page
      .getByRole("group", { name: "Kind" })
      .getByRole("button", { name: "Approvals" })
      .click();
    await expect(page).toHaveURL(/kind=approval/);
    await page.getByLabel("From").fill("2026-11-18");
    await expect(page).toHaveURL(/since=2026-11-18/);
    await page.reload();
    await expect(page.getByText("Showing 3 events").first()).toBeVisible();
    await expect(page.getByLabel("From")).toHaveValue("2026-11-18");
    await page.getByRole("button", { name: "Clear the filters" }).click();
    await expect(page.getByText("Showing 24 events").first()).toBeVisible();
  });

  test("J14 shows Access denied without audit.read", async ({ page }) => {
    await open(page, 1440, PAGE, { rolePreset: "engineer" });
    await expect(
      page.getByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });
});
// J14's browser tests (J14 §13): 1440 and 390 with axe and the drawer, F3's run link, filters in the URL, and A8 without audit.read.

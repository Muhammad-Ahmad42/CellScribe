import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const PAGE = `/w/${NORTH}/settings/service-health`;
const BASE: Choices = {
  rolePreset: "workspace_admin",
  release: "mvp",
  clock: "referenceMorning",
};

const open = (page: Page, width: number, choices: Choices = {}) =>
  openFrame(page, PAGE, { width, choices: { ...BASE, ...choices } });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

const support = (page: Page) =>
  page.getByRole("region", { name: "Support access" });

test.describe("J21 · Service health and support", () => {
  for (const width of [1440, 390]) {
    test(`J21 at ${width} shows health and support`, async ({ page }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", {
          name: "Service health and support",
          level: 1,
        }),
      ).toBeVisible();
      await expect(page.getByRole("region", { name: "Mailbox" })).toContainText(
        "Connected",
      );
      await expect(support(page)).toContainText("Daniel Reyes");
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j21-${width}.png`),
        fullPage: true,
      });
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J21 opens a grant's use in the audit log", async ({ page }) => {
    await open(page, 1440);
    const link = support(page).getByRole("link", {
      name: "Open in the audit log for Daniel Reyes",
    });
    await expect(link).toHaveAttribute("href", /settings\/audit-log\?actor=/);
    await expect(link).toHaveAttribute("href", /since=2026-11-18/);
    await expect(link).toHaveAttribute("href", /until=2026-11-19/);
  });

  test("J21 grants support access with the form open", async ({ page }) => {
    await open(page, 1440);
    await support(page).getByRole("button", { name: "Grant access" }).click();
    await page.getByRole("combobox").click();
    await page
      .getByRole("option", { name: "Amira Haddad · CellScribe support" })
      .click();
    await page.getByLabel("Reason").fill("Check the PSCell counters on 0412");
    expect(await seriousViolations(page, "main")).toEqual([]);
    await page.getByRole("button", { name: "Grant read-only access" }).click();
    await expect(
      page.getByText(
        "Support access granted to Amira Haddad until 19 Nov · 08:40",
      ),
    ).toBeVisible();
  });

  test("J21 shows Access denied to a manager", async ({ page }) => {
    await open(page, 1440, { rolePreset: "manager" });
    await expect(
      page.getByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });
});
// J21's browser tests (J21 §13): health and support at 1440 and 390 with axe, the audit link, a grant, and A8 for a manager.

import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const LIBRARY = `/w/${NORTH}/settings/action-library`;
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "mvp" };

const open = (page: Page, width = 1440, path = LIBRARY, choices = {}) =>
  openFrame(page, path, { width, choices: { ...ADMIN, ...choices } });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

const card = (page: Page, name: string) => page.getByRole("region", { name });

test.describe("J13 · Action library", () => {
  for (const width of [1440, 390]) {
    test(`J13 at ${width}: the cards, the form and no sideways scroll`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Action library", level: 1 }),
      ).toBeVisible();
      const x2 = card(page, "Transport · X2 link degraded");
      await expect(
        x2.getByText("Check the X2 transport link on ring R-12"),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(await seriousViolations(page, "main")).toEqual([]);
      await page
        .getByRole("button", { name: "Add an action", exact: true })
        .click();
      await expect(
        page.getByRole("form", { name: "New action" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(await seriousViolations(page, "main")).toEqual([]);
    });
  }

  test("J13 keeps its filters in the URL", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Mobility, 0 actions" }).click();
    await expect(page).toHaveURL(/family=mobility/);
    await expect(card(page, "Transport · X2 link degraded")).toHaveCount(0);
    await page.getByRole("switch", { name: "Show retired actions" }).click();
    await expect(page).toHaveURL(/retired=1/);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Mobility, 0 actions" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("switch", { name: "Show retired actions" }),
    ).toBeChecked();
    await expect(
      card(page, "Mobility · missing neighbour relation"),
    ).toBeVisible();
  });

  test("J13 shows Access denied without library_actions.read", async ({
    page,
  }) => {
    await open(page, 1440, LIBRARY, { rolePreset: "care_agent" });
    await expect(page.getByText("You can't open this page")).toBeVisible();
  });
});
// Browser tests of J13: the page at 1440 and 390 with axe and the form open, the filters kept in the address, and A8 for a care agent.

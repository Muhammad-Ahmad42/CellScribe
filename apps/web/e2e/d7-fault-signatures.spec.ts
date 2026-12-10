import { expect, type Page, test } from "@playwright/test";

import { NORTH, openFrame, seriousViolations } from "./frame-kit";

const SIGNATURES = `/w/${NORTH}/fault-signatures`;
const CHOICES = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const table = (page: Page) =>
  page.getByRole("table", { name: "Fault signatures" });

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test("D7 opens the issues a rule raised", async ({ page }) => {
  await openFrame(page, SIGNATURES, { choices: CHOICES });
  await expect(table(page)).toBeVisible();
  const first = table(page).getByRole("button", { name: /^Transport · X2/ });
  await first.click();
  const panel = page.getByRole("region", {
    name: "Transport · X2 degradation",
  });
  const link = panel.getByRole("link", { name: "NR_0412_2" });
  await expect(link).toBeVisible();
  await panel.getByRole("button", { name: "Open issues" }).click();
  await expect(
    panel.getByRole("heading", { name: "Latest issues" }),
  ).toBeFocused();
  await link.click();
  await page.waitForURL(/\/issues\//);
});

test("D7 shows cards on a phone", async ({ page }) => {
  await openFrame(page, SIGNATURES, { width: 390, choices: CHOICES });
  await expect(
    page.getByRole("list", { name: "Fault signatures" }),
  ).toBeVisible();
  await expect(table(page)).toBeHidden();
  await noSideways(page);
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 1024, 390]) {
    test(`D7 passes accessibility checks in both themes: ${theme}, ${width}`, async ({
      page,
    }) => {
      await openFrame(page, SIGNATURES, { theme, width, choices: CHOICES });
      const visible = page
        .getByText("X2 degradation")
        .filter({ visible: true });
      await expect(visible.first()).toBeVisible();
      await expect(page.locator("main [aria-busy=true]")).toHaveCount(0);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
}
// Browser tests of D7: the issues a rule raised, cards on a phone, and accessibility in both themes at three widths.

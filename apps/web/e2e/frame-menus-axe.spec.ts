import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { APPROVALS, openFrame, seriousViolations } from "./frame-kit";

const MANY = { variants: { session: "manyWorkspaces" } };

const workspace = (page: Page) =>
  page.getByRole("button", { name: /switch workspace/ }).last();

async function namedApart(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withRules(["label-content-name-mismatch"])
    .analyze();
  return violations.flatMap(({ nodes }) => nodes.map(({ html }) => html));
}

async function passesAxe(page: Page) {
  await page.waitForTimeout(400);
  expect(await seriousViolations(page)).toEqual([]);
  expect(await namedApart(page)).toEqual([]);
}

for (const width of [1440, 390]) {
  test(`O1 passes axe while it is open at ${width}`, async ({ page }) => {
    await openFrame(page, APPROVALS, { width });
    await workspace(page).click();
    await page
      .getByRole(width === 390 ? "button" : "menuitemradio", {
        name: /^South region/,
      })
      .waitFor();
    await passesAxe(page);
  });

  test(`O1's search form passes axe while it is open at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width, choices: MANY });
    await workspace(page).click();
    await page.getByRole("combobox").waitFor();
    await passesAxe(page);
  });

  test(`O2 passes axe while it is open at ${width}`, async ({ page }) => {
    await openFrame(page, APPROVALS, { width });
    await page.getByRole("button", { name: "Your account" }).click();
    await page.getByRole("menuitem", { name: "Profile" }).waitFor();
    await passesAxe(page);
  });
}

test("O1 gives focus back to its button, and the page behind is whole again", async ({
  page,
}) => {
  await openFrame(page, APPROVALS);
  await workspace(page).click();
  await expect(page.locator("[inert] main, main[inert]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(workspace(page)).toBeFocused();
  await expect(page.locator("[inert] main, main[inert]")).toHaveCount(0);
});
// B66: axe on O1's menu, search form and sheet and on O2, open, and the page behind a menu inert only while it is open.

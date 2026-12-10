import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const CHANGES = `/w/${NORTH}/changes`;
const OPEN: Choices = {
  release: "v1",
  rolePreset: "engineer",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const form = (page: Page) =>
  page.getByRole("form", { name: "Register a change" });

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

async function fillValid(page: Page) {
  const box = form(page);
  await box
    .getByRole("textbox", { name: "What changed" })
    .fill("Tilt +1° on NR_0412_2");
  await box.getByRole("combobox", { name: "Cells" }).fill("NR_04");
  await page.getByRole("option", { name: "NR_0412_2" }).click();
  await box.locator('input[name="date"]').fill("2026-11-17");
  await box.locator('input[name="time"]').fill("14:00");
}

test.describe("D9 · Changes", () => {
  test("D9 at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, CHANGES, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Changes" }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("link", { name: "X2 link repaired on ring R-12" })
          .filter({ visible: true })
          .first(),
      ).toBeVisible();
      await expect(page.getByText("How a change is judged")).toBeVisible();
      await noSideways(page);
    }
  });

  test("D9 registers a change and opens its verification", async ({ page }) => {
    await openFrame(page, CHANGES, { choices: OPEN });
    await page.getByRole("button", { name: "Register a change" }).click();
    await expect(
      form(page).getByRole("textbox", { name: "What changed" }),
    ).toBeFocused();
    await fillValid(page);
    await form(page).getByRole("button", { name: "Register change" }).click();
    await page.waitForURL(new RegExp(`/w/${NORTH}/changes/[0-9a-f-]+$`));
    await expect(
      page.getByText("Change registered · Tilt +1° on NR_0412_2", {
        exact: true,
      }),
    ).toBeVisible();
  });

  test("D9 keeps a half-typed change", async ({ page }) => {
    await openFrame(page, CHANGES, { choices: OPEN });
    await page.getByRole("button", { name: "Register a change" }).click();
    await form(page)
      .getByRole("textbox", { name: "What changed" })
      .fill("Half typed");
    await page.getByRole("link", { name: "Home" }).first().click();
    const asked = page.getByRole("alertdialog", {
      name: "Leave without saving?",
    });
    await asked.getByRole("button", { name: "Leave" }).click();
    await expect(page).not.toHaveURL(/\/changes/);
    await page.goto(CHANGES);
    await page.getByRole("button", { name: "Register a change" }).click();
    await expect(
      form(page).getByRole("textbox", { name: "What changed" }),
    ).toHaveValue("Half typed");
  });

  test("D9 shows cards on a phone", async ({ page }) => {
    await openFrame(page, CHANGES, { width: 390, choices: OPEN });
    await expect(page.locator("li[data-change-card]").first()).toBeVisible();
    await expect(page.getByRole("table")).toBeHidden();
    await page.getByRole("button", { name: "Register a change" }).click();
    const box = await form(page).boundingBox();
    expect(box?.width ?? 0).toBeLessThanOrEqual(390);
    await noSideways(page);
  });

  test("D9 filters by verdict in the address", async ({ page }) => {
    await openFrame(page, CHANGES, { choices: OPEN });
    await page.getByRole("combobox", { name: "Verdict" }).click();
    await page.getByRole("option", { name: /^Failed/ }).click();
    await expect(page).toHaveURL(/\?verdict=fail$/);
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Verdict" })).toContainText(
      "Failed",
    );
  });

  test("D9 is not found with the flag off", async ({ page }) => {
    await openFrame(page, CHANGES, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });

  test("D9 passes accessibility checks in both themes", async ({ browser }) => {
    for (const theme of ["dark", "light"]) {
      for (const width of [1440, 390]) {
        const context = await browser.newContext();
        const page = await context.newPage();
        await openFrame(page, CHANGES, { width, theme, choices: OPEN });
        await expect(page.getByText("How a change is judged")).toBeVisible();
        await page.getByRole("button", { name: "Register a change" }).click();
        await expect(form(page)).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
        await context.close();
      }
    }
  });
});
// Browser tests of D9: 1440 and 390, register and open D10, the kept draft, phone cards, the verdict in the address, the flag off and axe.

import { expect, type Page, test } from "@playwright/test";

import { seriousViolations } from "./frame-kit";
import {
  noSideways,
  openIssue,
  openResults,
  type Opening,
  worklist,
} from "./worklist-kit";

const causes = (page: Page) =>
  page.getByRole("region", { name: "Likely causes", exact: true });
const rejectOnD4 = (page: Page) =>
  causes(page)
    .getByRole("button", { name: /^Reject / })
    .first();
const causeOnE6 = (page: Page) =>
  page
    .getByRole("button", { name: /Give feedback on the likely cause/ })
    .first();
const checkForm = (page: Page) =>
  page.getByRole("dialog", { name: "Is this the right cause?" });
const rejectForm = (page: Page) =>
  page.getByRole("dialog", { name: "Reject the cause" });

test("O8 opens its reject form from D4", async ({ page }) => {
  await openIssue(page);
  await rejectOnD4(page).click();
  const dialog = rejectForm(page);
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("CellScribe suggested");
  await expect(dialog.getByRole("radio").first()).toBeFocused();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(rejectOnD4(page)).toBeFocused();
  await causes(page)
    .getByRole("button", { name: /^Accept / })
    .first()
    .click();
  await expect(causes(page).getByText("Accepted by you")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("O8 offers only Not sure yet when the issue has one cause", async ({
  page,
}) => {
  await openIssue(page, { choices: worklist("issueOneCause") });
  await rejectOnD4(page).click();
  const dialog = rejectForm(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("radio")).toHaveCount(1);
  await expect(
    dialog.getByRole("radio", { name: "Not sure yet" }),
  ).toBeVisible();
});

test("O8 opens its check form from E6", async ({ page }) => {
  await openResults(page);
  const trigger = causeOnE6(page);
  await trigger.click();
  const dialog = checkForm(page);
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Transport · X2 link degraded");
  await expect(dialog.getByRole("heading")).toBeFocused();
  await dialog.getByRole("button", { name: "Accept cause" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Cause accepted · NR_0412_2")).toBeVisible();
  await expect(trigger).toBeFocused();
});

test("O8 rejects a cause and D4 then reads Rejected by you", async ({
  page,
}) => {
  await openIssue(page);
  await rejectOnD4(page).click();
  const dialog = rejectForm(page);
  await dialog.getByRole("radio", { name: /Mobility/ }).check();
  await dialog.getByRole("textbox").fill("The neighbour was missing");
  await dialog.getByRole("button", { name: "Reject cause" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Feedback saved · NR_0412_2")).toBeVisible();
  await expect(causes(page).getByText("Rejected by you")).toBeVisible();
});

test("O8 keeps a typed note from Escape", async ({ page }) => {
  await openIssue(page);
  await rejectOnD4(page).click();
  const dialog = rejectForm(page);
  await dialog.getByRole("textbox").fill("Do not lose me");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox")).toHaveValue("Do not lose me");
  await dialog.getByRole("textbox").fill("");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

for (const width of [1440, 1024, 768, 390]) {
  test(`O8 at four widths, ${width}`, async ({ page }) => {
    await openIssue(page, { width });
    await rejectOnD4(page).click();
    const dialog = rejectForm(page);
    const phone = width < 768;
    await expect
      .poll(async () => Math.round((await dialog.boundingBox())?.width ?? 0))
      .toBe(phone ? width - 40 : 460);
    const cancel = await dialog
      .getByRole("button", { name: "Cancel" })
      .boundingBox();
    const main = await dialog
      .getByRole("button", { name: "Reject cause" })
      .boundingBox();
    expect((main?.y ?? 0) > (cancel?.y ?? 0)).toBe(phone);
    await noSideways(page);
  });
}

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 768, 390]) {
    const opening: Opening = { theme, width };
    test(`O8 passes accessibility checks in both themes, D4 ${theme} at ${width}`, async ({
      page,
    }) => {
      await openIssue(page, opening);
      await rejectOnD4(page).click();
      await expect(rejectForm(page)).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
  test(`O8 passes accessibility checks in both themes, E6 ${theme}`, async ({
    page,
  }) => {
    await openResults(page, { theme });
    await causeOnE6(page).click();
    await expect(checkForm(page)).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
}
// Browser tests of O8 (O8 §13): its two openers, the typed note and Escape, four widths and accessibility in both themes.

import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const SETTINGS = `/w/${NORTH}/settings/email-agent`;
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "mvp" };

const open = (page: Page, width: number, tab = "", choices = ADMIN) =>
  openFrame(page, `${SETTINGS}${tab}`, { width, choices, theme: "dark" });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J10 · Email agent settings", () => {
  for (const width of [1440, 390]) {
    test(`J10 at ${width}: each tab, no sideways scroll, no serious axe finding`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Email agent settings", level: 1 }),
      ).toBeVisible();
      await expect(page.getByRole("radio", { name: "Advise" })).toBeChecked();
      expect(await seriousViolations(page)).toEqual([]);
      for (const [tab, mark] of [
        ["Approvers", "Who approves what"],
        ["Senders and attachments", "Sender allowlist"],
      ] as const) {
        await page.getByRole("tab", { name: tab }).click();
        await expect(page.getByRole("heading", { name: mark })).toBeVisible();
        await expect(page.getByRole("combobox").first()).toBeVisible();
        expect(await sideways(page)).toBeLessThanOrEqual(0);
        expect(await seriousViolations(page)).toEqual([]);
        await page.screenshot({
          path: test.info().outputPath(`j10-${width}-${tab.length}.png`),
          fullPage: true,
        });
      }
    });
  }

  test("J10 names approvers per item type", async ({ page }) => {
    await open(page, 1440, "?tab=approvers", {
      ...ADMIN,
      variants: { emailAgent: "approversNotAllowed" },
    });
    await page.getByRole("button", { name: "Add a person" }).first().click();
    await page.getByRole("combobox", { name: /Approver 2 for Notes/ }).click();
    await page.getByRole("option", { name: /Ayesha Example/ }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByText(
        "Omer Farooq can't approve this kind of item. Choose someone else.",
      ),
    ).toBeVisible();
  });

  test("J10 adds and removes allowlist senders", async ({ page }) => {
    await open(page, 1440, "?tab=senders");
    const pattern = page.getByRole("textbox", { name: "Address or domain" });
    await pattern.fill("oss@operator.example");
    await pattern.press("Enter");
    await expect(
      page.getByText("Sender added · oss@operator.example", { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("row").nth(1)).toContainText(
      "oss@operator.example",
    );
    await pattern.fill("@example.com");
    await pattern.press("Enter");
    await expect(
      page.getByText("That sender is already on the allowlist.", {
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: "Remove oss@operator.example from the allowlist",
      })
      .click();
    await expect(
      page.getByText("Sender removed · oss@operator.example", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(
      page.getByText("Sender back on the allowlist · oss@operator.example", {
        exact: true,
      }),
    ).toBeVisible();
  });
});
// Flow tests for J10 (J10 §13): each tab at 1440 and 390 with axe, a refused approver's 422, and the allowlist's add, 409, remove and Undo.

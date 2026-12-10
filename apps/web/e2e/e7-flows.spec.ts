import { expect, test } from "@playwright/test";

import {
  E7_CHOICES,
  items,
  NOTE,
  openFromRail,
  rulesShown,
} from "./approvals-kit";
import { APPROVALS, approvalsLink, NORTH, openFrame } from "./frame-kit";

const REGULATOR = "Regulator desk · weekly availability, North region";

test.describe("E7 · Approvals, flows", () => {
  test("E7 approves an item and moves it to decided today, the rail and D1 changing with it", async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { choices: E7_CHOICES });
    await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
    await page.getByRole("button", { name: `Approve ${NOTE}` }).click();
    await expect(
      page.getByText("Note approved · NR_0412_2").first(),
    ).toBeVisible();
    await expect(items(page)).toHaveCount(2);
    await expect(approvalsLink(page, ", 2 waiting for you")).toBeVisible();
    await expect(page.getByRole("link", { name: REGULATOR })).toBeFocused();
    await page.getByRole("tab", { name: /^Decided today,\s?5$/ }).click();
    const row = page.getByRole("row", { name: /Note · NR_0412_2/ });
    await expect(row.getByText("Approved", { exact: true })).toBeVisible();
    await expect(row.getByText("You", { exact: true })).toBeVisible();
    await expect(row.getByText("08:40", { exact: true })).toBeVisible();
    await openFromRail(page, "Home");
    const card = page.getByRole("region", { name: /^Waiting for you/ });
    await expect(card.getByText("Waiting for you, 2 items")).toBeAttached();
    await expect(card).not.toContainText("NR_0412_2");
  });

  test("E7 rejects an item with a reason", async ({ page }) => {
    await openFrame(page, APPROVALS, { choices: E7_CHOICES });
    const reject = page.getByRole("button", { name: `Reject ${NOTE}` });
    await reject.click();
    const dialog = page.getByRole("dialog", { name: `Reject ${NOTE}` });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(reject).toBeFocused();
    await reject.click();
    await dialog.getByRole("radio", { name: "The cause is wrong" }).click();
    await dialog.getByRole("button", { name: `Reject ${NOTE}` }).click();
    await expect(
      page.getByText("Note rejected · NR_0412_2").first(),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: REGULATOR })).toBeFocused();
    await page.getByRole("tab", { name: /^Decided today/ }).click();
    await expect(
      page.getByRole("row", { name: /Note · NR_0412_2/ }),
    ).toContainText("Rejected · cause is wrong");
  });

  test("E7 keeps its tab and type in the URL across a reload", async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { choices: E7_CHOICES });
    const chip = page
      .getByRole("group", { name: "Filter by type" })
      .getByRole("button", { name: /^Compliance packs/ });
    await chip.click();
    await expect(page).toHaveURL(/\?type=compliance_pack$/);
    await page.reload();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(items(page)).toHaveCount(1);
    await page.getByRole("tab", { name: /^Waiting for others/ }).click();
    await expect(page).toHaveURL(/\?tab=waiting-for-others$/);
    await page.reload();
    await expect(
      page.getByRole("tab", { name: /^Waiting for others/ }),
    ).toHaveAttribute("aria-selected", "true");
  });

  test("E7 opens a reply's page from Review, and its crumb leads back", async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { choices: E7_CHOICES });
    await rulesShown(page);
    await page
      .getByRole("link", {
        name: "Review the external reply to regulator desk",
      })
      .click();
    await expect(page).toHaveURL(
      `/w/${NORTH}/email-agent/replies/019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04?from=approvals`,
    );
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Approvals" })
      .click();
    await expect(page).toHaveURL(APPROVALS);
  });
});
// E7's browser flows (E7 §13): approve with the rail and D1, reject with a reason, the URL across a reload, and Review's page.

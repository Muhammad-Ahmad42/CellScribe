import { expect, type Page, test } from "@playwright/test";

import { type Choices, openFrame, seriousViolations } from "./frame-kit";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const PAGE = `/w/${WS}/settings/recipient-lists`;
const RAN = "019a6f50-2b3c-7d4e-9f50-6b7c8d9e0f12";
const ADMIN: Choices = { rolePreset: "workspace_admin" };

const open = (page: Page, width: number, search = "", choices = ADMIN) =>
  openFrame(page, `${PAGE}${search}`, { width, choices });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.describe("J11 · Recipient lists", () => {
  for (const width of [1440, 390]) {
    test(`J11 at ${width}: the lists, the drawer and no sideways scroll`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(
        page.getByRole("heading", { name: "Recipient lists", level: 1 }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Lists · 3" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j11-${width}.png`),
        fullPage: true,
      });
      await page
        .getByRole("button", { name: "Open Optimisation team" })
        .click();
      const drawer = page.getByRole("dialog", { name: "Optimisation team" });
      await expect(drawer.getByText("Members · 4")).toBeVisible();
      await page.screenshot({
        path: test.info().outputPath(`j11-${width}-drawer.png`),
      });
      expect(await seriousViolations(page)).toEqual([]);
    });
  }

  test("J11 opens a list and a waiting change from their links", async ({
    page,
  }) => {
    await open(page, 1440, `?list=${RAN}`);
    const drawer = page.getByRole("dialog", { name: "RAN optimisation" });
    await expect(drawer.getByText("Waiting for another admin")).toBeVisible();
    await page.goBack();
    await expect(drawer).toBeHidden();
  });

  test("J11 approves another admin's change", async ({ page }) => {
    await open(page, 1440);
    await page
      .getByRole("button", { name: "Review the change to RAN optimisation" })
      .first()
      .click();
    const drawer = page.getByRole("dialog", { name: "RAN optimisation" });
    await drawer.getByRole("button", { name: "Approve the change" }).click();
    await expect(
      page.getByText("Change approved · RAN optimisation").first(),
    ).toBeVisible();
    await expect(drawer.getByText(/^Approved by you at/)).toBeVisible();
  });

  test("J11 sends a list change for approval", async ({ page }) => {
    await open(page, 390);
    await page.getByRole("button", { name: "Open Transport team" }).click();
    await page.getByRole("button", { name: "Edit the list" }).click();
    const form = page.getByRole("dialog", { name: "Edit Transport team" });
    await form.getByRole("button", { name: "Add an address" }).click();
    await form
      .getByRole("textbox", { name: "Address 1" })
      .fill("ops@operator.example");
    await form.getByRole("button", { name: "Send for approval" }).click();
    await expect(
      page.getByText("Change sent for approval · Transport team").first(),
    ).toBeVisible();
    await expect(
      page
        .getByRole("dialog", { name: "Transport team" })
        .getByText("Waiting for another admin"),
    ).toBeVisible();
    await page
      .getByRole("dialog", { name: "Transport team" })
      .getByRole("button", { name: "Close" })
      .click();
    await expect(
      page
        .getByRole("article", { name: "Transport team" })
        .getByText("Change waiting"),
    ).toBeVisible();
  });
});
// Flow tests for J11 at 1440 and 390: the lists and drawer with an axe check, a link and Back, approving, and sending a change.

import { expect, type Page, test } from "@playwright/test";

import { APPROVALS, NORTH, openFrame, openSheet } from "./frame-kit";

const EDGE = 16;
const PHONE = 390;

const exposedUnderBadge = (page: Page) =>
  page.evaluate(() => {
    const area = document
      .querySelector("[data-demo-badge]")
      ?.getBoundingClientRect();
    if (!area) return ["no badge"];
    return [...document.querySelectorAll("a[href], button")]
      .filter((control) => !control.closest("[aria-hidden='true'], [inert]"))
      .filter((control) => {
        const box = control.getBoundingClientRect();
        const shown = box.width > 0 && box.height > 0;
        const apart =
          box.right <= area.left ||
          box.left >= area.right ||
          box.bottom <= area.top ||
          box.top >= area.bottom;
        return shown && !apart;
      })
      .map((control) => control.outerHTML.slice(0, 80));
  });

test("C1 AC28 at 390: the Demo data badge covers no control of the open menu sheet", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, { width: PHONE });
  await openSheet(page, PHONE);
  await expect(page.locator("html")).toHaveAttribute("data-foot-sheet", "1");
  await expect(page.locator("[data-demo-badge]")).toBeVisible();
  expect(await exposedUnderBadge(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveAttribute("data-foot-sheet");
});

test("C1 AC28 at 390: the Demo data badge covers no control of O1's phone sheet", async ({
  page,
}) => {
  await openFrame(page, `/w/${NORTH}`, { width: PHONE });
  await page
    .getByRole("button", { name: "North region, switch workspace" })
    .click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await expect(page.locator("[data-demo-badge]")).toBeVisible();
  expect(await exposedUnderBadge(page)).toEqual([]);
});

const OVERLAYS = [
  ["O3", /^Notifications/, "menu", "Notifications"],
  ["O4", "Help", "dialog", "Help"],
] as const;

for (const [id, trigger, role, name] of OVERLAYS) {
  test(`${id} at 390 keeps 16 from each edge of the screen`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width: PHONE });
    await page
      .getByRole("banner")
      .getByRole("button", { name: trigger })
      .click();
    const panel = page.getByRole(role, { name });
    await expect(panel).toBeVisible();
    await expect
      .poll(async () => (await panel.boundingBox())?.x ?? 0)
      .toBeGreaterThanOrEqual(EDGE - 1);
    const box = await panel.boundingBox();
    expect(box?.x ?? 0).toBeLessThanOrEqual(EDGE + 1);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeGreaterThanOrEqual(
      PHONE - EDGE - 1,
    );
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
      PHONE - EDGE + 1,
    );
  });
}

test("O4 Default shows Contact support by mail and Service status in a new tab", async ({
  page,
}) => {
  await openFrame(page, APPROVALS);
  await page.getByRole("banner").getByRole("button", { name: "Help" }).click();
  const panel = page.getByRole("dialog", { name: "Help" });
  const contact = panel.getByRole("link", { name: "Contact support" });
  await expect(contact).toHaveAttribute(
    "href",
    "mailto:support@cellscribe.example",
  );
  await expect(contact).not.toHaveAttribute("target", /.+/);
  await expect(
    panel.getByRole("link", {
      name: "Service status, opens in a new tab",
    }),
  ).toHaveAttribute("target", "_blank");
});

test("O4 No contact set: the session's noSupport variant hides both outside links", async ({
  page,
}) => {
  await openFrame(page, APPROVALS, {
    choices: { variants: { session: "noSupport" } },
  });
  await page.getByRole("banner").getByRole("button", { name: "Help" }).click();
  const panel = page.getByRole("dialog", { name: "Help" });
  await expect(panel.getByRole("region", { name: "Support" })).toBeVisible();
  await expect(panel.getByRole("link")).toHaveCount(0);
});
// C1 AC28 with the menu sheet and O1's sheet open at 390; O3 and O4 16 from the edges at 390; O4's links from the public settings.

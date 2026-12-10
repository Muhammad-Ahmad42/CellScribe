import { expect, type Page } from "@playwright/test";

import { mainNav, NORTH } from "./frame-kit";

export const REPLY = `/w/${NORTH}/email-agent/replies/019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04`;
export const NOTE = "the note on NR_0412_2";

export const designed = (session: string) => ({
  release: "v1",
  clock: "referenceMorning",
  variants: { session },
});

export const F5_CHOICES = designed("designedShell");
export const E7_CHOICES = designed("designedShellChanges");

export const replyVariant = (emailAgent: string) => ({
  ...F5_CHOICES,
  variants: { ...F5_CHOICES.variants, emailAgent },
});

export async function rounded(page: Page, selector: string, index = 0) {
  const found = await page.locator(selector).nth(index).boundingBox();
  if (!found) return null;
  const { x, y, width, height } = found;
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export async function sideways(page: Page) {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
}

export const dialogSettled = (page: Page) =>
  page.waitForFunction(() => {
    const dialog = document.querySelector("[role=dialog]");
    if (!dialog) return false;
    const style = getComputedStyle(dialog);
    return (
      style.opacity === "1" &&
      ["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(style.transform)
    );
  });

export const replyTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Reply to the regulator desk" });

export const banner = (page: Page) =>
  page.locator('main [tabindex="-1"] > [role=status]');

export async function bannerSays(page: Page, lead: string, time: string) {
  await expect(banner(page)).toContainText(lead);
  await expect(banner(page).locator("time [aria-hidden]").first()).toHaveText(
    time,
  );
}

export const themed = (page: Page, theme: string) =>
  expect(page.locator("html")).toHaveAttribute("data-theme", theme);

export const items = (page: Page) => page.getByRole("article");

export const rulesShown = (page: Page) =>
  expect(page.getByText("Email agent level: Advise")).toBeVisible();

export async function openFromRail(page: Page, name: string) {
  await mainNav(page).getByRole("link", { name, exact: true }).click();
}
// What E7's and F5's browser tests share: the designed choices, boxes, the dialog at rest, the release banner and the lists.

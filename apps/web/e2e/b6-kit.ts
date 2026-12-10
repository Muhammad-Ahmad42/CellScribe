import { expect, type Page } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

export const INVITATIONS = `/w/${NORTH}/setup/invitations`;

export const ADMIN: Choices = {
  rolePreset: "org_admin",
  release: "mvp",
  clock: "referenceMorning",
};

export const withAdmin = (choices: Choices = {}): Choices => ({
  ...ADMIN,
  ...choices,
});

export const variant = (name: string, scenario?: string): Choices =>
  withAdmin({ variants: { admin: name }, ...(scenario ? { scenario } : {}) });

export async function openInvitations(
  page: Page,
  options: { width?: number; theme?: string; choices?: Choices } = {},
) {
  const { width, theme, choices } = options;
  await openFrame(page, INVITATIONS, {
    width,
    theme,
    choices: withAdmin(choices),
  });
}

export const inviteButton = (page: Page) =>
  page.getByRole("main").getByRole("button", { name: "Invite people" }).first();

export const dialogOf = (page: Page) =>
  page.getByRole("dialog", { name: "Invite people" });

export const table = (page: Page) =>
  page.getByRole("table", { name: "Invitations for North region" });

export async function openDialog(page: Page) {
  await inviteButton(page).click();
  await expect(dialogOf(page)).toBeVisible();
  await expect(
    dialogOf(page).getByRole("checkbox", { name: "North region" }),
  ).toBeVisible();
  await page.waitForFunction(() => {
    const found = document.querySelector("[role=dialog]");
    return found ? getComputedStyle(found).opacity === "1" : false;
  });
}

export async function fillFirst(page: Page, email: string, role: string) {
  const dialog = dialogOf(page);
  await dialog.getByRole("textbox", { name: "Work email" }).first().fill(email);
  await dialog.getByRole("combobox").first().click();
  await page.getByRole("option", { name: role, exact: true }).click();
}

export const violations = (page: Page) => seriousViolations(page);

export const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
// What B6's and O12's browser tests share: the admin's choices, the page and the dialog opened, and the first row filled.

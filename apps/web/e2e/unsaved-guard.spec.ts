import { expect, type Page, test } from "@playwright/test";

import { mainNav } from "./frame-kit";
import { ISSUE, noteButton, openIssue } from "./worklist-kit";

const TYPED = "The ring was healthy until 06:00.";

const field = (page: Page) => page.getByRole("textbox", { name: "Note text" });

const question = (page: Page, name: string) =>
  page.getByRole("alertdialog", { name });

const home = (page: Page) =>
  mainNav(page).getByRole("link", { name: "Home", exact: true });

async function typeNote(page: Page, open = false) {
  await openIssue(page, { choices: { open } });
  await noteButton(page, "Edit").click();
  await field(page).fill(TYPED);
}

async function chooseWorkspace(page: Page, name: RegExp) {
  await page
    .getByRole("button", { name: /switch workspace/ })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function chooseSignOut(page: Page) {
  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
}

test("The guard asks before a link leaves typed text, and Stay keeps it", async ({
  page,
}) => {
  await typeNote(page);
  await home(page).click();
  const asked = question(page, "Leave without saving?");
  await expect(asked).toContainText("kept in this tab");
  await expect(asked.getByRole("button", { name: "Stay" })).toBeFocused();
  await asked.getByRole("button", { name: "Stay" }).click();
  await expect(page).toHaveURL(new RegExp(`${ISSUE}$`));
  await expect(field(page)).toHaveValue(TYPED);
});

test("The guard lets a person leave, and the draft is there again", async ({
  page,
}) => {
  await typeNote(page);
  await home(page).click();
  await question(page, "Leave without saving?")
    .getByRole("button", { name: "Leave" })
    .click();
  await expect(page).not.toHaveURL(/issues/);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${ISSUE}$`));
  await noteButton(page, "Edit").click();
  await expect(field(page)).toHaveValue(TYPED);
});

test("A saved note leaves no draft and no question", async ({ page }) => {
  await typeNote(page);
  await noteButton(page, "Save the note").click();
  await expect(noteButton(page, "Edit")).toBeFocused();
  await home(page).click();
  await expect(page).not.toHaveURL(/issues/);
  expect(
    await page.evaluate(() =>
      Object.keys(sessionStorage).filter((key) => key.includes("draft")),
    ),
  ).toEqual([]);
});

test("An untouched editor is left without a question", async ({ page }) => {
  await openIssue(page);
  await noteButton(page, "Edit").click();
  await home(page).click();
  await expect(page).not.toHaveURL(/issues/);
});

test("The browser asks before the tab is closed on typed text", async ({
  page,
}) => {
  await typeNote(page);
  const asked = new Promise<string>((resolve) => {
    page.once("dialog", (dialog) => {
      resolve(dialog.type());
      void dialog.accept();
    });
  });
  await page.close({ runBeforeUnload: true });
  expect(await asked).toBe("beforeunload");
});

test("O1 guards unsaved input before switching", async ({ page }) => {
  await typeNote(page);
  await chooseWorkspace(page, /^South region/);
  const asked = question(page, "Switch workspace without saving?");
  await asked.getByRole("button", { name: "Stay" }).click();
  await expect(page).toHaveURL(new RegExp(`${ISSUE}$`));
  await expect(field(page)).toHaveValue(TYPED);
  await chooseWorkspace(page, /^South region/);
  await asked.getByRole("button", { name: "Switch workspace" }).click();
  await expect(page).not.toHaveURL(new RegExp(`${ISSUE}$`));
  expect(
    await page.evaluate(() =>
      Object.keys(sessionStorage).filter((key) => key.includes("draft")),
    ),
  ).toEqual([]);
});

test("O2 guards unsaved input before signing out", async ({ page }) => {
  await typeNote(page);
  await chooseSignOut(page);
  const asked = question(page, "Sign out without saving?");
  await asked.getByRole("button", { name: "Stay" }).click();
  await expect(field(page)).toHaveValue(TYPED);
  await chooseSignOut(page);
  await asked.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
});

test("O14 signs out after the unsaved-changes guard", async ({ page }) => {
  await typeNote(page, true);
  await page.getByRole("button", { name: "Session ending soon" }).click();
  const ending = page.getByRole("alertdialog", { name: /session ends/ });
  const leave = ending.getByRole("button", { name: "Sign out" });
  await leave.press("Enter");
  const asked = question(page, "Sign out without saving?");
  await asked.getByRole("button", { name: "Stay" }).press("Enter");
  await expect(asked).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`${ISSUE}$`));
  await leave.press("Enter");
  await asked.getByRole("button", { name: "Sign out" }).press("Enter");
  await expect(page).toHaveURL(/\/sign-in/);
});
// The unsaved-changes guard and the drafts (06 §10, P162): links, unload, the workspace switch and sign-out, on D4's note editor.

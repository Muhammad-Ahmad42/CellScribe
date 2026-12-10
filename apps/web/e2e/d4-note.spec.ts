import { expect, test } from "@playwright/test";

import { APPROVALS, approvalsLink, mainNav, openFrame } from "./frame-kit";
import {
  issuesCard,
  noteButton,
  noteCard,
  notesCard,
  openIssue,
  openReject,
  RUN_ID,
  worklist,
} from "./worklist-kit";

const CELL = "NR_0412_2";

test("D4 approves the note", async ({ page }) => {
  await openIssue(page);
  await noteButton(page, "Approve note").click();
  await expect(
    noteCard(page).getByText("Approved by you at 08:40."),
  ).toBeFocused();
  await expect(page.getByText(`Note approved · ${CELL}`).first()).toBeVisible();
  await expect(noteButton(page, "Approve note")).toHaveCount(0);
});

test("D4's approval reaches the rail, E6 and E7 without a reload", async ({
  page,
}) => {
  await openIssue(page);
  await expect(approvalsLink(page, ", 3 waiting for you")).toBeVisible();
  await noteButton(page, "Approve note").click();
  await expect(approvalsLink(page, ", 2 waiting for you")).toBeVisible();
  await page.getByRole("button", { name: "Open results" }).click();
  await page.waitForURL(`**/analyses/${RUN_ID}`);
  const row = issuesCard(page)
    .getByRole("row")
    .filter({ hasText: CELL })
    .first();
  await expect(row).toContainText("Approved");
  await expect(row).not.toContainText("Waiting for you");
  await expect(notesCard(page)).toBeVisible();
  await expect(
    notesCard(page).getByRole("row").filter({ hasText: CELL }),
  ).toHaveCount(0);
  await approvalsLink(page, ", 2 waiting for you").click();
  await page.waitForURL(`**${APPROVALS}`);
  await expect(
    page.getByRole("tab", { name: /^Waiting for you/ }),
  ).toContainText("2");
  await expect(
    page.getByRole("button", { name: `Approve the note on ${CELL}` }),
  ).toHaveCount(0);
});

test("D4 shows a decision made on E7", async ({ page }) => {
  await openFrame(page, APPROVALS, {
    choices: {
      release: "v1",
      clock: "referenceMorning",
      variants: { session: "designedShell" },
    },
  });
  await page
    .getByRole("button", { name: `Approve the note on ${CELL}` })
    .click();
  await expect(approvalsLink(page, ", 2 waiting for you")).toBeVisible();
  await mainNav(page).getByRole("link", { name: "Home", exact: true }).click();
  await page.getByRole("link", { name: CELL }).first().click();
  await page.waitForURL("**/issues/**");
  await expect(
    noteCard(page).getByText("Approved by you at 08:40."),
  ).toBeVisible();
});

test("D4 explains the approval a role cannot give", async ({ page }) => {
  await openIssue(page, { choices: { rolePreset: "engineer" } });
  await page.keyboard.press("Tab");
  for (const name of ["Approve note", "Reject"]) {
    const button = noteButton(page, name);
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await button.focus();
    await expect(page.getByRole("tooltip")).toContainText(
      "Needs the Reviewer or Manager role.",
    );
  }
  await noteButton(page, "Edit").click();
  await expect(page.getByRole("textbox", { name: "Note text" })).toBeFocused();
});

test("D4 holds back a mismatched figure and says why it can't be approved", async ({
  page,
}) => {
  await openIssue(page, { choices: worklist("noteFigureHeld") });
  await expect(
    noteCard(page).getByText(/Held back: 90\.2%; the source rows say 92\.0%\./),
  ).toBeVisible();
  const approve = noteButton(page, "Approve note");
  await expect(approve).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Tab");
  await approve.focus();
  await expect(page.getByRole("tooltip")).toContainText(
    "A figure doesn't match its source rows.",
  );
  await expect(noteButton(page, "Edit")).not.toHaveAttribute("aria-disabled");
});

test("D4 edits the note and keeps the text on a conflict", async ({ page }) => {
  await openIssue(page, { choices: worklist("noteSaveConflict") });
  await noteButton(page, "Edit").click();
  const field = page.getByRole("textbox", { name: "Note text" });
  await field.fill("The ring was healthy; the cell dropped to 51.5%.");
  await noteButton(page, "Save the note").click();
  const alert = noteCard(page).getByRole("alert");
  await expect(alert).toContainText("This note changed since you opened it.");
  await expect(
    noteCard(page).getByText("Edited by Layla Haddad"),
  ).toBeVisible();
  await expect(noteCard(page)).toContainText(
    "The transport team is checking the ring.",
  );
  await expect(field).toHaveValue(
    "The ring was healthy; the cell dropped to 51.5%.",
  );
  await noteButton(page, "Save the note").click();
  await expect(
    page.getByText("Note saved", { exact: true }).first(),
  ).toBeVisible();
  await expect(noteCard(page).getByText("Edited by you")).toBeVisible();
  await expect(noteCard(page)).toContainText("The ring was healthy");
  await expect(noteButton(page, "Edit")).toBeFocused();
});

test("D4 rejects the note through O7", async ({ page }) => {
  await openIssue(page);
  const dialog = await openReject(page);
  await dialog.getByRole("radio", { name: "The cause is wrong" }).click();
  await dialog.getByRole("button", { name: "Reject note" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    noteCard(page).getByText("Rejected by you at 08:40 · cause is wrong."),
  ).toBeFocused();
  await expect(approvalsLink(page, ", 2 waiting for you")).toBeVisible();
});

test("D4 adds and removes suggested actions", async ({ page }) => {
  await openIssue(page);
  const box = page.getByRole("checkbox").first();
  const was = await box.isChecked();
  await box.click();
  await expect(box).toBeChecked({ checked: !was });
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: was ? "Removed from the note" : "Added to the note" }),
  ).toHaveCount(1);
  await box.click();
  await expect(box).toBeChecked({ checked: was });
});

for (const [variant, line] of [
  ["noteApproved", /^Approved by you at/],
  ["noteRejected", /^Rejected by you at .* · cause is wrong\.$/],
  ["noteExpired", /^Nobody decided this note/],
] as const) {
  test(`D4 shows each decided note without its actions, ${variant}`, async ({
    page,
  }) => {
    await openIssue(page, { choices: worklist(variant) });
    await expect(noteCard(page).getByText(line)).toBeVisible();
    for (const name of ["Approve note", "Edit", "Reject"])
      await expect(noteButton(page, name)).toHaveCount(0);
  });
}
// Browser tests of D4's note (D4 §13): approve, its way to the rail, E6, E7 and back, roles, held figures, edits, O7, ticks, decided.

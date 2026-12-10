import { expect, type Page, test } from "@playwright/test";

import { dialogOf, fillFirst, inviteButton } from "./b6-kit";
import { running, side, step, toast, toolbarChooses } from "./checklist-kit";
import { openSetup, PATHS } from "./setup-kit";

const CREATING = {
  release: "mvp",
  clock: "referenceMorning",
  variants: { workspaces: "organisationDetailsSaved" },
};
const ADDRESS = "north-reports@mail.cellscribe.example";

async function createWorkspace(page: Page) {
  await openSetup(page, PATHS.workspace, { choices: CREATING });
  await page.getByLabel("Workspace name").fill("Northern network");
  await page.getByLabel("Region").fill("North");
  await page.getByLabel("Mailbox address").fill("north-reports");
  await page.getByRole("combobox", { name: "Time zone" }).click();
  await page.getByRole("option", { name: /^Asia\/Riyadh/ }).click();
  await page.getByRole("button", { name: "Create the workspace" }).click();
  await page.waitForURL(/\/w\/[^/]+\/setup/);
  await expect(page.getByText("Northern network is ready.")).toBeVisible();
  return new URL(page.url()).pathname;
}

test("The setup checklist runs end to end on fixtures", async ({ page }) => {
  const checklist = await createWorkspace(page);

  await test.step("the new workspace's checklist opens after the full load, with nothing done", async () => {
    await expect(
      page.getByText("Northern network · 0 of 6 steps done"),
    ).toBeVisible();
    await expect(side(page).getByText(ADDRESS)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Finish setup" }),
    ).toHaveAttribute("aria-disabled", "true");
    await expect(page).toHaveURL(new RegExp(`${checklist}$`));
  });

  await test.step("a step opens its page with ?from=setup and Back returns", async () => {
    await page.getByRole("link", { name: "Start Connect data" }).click();
    await page.waitForURL("**/settings/data-sources?from=setup");
    await page.goBack();
    await expect(step(page, "Connect data")).toBeVisible();
  });

  await test.step("someone is invited to the new workspace, through B6 and O12", async () => {
    await page.getByRole("link", { name: "Start Invite the team" }).click();
    await page.waitForURL("**/setup/invitations?from=setup");
    await inviteButton(page).click();
    const dialog = dialogOf(page);
    await expect(
      dialog.getByRole("checkbox", { name: "Northern network" }),
    ).toBeChecked();
    await fillFirst(page, "hina.example@example.com", "Engineer");
    await dialog.getByRole("button", { name: "Send 1 invitation" }).click();
    await expect(
      page.getByRole("table", { name: "Invitations for Northern network" }),
    ).toContainText("hina.example@example.com");
    await page.getByRole("button", { name: "Back to setup" }).click();
    await expect(step(page, "Connect data")).toBeVisible();
  });

  await test.step("the steps become done: the toolbar's variant setupRequiredDone stands in for J7, E3, E4 and J12, which are later batches", async () => {
    await toolbarChooses(page, "setupRequiredDone");
    await expect(
      page.getByText("Northern network · 4 of 6 steps done"),
    ).toBeVisible();
    await expect(page.getByText("Northern network is ready.")).toHaveCount(0);
  });

  await test.step("an optional step is skipped, and Finish setup opens what now runs", async () => {
    await page.getByRole("button", { name: "Skip Invite the team" }).click();
    await expect(toast(page, "Step skipped · Invite the team")).toBeVisible();
    await page.getByRole("link", { name: "Finish setup" }).click();
    await page.waitForURL(`**${checklist}/complete`);
    await expect(running(page, "Mailbox").getByText(ADDRESS)).toBeVisible();
    await expect(
      page.getByText("Here is what now runs in Northern network."),
    ).toBeVisible();
    await expect(page.getByText("2 optional steps are open.")).toBeVisible();
  });

  await test.step("the checklist still holds the skip, and Home opens from Setup complete", async () => {
    await page.getByRole("link", { name: "Back to the checklist" }).click();
    await expect(
      step(page, "Invite the team").getByText("Skipped", { exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Finish setup" }).click();
    await page.getByRole("link", { name: "Go to Home" }).click();
    await page.waitForURL(`**${checklist.replace(/\/setup$/, "")}`);
    await expect(
      page.getByRole("heading", { level: 1, name: /^Good morning/ }),
    ).toBeVisible();
  });
});

test("A workspace the mock created is gone after sign-out", async ({
  page,
}) => {
  const checklist = await createWorkspace(page);
  await page.reload();
  await expect(step(page, "Connect data")).toBeVisible();
  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL("**/sign-in");
  await page.goto(checklist);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});
// Setup from B3 to Home on fixtures: the created workspace survives the full load, the steps, Finish, B7, and sign-out forgets it.

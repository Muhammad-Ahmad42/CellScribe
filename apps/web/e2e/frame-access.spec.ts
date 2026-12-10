import { expect, test } from "@playwright/test";

import {
  ANALYSES,
  APPROVALS,
  bell,
  HOME,
  mainNav,
  NORTH,
  openFrame,
  openSheet,
  ORGANISATION,
  SOUTH,
} from "./frame-kit";

const FIELD = `/w/${NORTH}/field-visits`;
const ORG_PAGE = `/org/${ORGANISATION}/workspaces`;
const ACCOUNT = "/account/profile";

const FIELD_CHOICES = { rolePreset: "field_engineer" };
const FIELD_ITEMS = ["Network health", "Field visits", "Settings"];

test("C1 hides rail items the role may not open: the rail", async ({
  page,
}) => {
  await openFrame(page, FIELD, { choices: FIELD_CHOICES });
  const nav = mainNav(page);
  await expect(nav.getByRole("link")).toHaveText([
    "CellScribe",
    ...FIELD_ITEMS,
  ]);
  await expect(nav.getByRole("link", { name: /Approvals/ })).toHaveCount(0);
});

test("C1 hides rail items the role may not open: the sheet", async ({
  page,
}) => {
  await openFrame(page, FIELD, { width: 768, choices: FIELD_CHOICES });
  await openSheet(page, 768);
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet.getByRole("link")).toHaveText(FIELD_ITEMS);
});

test("C1 hides rail items the role may not open: the bottom bar", async ({
  page,
}) => {
  await openFrame(page, FIELD, { width: 390, choices: FIELD_CHOICES });
  await expect(mainNav(page).getByRole("link")).toHaveCount(0);
  await openSheet(page, 390);
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet.getByRole("link")).toHaveText(FIELD_ITEMS);
});

test("C1 hides rail items the role may not open: the settings menu", async ({
  page,
}) => {
  await openFrame(page, ACCOUNT, { choices: FIELD_CHOICES });
  const menu = page.getByRole("navigation", { name: "Settings" });
  await expect(menu.getByRole("link")).toHaveText([
    "Sites and cells",
    "Roles and permissions",
    "Profile",
    "Notification preferences",
  ]);
});

test("C1 hides rail items whose flag is off", async ({ page }) => {
  await openFrame(page, APPROVALS, { choices: { release: "mvp" } });
  const nav = mainNav(page);
  await expect(nav.getByRole("link")).toHaveText([
    "CellScribe",
    "Home",
    "Analyses",
    /^Approvals/,
    "Email agent",
    "Reports",
    "Settings",
  ]);
  await expect(nav.getByRole("separator")).toHaveCount(1);
  for (const name of ["Worklist", "Changes", "Ask CellScribe", "Manager"]) {
    await expect(nav.getByRole("link", { name })).toHaveCount(0);
  }
});

test("C1 opens an area at its first entry the person may open", async ({
  page,
}) => {
  await openFrame(page, HOME, { choices: { rolePreset: "care_agent" } });
  const nav = mainNav(page);
  await expect(nav.getByRole("link", { name: "Email agent" })).toHaveAttribute(
    "href",
    `/w/${NORTH}/email-agent/complaints`,
  );
  await nav.getByRole("link", { name: "Email agent" }).click();
  await expect(page).toHaveURL(new RegExp("/email-agent/complaints$"));
  await expect(
    page.getByRole("heading", { level: 1, name: "Complaints" }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(new RegExp("/account/profile$"));
  await expect(
    page.getByRole("heading", { level: 1, name: "Profile" }),
  ).toBeVisible();
});

const CURRENT = [
  ["D4", `/w/${NORTH}/issues/issue-1`, "Analyses"],
  ["E6", `/w/${NORTH}/analyses/run-1`, "Analyses"],
  ["F5", `/w/${NORTH}/email-agent/replies/reply-1`, "Email agent"],
] as const;

for (const [screen, path, area] of CURRENT) {
  test(`C1 marks the current area: ${screen} marks ${area}`, async ({
    page,
  }) => {
    await openFrame(page, path);
    const current = mainNav(page).locator("[aria-current='page']");
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(new RegExp(`^${area}`));
  });
}

test("C1 marks the current area: A8 marks nothing", async ({ page }) => {
  await openFrame(page, ANALYSES, { choices: { rolePreset: "care_agent" } });
  await expect(
    page.getByRole("heading", { name: "You can't open this page" }),
  ).toBeVisible();
  await expect(page.locator("[aria-current='page']")).toHaveCount(0);
});

test("C1 marks the current area: A9 marks nothing", async ({ page }) => {
  await openFrame(page, `/w/${NORTH}/no-such-page`);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await expect(page.locator("[aria-current='page']")).toHaveCount(0);
});

test("C1 shows A9 for another workspace's address, with no count and no cookie", async ({
  page,
}) => {
  const stranger = "019a6f2f-0000-7000-8000-00000000beef";
  await openFrame(page, `/w/${stranger}/approvals`);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await expect(bell(page, "Notifications")).toBeVisible();
  await expect(
    mainNav(page).getByRole("link", { name: "Approvals", exact: true }),
  ).toBeVisible();
  const cookies = await page.context().cookies();
  expect(cookies.map(({ value }) => value)).not.toContain(stranger);
});

for (const path of [ORG_PAGE, ACCOUNT]) {
  test(`C1 shows Settings as current on organisation and account pages: ${path.split("/")[1]}`, async ({
    page,
  }) => {
    await openFrame(page, path, { choices: { rolePreset: "org_admin" } });
    const current = mainNav(page).locator("[aria-current='page']");
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText("Settings");
    await expect(
      page.getByRole("button", { name: "North region, switch workspace" }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Settings" }),
    ).toBeVisible();
    await expect(
      mainNav(page).getByRole("link", { name: "Home", exact: true }),
    ).toBeVisible();
  });
}

test("C1 shows Settings as current on organisation and account pages: the last workspace", async ({
  page,
}) => {
  await openFrame(page, `/w/${SOUTH}`);
  await expect(
    page.getByRole("button", { name: "South region, switch workspace" }),
  ).toBeVisible();
  await page.goto(ACCOUNT);
  await expect(
    page.getByRole("button", { name: "South region, switch workspace" }),
  ).toBeVisible();
  await expect(mainNav(page).locator("[aria-current='page']")).toHaveText(
    "Settings",
  );
});

test("C1 shows Settings as current on organisation and account pages: no membership", async ({
  page,
}) => {
  await openFrame(page, ORG_PAGE, {
    choices: { rolePreset: "org_admin_no_membership" },
  });
  await expect(mainNav(page).getByRole("link")).toHaveText([
    "CellScribe",
    "Settings",
  ]);
  await expect(
    page.getByRole("button", { name: "Sample Telecom, switch workspace" }),
  ).toBeVisible();
});

const GROUPS = [
  ["org_admin", [/^Workspace/, /^Organisation/, /^Your account/]],
  ["manager", [/^Workspace/, /^Organisation/, /^Your account/]],
  ["care_agent", [/^Organisation/, /^Your account/]],
] as const;

for (const [rolePreset, groups] of GROUPS) {
  test(`C1 settings menu lists only the pages the person may open: ${rolePreset}`, async ({
    page,
  }) => {
    await openFrame(page, ACCOUNT, { choices: { rolePreset } });
    const menu = page.getByRole("navigation", { name: "Settings" });
    await expect(menu.getByRole("group")).toHaveText([...groups]);
    await expect(menu.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const service = menu.getByRole("link", {
      name: "Service health and support",
    });
    await expect(service).toHaveCount(rolePreset === "org_admin" ? 1 : 0);
  });
}

test("C1 settings menu lists only the pages the person may open: below 1024 it opens in place", async ({
  page,
}) => {
  await openFrame(page, ACCOUNT, {
    width: 768,
    choices: { rolePreset: "org_admin" },
  });
  const toggle = page.getByRole("button", { name: /Profile/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const menu = page.getByRole("navigation", { name: "Settings" });
  await expect(menu.getByRole("link", { name: "Licence" })).toBeVisible();
});
// C1 §13 access criteria: AC3, AC4, AC5, AC6, AC24 and AC25 through role presets, releases and the last-workspace cookie.

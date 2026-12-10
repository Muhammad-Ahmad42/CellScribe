import { expect, type Page, test } from "@playwright/test";

import { ANALYSES, APPROVALS, mainNav, NORTH, openFrame } from "./frame-kit";

test("C1 shows its loading and error states: loading", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() =>
    window.sessionStorage.setItem(
      "cellscribe-dev-toolbar",
      JSON.stringify({ hidden: true, overrides: { session: "slow" } }),
    ),
  );
  await page.goto(APPROVALS, { waitUntil: "commit" });
  await expect(page.locator("nav[aria-busy='true']").first()).toBeVisible();
  await expect(page.locator("header")).toHaveAttribute("aria-busy", "true");
  await expect(
    page.locator("main [role='status'][aria-busy='true']"),
  ).toBeVisible();
  await expect(page.locator("header")).not.toHaveAttribute("aria-busy", "true");
  await expect(
    mainNav(page).getByRole("link", { name: "Settings" }),
  ).toBeVisible();
});

test("C1 shows its loading and error states: error", async ({ page }) => {
  await openFrame(page, APPROVALS, {
    choices: { overrides: { session: "error" } },
  });
  const card = page.getByRole("main").getByRole("alert");
  await expect(card).toContainText("Couldn't load your workspaces");
  await expect(card).toContainText("Nothing was lost.");
  await expect(card.getByRole("button", { name: "Retry" })).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("button", { name: "Sign out" }),
  ).toBeVisible();
  await expect(mainNav(page).getByRole("link")).toHaveText(["CellScribe"]);
  await page
    .getByRole("main")
    .getByRole("button", { name: "Sign out" })
    .click();
  await expect(page).toHaveURL(/\/sign-in/);
});

test("C1 renders access denied and not found inside the frame: A8", async ({
  page,
}) => {
  await openFrame(page, ANALYSES, { choices: { rolePreset: "care_agent" } });
  await expect(
    page
      .getByRole("main")
      .getByRole("heading", { name: "You can't open this page" }),
  ).toBeVisible();
  await expect(
    mainNav(page).getByRole("link", { name: "Email agent" }),
  ).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(`/w/${NORTH}/analyses`);
});

test("C1 renders access denied and not found inside the frame: A9", async ({
  page,
}) => {
  const path = `/w/${NORTH}/no-such-page`;
  await openFrame(page, path);
  await expect(
    page.getByRole("main").getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await expect(
    mainNav(page).getByRole("link", { name: "Settings" }),
  ).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(path);
});

async function breakAnalyses(page: Page) {
  await page.route(/\/analyses\?_rsc=/, async (route) => {
    const answer = await route.fetch();
    const body = (await answer.text()).replaceAll(
      '"id":"analyses.list"',
      '"id":"broken.page"',
    );
    const headers = { ...answer.headers() };
    delete headers["content-length"];
    await route.fulfill({ status: answer.status(), headers, body });
  });
}

test("C1 keeps navigation working when a page fails", async ({ page }) => {
  await breakAnalyses(page);
  await openFrame(page, APPROVALS);
  await mainNav(page).getByRole("link", { name: "Analyses" }).click();
  const card = page.getByRole("main").getByRole("alert");
  await expect(card).toContainText("Couldn't show this page");
  await expect(card).toContainText(
    "Something went wrong while showing it. Nothing was lost.",
  );
  await expect(card.getByRole("button", { name: "Retry" })).toBeVisible();
  await mainNav(page).getByRole("link", { name: "Reports" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Reports" }),
  ).toBeVisible();
});

// C1 §13 state criteria: AC18, AC19 and AC20 through scenarios, roles and a mutated page payload.

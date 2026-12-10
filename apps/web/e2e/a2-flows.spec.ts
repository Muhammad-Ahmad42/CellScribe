import { expect, test } from "@playwright/test";

import {
  heading,
  MUHAMMAD,
  NORTH_ID,
  openAuth,
  PASSWORD,
  SARA,
  signInAs,
  VIEWER_COOKIE,
} from "./auth-kit";

const DEMO_PASSWORD = "north-region-2026";

test("A2 to A3: a new person creates an account, confirms the email and joins", async ({
  page,
}) => {
  await openAuth(page, "/invitations/inv-new");
  await expect(heading(page, "Join North region")).toBeVisible();
  await page.getByLabel("Your name").fill("Sara Nasser");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/verify-email");
  await expect(heading(page, "Check your email")).toBeVisible();
  await expect(page.getByText(SARA).first()).toBeVisible();
  await page.evaluate(() =>
    window.history.pushState(null, "", "/verify-email?token=verify-valid"),
  );
  await expect(heading(page, "Email confirmed")).toBeVisible();
  await page.getByRole("button", { name: "Continue to CellScribe" }).click();
  await page.waitForURL("**/invitations/inv-new");
  await page.getByRole("button", { name: "Join the workspace" }).click();
  await page.waitForURL((url) => url.pathname.includes(NORTH_ID));
  await expect(
    page.getByText("You joined North region", { exact: true }),
  ).toBeVisible();
});

test("A2 sends an existing account through A1 and back", async ({ page }) => {
  await openAuth(page, "/invitations/inv-existing");
  await expect(heading(page, "Join South region")).toBeVisible();
  await page.getByRole("button", { name: "Sign in to join" }).click();
  await page.waitForURL("**/sign-in?returnTo=**");
  await page.getByLabel("Work email", { exact: true }).fill(MUHAMMAD);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/invitations/inv-existing");
  await expect(
    page.getByRole("button", { name: "Join the workspace" }),
  ).toBeVisible();
});

test("A2 asks a person signed in as someone else to sign out", async ({
  page,
  context,
  baseURL,
}) => {
  await signInAs(context, baseURL, MUHAMMAD);
  await openAuth(page, "/invitations/inv-new");
  await expect(page.getByText(/This invitation is for/)).toBeVisible();
  await page.getByRole("button", { name: "Sign out and continue" }).click();
  await expect(page.getByLabel("Your name")).toBeVisible();
  const cookies = await context.cookies();
  expect(
    cookies.find((cookie) => cookie.name === VIEWER_COOKIE)?.value,
  ).toBeFalsy();
});

test("A2 joins as the invited address", async ({ page, context, baseURL }) => {
  await signInAs(context, baseURL, SARA);
  await openAuth(page, "/invitations/inv-new");
  await page.getByRole("button", { name: "Join the workspace" }).click();
  await page.waitForURL((url) => url.pathname.includes(NORTH_ID));
});

test("A2 shows the expired, used and not-valid states", async ({ page }) => {
  await openAuth(page, "/invitations/inv-expired");
  await expect(heading(page, "This invitation has expired")).toBeVisible();
  await openAuth(page, "/invitations/inv-used");
  await expect(heading(page, "This invitation was already used")).toBeVisible();
  await openAuth(page, "/invitations/anything-else");
  await expect(heading(page, "This invitation link isn't valid")).toBeVisible();
});

test("A2 shows the load error under scenario error", async ({ page }) => {
  await openAuth(page, "/invitations/inv-new", {
    choices: { overrides: { account: "error" } },
  });
  await expect(page.getByText("Couldn't load the invitation")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

test("A2 shows the skeleton under scenario slow", async ({ page }) => {
  await openAuth(page, "/invitations/inv-new", {
    choices: { overrides: { account: "slow" } },
    settle: false,
  });
  await expect(page.locator("[aria-busy=true]").first()).toBeVisible();
});
// A2's flows (AC3 to AC9): create, confirm and join, an existing account through A1, another address, and the problem states.

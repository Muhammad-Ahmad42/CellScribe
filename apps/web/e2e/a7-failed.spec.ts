import { expect, test } from "@playwright/test";

import { defineChecks } from "./auth-checks";
import { heading, openAuth, REFERENCE } from "./auth-kit";

const REASONS = [
  ["disabled", "This account is disabled", "Back to sign in"],
  ["locked", "This account is locked for now", "Try again"],
  ["company_sign_in_failed", "Company sign-in didn't work", "Try again"],
  ["something-else", "Couldn't sign you in", "Try again"],
] as const;

for (const [reason, title, action] of REASONS) {
  test(`A7 shows ${reason} with its button back to A1`, async ({ page }) => {
    await openAuth(
      page,
      `/sign-in-failed?reason=${reason}&reference=${REFERENCE}`,
    );
    await expect(heading(page, title)).toBeVisible();
    await expect(page.getByLabel("Reference")).toHaveValue(REFERENCE);
    await page.getByRole("link", { name: action }).click();
    await page.waitForURL("**/sign-in");
  });
}

test("A7 hides a reference that is not well formed", async ({ page }) => {
  await openAuth(
    page,
    "/sign-in-failed?reason=locked&reference=ABC%3Cscript%3E",
  );
  await expect(heading(page, "This account is locked for now")).toBeVisible();
  await expect(page.getByLabel("Reference")).toHaveCount(0);
});

test("A1 sends a disabled or locked account to A7", async ({ page }) => {
  await openAuth(page, "/sign-in");
  await page
    .getByLabel("Work email", { exact: true })
    .fill("bilal.ahmed@example.com");
  await page.getByLabel("Password", { exact: true }).fill("north-region-2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(heading(page, "This account is disabled")).toBeVisible();
  expect(page.url()).not.toContain("example.com");
});

defineChecks("A7", {
  locked: {
    path: `/sign-in-failed?reason=locked&reference=${REFERENCE}`,
    ready: (page) => heading(page, "This account is locked for now").waitFor(),
  },
  disabled: {
    path: `/sign-in-failed?reason=disabled&reference=${REFERENCE}`,
    ready: (page) => heading(page, "This account is disabled").waitFor(),
  },
  company: {
    path: `/sign-in-failed?reason=company_sign_in_failed&reference=${REFERENCE}`,
    ready: (page) => heading(page, "Company sign-in didn't work").waitFor(),
  },
  unknown: {
    path: "/sign-in-failed",
    ready: (page) => heading(page, "Couldn't sign you in").waitFor(),
  },
});
// A7's browser tests (AC1 to AC6): each reason with its button, a well-formed reference only, A1's disabled account, axe and six widths.

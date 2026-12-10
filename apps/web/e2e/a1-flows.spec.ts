import { expect, test } from "@playwright/test";

import {
  ACCOUNTS,
  banner,
  COMPANY,
  DEMO_PASSWORD,
  emailField,
  openSignIn,
  passwordField,
  REFERENCE,
  signInButton,
  signInWith,
  WRONG_BANNER,
} from "./a1-kit";

const ASKED = "/w/ws_019a8c3e/approvals";
const LEAVING = [
  "https://example.org",
  "//example.org",
  "/\\example.org",
  "/sign-in",
];

test("A1 signs in and returns to the page asked for", async ({ page }) => {
  await openSignIn(page, {
    path: `/sign-in?returnTo=${encodeURIComponent(ASKED)}`,
  });
  await signInWith(page, ACCOUNTS.active, DEMO_PASSWORD);
  await page.waitForURL((url) => url.pathname === ASKED);
});

for (const returnTo of LEAVING) {
  test(`A1 drops a returnTo that leaves the origin: ${returnTo}`, async ({
    page,
    baseURL,
  }) => {
    await openSignIn(page, {
      path: `/sign-in?returnTo=${encodeURIComponent(returnTo)}`,
    });
    await signInWith(page, ACCOUNTS.active, DEMO_PASSWORD);
    await page.waitForURL((url) => url.pathname.startsWith("/w/"));
    expect(new URL(page.url()).origin).toBe(new URL(baseURL ?? "").origin);
  });
}

test("A1 sends a disabled or locked account to A7", async ({ page }) => {
  await openSignIn(page);
  await signInWith(page, ACCOUNTS.disabled, DEMO_PASSWORD);
  await page.waitForURL(
    `**/sign-in-failed?reason=disabled&reference=${REFERENCE}`,
  );
  await openSignIn(page);
  await signInWith(page, ACCOUNTS.locked, "any-password-at-all");
  await page.waitForURL(
    `**/sign-in-failed?reason=locked&reference=${REFERENCE}`,
  );
});

test("A1 sends an unverified address to A3", async ({ page }) => {
  await openSignIn(page);
  await signInWith(page, ACCOUNTS.unverified, DEMO_PASSWORD);
  await page.waitForURL("**/verify-email");
});

test("A1 locks an address on the fifth wrong password", async ({ page }) => {
  await openSignIn(page);
  for (let attempt = 1; attempt < 5; attempt += 1) {
    await signInWith(page, ACCOUNTS.active, `wrong-${attempt}`);
    await expect(banner(page)).toHaveText(WRONG_BANNER);
    await expect(passwordField(page)).toBeFocused();
    await expect(passwordField(page)).toHaveValue("");
    await expect(emailField(page)).toHaveValue(ACCOUNTS.active);
  }
  await passwordField(page).fill("wrong-5");
  await signInButton(page).click();
  await page.waitForURL("**/sign-in-failed?reason=locked**");
});

test("A1 shows the unavailable banner under scenario error", async ({
  page,
}) => {
  await openSignIn(page, { choices: { overrides: { account: "error" } } });
  await signInWith(page, ACCOUNTS.active, DEMO_PASSWORD);
  await expect(banner(page)).toHaveText(
    "Couldn't reach CellScribe. Check your connection and try again.",
  );
  await expect(emailField(page)).toHaveValue(ACCOUNTS.active);
  await expect(passwordField(page)).toHaveValue(DEMO_PASSWORD);
});

test("A1 shows its busy state under scenario slow, then signs in", async ({
  page,
}) => {
  await openSignIn(page, { choices: { overrides: { account: "slow" } } });
  await emailField(page).fill(ACCOUNTS.active);
  await passwordField(page).fill(DEMO_PASSWORD);
  await signInButton(page).dblclick();
  await expect(signInButton(page)).toHaveAttribute("aria-busy", "true");
  await expect(emailField(page)).toBeDisabled();
  await expect(page.getByRole("button", { name: COMPANY })).toBeDisabled();
  await expect(page.getByRole("status").getByText("Signing in")).toBeAttached();
  await page.waitForURL((url) => url.pathname.startsWith("/w/"));
});

test("A1 company sign-in leaves for the start page", async ({ page }) => {
  await openSignIn(page);
  await page.getByRole("button", { name: COMPANY }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/w/"));
});

test("A1 company sign-in opens A7 under scenario error", async ({ page }) => {
  await openSignIn(page, { choices: { overrides: { account: "error" } } });
  await page.getByRole("button", { name: COMPANY }).click();
  await page.waitForURL(
    `**/sign-in-failed?reason=company_sign_in_failed&reference=${REFERENCE}`,
  );
});

test("A1 opens A4 without the email in the address", async ({ page }) => {
  await openSignIn(page);
  await emailField(page).fill(ACCOUNTS.unverified);
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await page.waitForURL("**/forgot-password");
  expect(page.url()).not.toContain("example.com");
});
// A1's flows (AC4 to AC6, AC10): returnTo kept or dropped, A3 and A7, the lockout, the unavailable and busy states, company sign-in, A4.

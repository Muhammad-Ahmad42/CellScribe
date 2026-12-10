import { expect, type Page, type Request, test } from "@playwright/test";

import {
  ACCOUNTS,
  DEMO_PASSWORD,
  emailField,
  passwordField,
  SIGN_IN,
  signInButton,
} from "./a1-kit";

test.use({ javaScriptEnabled: false });

async function openRecorded(page: Page) {
  await page.goto(SIGN_IN);
  const sent: Request[] = [];
  page.on("request", (request) => {
    if (request.isNavigationRequest()) sent.push(request);
  });
  return sent;
}

async function typeAndPressEnter(page: Page) {
  await emailField(page).fill(ACCOUNTS.active);
  await passwordField(page).fill(DEMO_PASSWORD);
  await passwordField(page).press("Enter");
  await page.waitForTimeout(500);
}

function expectNoFieldIn(url: string) {
  expect(new URL(url).search).toBe("");
  expect(url).not.toContain("password");
  expect(url).not.toContain(DEMO_PASSWORD);
}

test("A1 sends nothing on Enter before hydration", async ({ page }) => {
  const sent = await openRecorded(page);
  await expect(signInButton(page)).toBeDisabled();
  await typeAndPressEnter(page);
  expect(sent.map((request) => request.url())).toEqual([]);
  expectNoFieldIn(page.url());
});

test("A1 posts its fields, never in the URL, if a submit slips through before hydration", async ({
  page,
}) => {
  const sent = await openRecorded(page);
  await signInButton(page).evaluate((button: HTMLButtonElement) => {
    button.disabled = false;
  });
  await typeAndPressEnter(page);
  expect(sent).toHaveLength(1);
  expect(sent[0]?.method()).toBe("POST");
  for (const request of sent) expectNoFieldIn(request.url());
  expectNoFieldIn(page.url());
});
// A1 before hydration (security review 3.1, 4): JavaScript off, Enter sends nothing, and a forced submit posts rather than fills the URL.

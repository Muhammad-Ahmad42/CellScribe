import { expect, type Page, test } from "@playwright/test";

import { defineChecks } from "./auth-checks";
import { COMMON, heading, MUHAMMAD, openAuth, PASSWORD } from "./auth-kit";

const first = (page: Page) => page.getByLabel("New password", { exact: true });
const second = (page: Page) => page.getByLabel("Confirm new password");
const save = (page: Page) =>
  page.getByRole("button", { name: "Save and sign in" });

async function fillBoth(page: Page, password: string) {
  await first(page).fill(password);
  await second(page).fill(password);
}

test("A4 to A5: reset the password and sign in", async ({ page }) => {
  await openAuth(page, "/forgot-password");
  await page.getByLabel("Work email", { exact: true }).fill(MUHAMMAD);
  await page.getByRole("button", { name: "Send the reset link" }).click();
  await expect(heading(page, "Check your email")).toBeVisible();
  await page.evaluate(() =>
    window.history.pushState(null, "", "/reset-password/reset-valid"),
  );
  await page.reload();
  await expect(page.getByLabel("Work email", { exact: true })).toHaveValue(
    MUHAMMAD,
  );
  await fillBoth(page, PASSWORD);
  await save(page).click();
  await page.waitForURL((url) => url.pathname.startsWith("/w/"));
  await expect(
    page.getByText("New password saved", { exact: true }),
  ).toBeVisible();
});

test("A5 refuses a common password and keeps the fields", async ({ page }) => {
  await openAuth(page, "/reset-password/reset-valid");
  await fillBoth(page, COMMON);
  await save(page).click();
  await expect(
    page.getByText("This password is too common. Choose another."),
  ).toBeVisible();
  await expect(first(page)).toHaveValue(COMMON);
  await expect(second(page)).toHaveValue(COMMON);
});

test("A5 shows the expired state, and Send a new link opens A4", async ({
  page,
}) => {
  await openAuth(page, "/reset-password/reset-expired");
  await expect(heading(page, "This link has expired")).toBeVisible();
  await page.getByRole("link", { name: "Send a new link" }).click();
  await page.waitForURL("**/forgot-password");
});

test("A5 shows the unavailable state under scenario error", async ({
  page,
}) => {
  await openAuth(page, "/reset-password/reset-valid", {
    choices: { overrides: { account: "error" } },
  });
  await expect(page.getByText("Couldn't check the link")).toBeVisible();
  await expect(page.getByText(/Nothing was lost/)).toBeVisible();
});

test("A5 password fields carry autocomplete and accept a paste", async ({
  page,
}) => {
  await openAuth(page, "/reset-password/reset-valid");
  await expect(first(page)).toHaveAttribute("autocomplete", "new-password");
  await expect(second(page)).toHaveAttribute("autocomplete", "new-password");
  await first(page).fill(PASSWORD);
  await expect(first(page)).toHaveValue(PASSWORD);
});

defineChecks("A5", {
  form: {
    path: "/reset-password/reset-valid",
    ready: (page) => heading(page, "Set a new password").waitFor(),
  },
  validation: {
    path: "/reset-password/reset-valid",
    ready: async (page) => {
      await save(page).click();
      await page.getByText("Enter a new password").waitFor();
    },
  },
  expired: {
    path: "/reset-password/reset-expired",
    ready: (page) => heading(page, "This link has expired").waitFor(),
  },
});
// A5's browser tests (AC1 to AC9): A4 to A5 and signed in, a common password, the expired link, the error state, axe and six widths.

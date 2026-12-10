import { expect, test } from "@playwright/test";

import { defineChecks } from "./auth-checks";
import { heading, openAuth, SARA } from "./auth-kit";

test("A3 counts down, and A1's unverified address lands here", async ({
  page,
}) => {
  await openAuth(page, "/verify-email");
  await expect(heading(page, "Check your email")).toBeVisible();
  await expect(page.getByText(SARA).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Resend in 0:5\d$|^Resend in 1:00$/ }),
  ).toHaveAttribute("aria-disabled", "true");
});

test("A3 opens A1 when nothing waits", async ({ page }) => {
  await openAuth(page, "/verify-email", {
    choices: { variants: { account: "verifyNothingWaiting" } },
  });
  await page.waitForURL("**/sign-in");
});

test("A3 shows an unusable link", async ({ page }) => {
  await openAuth(page, "/verify-email?token=verify-expired");
  await expect(heading(page, "This link can't be used")).toBeVisible();
});

test("A3 shows the unavailable state without Nothing was lost", async ({
  page,
}) => {
  await openAuth(page, "/verify-email?token=verify-valid", {
    choices: { overrides: { account: "error" } },
  });
  await expect(page.getByText("Couldn't confirm your email")).toBeVisible();
  await expect(page.getByText(/Nothing was lost/)).toHaveCount(0);
});

test("A3 keeps the resend button waiting 5:00 after a 429", async ({
  page,
}) => {
  await page.clock.install();
  await openAuth(page, "/verify-email", {
    choices: { variants: { account: "resendRateLimited" } },
  });
  await page.clock.fastForward(61_000);
  await page.getByRole("button", { name: "Resend the link" }).click();
  await expect(
    page.getByRole("button", { name: /^Resend in 5:00$/ }),
  ).toBeVisible();
});

defineChecks("A3", {
  waiting: {
    path: "/verify-email",
    ready: (page) => heading(page, "Check your email").waitFor(),
  },
  confirmed: {
    path: "/verify-email?token=verify-valid",
    ready: (page) => heading(page, "Email confirmed").waitFor(),
  },
  "cannot use": {
    path: "/verify-email?token=verify-expired",
    ready: (page) => heading(page, "This link can't be used").waitFor(),
  },
});
// A3's browser tests (AC1 to AC10): the waiting state, nothing waiting, the link results, a 429's wait, axe and six widths.

import { expect, type Page, test } from "@playwright/test";

import { defineChecks } from "./auth-checks";
import { heading, MUHAMMAD, openAuth } from "./auth-kit";

const email = (page: Page) => page.getByLabel("Work email", { exact: true });
const send = (page: Page) =>
  page.getByRole("button", { name: "Send the reset link" });

test("A4 carries the email from A1, with no URL holding it", async ({
  page,
}) => {
  await openAuth(page, "/sign-in");
  await email(page).fill(MUHAMMAD);
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await page.waitForURL("**/forgot-password");
  await expect(email(page)).toHaveValue(MUHAMMAD);
  expect(page.url()).not.toContain("example.com");
});

test("A4 gives the same sent state for a known and an unknown address", async ({
  page,
}) => {
  const lines: string[] = [];
  for (const address of [MUHAMMAD, "nobody@example.com"]) {
    await openAuth(page, "/forgot-password");
    await email(page).fill(address);
    await send(page).click();
    await expect(heading(page, "Check your email")).toBeVisible();
    lines.push(
      (await page.getByRole("main").innerText()).replace(address, "ADDRESS"),
    );
  }
  expect(lines[0]).toBe(lines[1]);
});

test("A4 shows the unavailable banner and keeps the address", async ({
  page,
}) => {
  await openAuth(page, "/forgot-password", {
    choices: { overrides: { account: "error" } },
  });
  await email(page).fill(MUHAMMAD);
  await send(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Couldn't send the link",
  );
  await expect(email(page)).toHaveValue(MUHAMMAD);
});

test("A4 busy under scenario slow, and Back to sign in opens A1", async ({
  page,
}) => {
  await openAuth(page, "/forgot-password", {
    choices: { overrides: { account: "slow" } },
  });
  await email(page).fill(MUHAMMAD);
  await send(page).dblclick();
  await expect(send(page)).toHaveAttribute("aria-busy", "true");
  await openAuth(page, "/forgot-password");
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await page.waitForURL("**/sign-in");
});

defineChecks("A4", {
  form: {
    path: "/forgot-password",
    ready: (page) => heading(page, "Reset your password").waitFor(),
  },
  sent: {
    path: "/forgot-password",
    ready: async (page) => {
      await email(page).fill(MUHAMMAD);
      await send(page).click();
      await heading(page, "Check your email").waitFor();
    },
  },
});
// A4's browser tests (AC1 to AC7): the address carried from A1, the same reply, the unavailable banner, busy, axe and six widths.

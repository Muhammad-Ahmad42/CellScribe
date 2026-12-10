import { expect, type Page, test } from "@playwright/test";

import { defineChecks } from "./auth-checks";
import { heading, openAuth } from "./auth-kit";

const ASKED = "/w/019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10/approvals";

async function endSession(page: Page) {
  await openAuth(page, ASKED, { choices: { open: true } });
  await page.getByRole("button", { name: "End the session now" }).click();
  await page.waitForURL("**/session-expired?returnTo=**");
}

test("A6 opens on the end of the session with the page you were on", async ({
  page,
}) => {
  await endSession(page);
  await expect(heading(page, "You were signed out")).toBeFocused();
  await expect(page.getByText("Page you were on")).toBeVisible();
  await expect(page.getByText(ASKED)).toBeVisible();
  await expect(
    page.getByText(/kept in this tab for a short time/),
  ).toBeVisible();
  await page.keyboard.press("Alt+Shift+D");
  await page.getByRole("button", { name: "Sign in again" }).click();
  await page.waitForURL(
    (url) =>
      url.pathname === "/sign-in" && url.searchParams.get("returnTo") === ASKED,
  );
});

test("A6 sends a person with a valid session on to the page", async ({
  page,
}) => {
  await openAuth(
    page,
    `/session-expired?returnTo=${encodeURIComponent(ASKED)}`,
  );
  await page.waitForURL((url) => url.pathname === ASKED);
});

for (const bad of [
  "//example.org",
  "https://example.org",
  "/\\example.org",
  "javascript:alert(1)",
]) {
  test(`A6 ignores a returnTo that is not a same-origin path: ${bad}`, async ({
    page,
  }) => {
    await openAuth(
      page,
      `/session-expired?returnTo=${encodeURIComponent(bad)}`,
    );
    await page.waitForURL(
      (url) => !url.pathname.startsWith("/session-expired"),
    );
    expect(new URL(page.url()).hostname).toBe("localhost");
    await expect(page.getByText(bad)).toHaveCount(0);
  });
}

defineChecks("A6", {
  idle: {
    path: ASKED,
    options: { choices: { open: true } },
    ready: async (page) => {
      await page.getByRole("button", { name: "End the session now" }).click();
      await heading(page, "You were signed out").waitFor();
      await page.evaluate(() =>
        document.querySelector<HTMLElement>("[data-dev-toolbar]")?.remove(),
      );
    },
  },
});
// A6's browser tests (AC1 to AC12): the toolbar's session end, the page row, sign-in again with returnTo, a valid session, bad paths, axe.

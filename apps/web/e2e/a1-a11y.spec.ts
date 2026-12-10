import { expect, type Page, test } from "@playwright/test";

import {
  ACCOUNTS,
  banner,
  COMPANY,
  DEMO_PASSWORD,
  emailField,
  openSignIn,
  passwordField,
  signInButton,
  signInWith,
} from "./a1-kit";
import { seriousViolations } from "./frame-kit";

const STATES = {
  default: async () => undefined,
  "wrong password": async (page: Page) => {
    await signInWith(page, ACCOUNTS.active, "not-the-password");
    await banner(page).waitFor();
  },
  validation: async (page: Page) => {
    await emailField(page).fill("sara@company");
    await signInButton(page).click();
    await page.getByText("Enter a full address").waitFor();
  },
} as const;

for (const theme of ["dark", "light"]) {
  for (const [state, reach] of Object.entries(STATES)) {
    test(`A1 has no serious accessibility violations: ${theme}, ${state}`, async ({
      page,
    }) => {
      await openSignIn(page, { theme });
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        new RegExp(theme),
      );
      await page.getByRole("button", { name: COMPANY }).waitFor();
      await reach(page);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
}

test("A1 names its landmarks, card and document", async ({ page }) => {
  await openSignIn(page);
  await expect(page).toHaveTitle("Sign in · CellScribe");
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Sign in to CellScribe",
  );
  await expect(
    page.getByRole("region", { name: "Sign in to CellScribe" }),
  ).toBeVisible();
});

test("A1 keeps the drawn keyboard order", async ({ page }) => {
  await openSignIn(page);
  await page.getByRole("button", { name: COMPANY }).waitFor();
  const order = [];
  for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press("Tab");
    order.push(
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute("aria-label") ??
          document.activeElement?.getAttribute("autocomplete") ??
          document.activeElement?.textContent?.trim(),
      ),
    );
  }
  expect(order).toEqual([
    "username",
    "Forgot password?",
    "current-password",
    "Show password",
    "Sign in",
    COMPANY,
    "Service status",
    "Privacy",
  ]);
});

test.describe("A1 on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("A1 grows the show-password target to 44 on touch at 768", async ({
    page,
  }) => {
    await openSignIn(page, { width: 768 });
    const target = await page
      .getByRole("button", { name: "Show password" })
      .evaluate((button) => {
        const after = getComputedStyle(button, "::after");
        return [after.position, after.width, after.height];
      });
    expect(target).toEqual(["absolute", "44px", "44px"]);
  });
});

test.describe("A1 with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("A1 respects reduced motion", async ({ page }) => {
    await openSignIn(page, { choices: { overrides: { account: "slow" } } });
    await expect(page.locator("video")).toHaveCount(0);
    await emailField(page).fill(ACCOUNTS.active);
    await passwordField(page).fill(DEMO_PASSWORD);
    await signInButton(page).click();
    const spinner = signInButton(page).locator("svg");
    await expect(signInButton(page)).toHaveAttribute("aria-busy", "true");
    expect(
      await spinner.evaluate((icon) => getComputedStyle(icon).animationName),
    ).toBe("none");
  });
});
// A1 accessibility and motion: axe in both themes for three states (AC11), landmarks, keys, touch, reduced motion (AC13).

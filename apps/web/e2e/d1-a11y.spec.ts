import { expect, type Page, test } from "@playwright/test";

import { HOME, openFrame, seriousViolations } from "./frame-kit";

const DESIGNED = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const CARD_SOURCES = ["analyses", "approvals", "reports", "worklist"];

const SETTLED: Readonly<Record<string, readonly string[]>> = {
  default: ["Analysed 06:38", "Sent 07:00 to the Optimisation team", "Airport"],
  empty: ["No data yet"],
  error: ["Couldn't load today's data", "Couldn't load network health"],
  partial: ["3 of 4 files loaded for 17 Nov", "Airport"],
};

async function settled(page: Page, scenario: string) {
  for (const text of SETTLED[scenario] ?? []) {
    const visible = page.getByText(text).filter({ visible: true });
    await expect(visible.first()).toBeVisible();
  }
  await expect(page.locator("main [aria-busy=true]")).toHaveCount(0);
}

const animationOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((part) => getComputedStyle(part).animationName);

test.describe("D1 · Home", () => {
  for (const theme of ["dark", "light"]) {
    for (const scenario of ["default", "empty", "error", "partial"]) {
      test(`D1 passes accessibility checks in both themes: ${theme}, ${scenario}`, async ({
        page,
      }) => {
        const sources = scenario === "error" ? CARD_SOURCES : ["analyses"];
        const overrides = Object.fromEntries(
          sources.map((source) => [source, scenario]),
        );
        const choices = { ...DESIGNED, overrides };
        await openFrame(page, HOME, { theme, choices });
        await settled(page, scenario);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }

  const reason = "Your role in North region doesn't allow this.";
  for (const way of ["hover", "focus"] as const) {
    test(`D1 explains the disabled Upload files on the first ${way}`, async ({
      page,
    }) => {
      await openFrame(page, HOME, { choices: DESIGNED });
      await settled(page, "default");
      const upload = page.getByRole("button", { name: "Upload files" });
      if (way === "hover") await upload.hover();
      else {
        await page.locator("main").focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        await expect(upload).toBeFocused();
      }
      await expect(page.getByRole("tooltip")).toHaveText(reason);
      await expect(upload).toHaveAttribute("aria-disabled", "true");
    });
  }

  test("D1 names its time zone to the keyboard, with a visible focus ring", async ({
    page,
  }) => {
    await openFrame(page, HOME, { choices: DESIGNED });
    await settled(page, "default");
    const line = page.getByText(/^Wednesday 18 Nov 2026/);
    await page.locator("main").focus();
    await page.keyboard.press("Tab");
    await expect(line).toBeFocused();
    await expect(line).not.toHaveCSS("outline-style", "none");
    await expect(page.getByRole("tooltip")).toHaveText(
      "Times in Asia/Riyadh (UTC+03:00)",
    );
  });

  for (const [preference, ring, line] of [
    ["no-preference", "ring-reveal", "line-reveal"],
    ["reduce", "none", "none"],
  ] as const) {
    test(`D1 respects reduced motion: ${preference}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: preference });
      await openFrame(page, HOME, { choices: DESIGNED });
      await settled(page, "default");
      expect(await animationOf(page, "main circle.ring-reveal")).toBe(ring);
      expect(await animationOf(page, "main article svg")).toBe(line);
    });
  }
});
// D1's accessibility checks once each scenario settled, in both themes, a disabled button's reason, its zone, and reduced motion.

import { expect, test } from "@playwright/test";

import {
  boxOf,
  CHECKLIST,
  COMPLETE,
  expectNoSideways,
  openHeldBack,
  openSetupPage,
  running,
  withVariant,
} from "./checklist-kit";
import { HOME, seriousViolations, WIDTHS } from "./frame-kit";

const CARDS = ["Mailbox", "Schedule", "First report"] as const;

test("B7 opens Home from Go to Home", async ({ page }) => {
  await openSetupPage(page, COMPLETE);
  await page.getByRole("link", { name: "Go to Home" }).click();
  await page.waitForURL(`**${HOME}`);
  await expect(page).toHaveTitle(/^Home/);
});

test("B7 sends an unfinished setup back to the checklist", async ({ page }) => {
  await openSetupPage(page, COMPLETE, { choices: { scenario: "empty" } });
  await expect(
    page.getByRole("heading", { level: 1, name: "Setup isn't finished" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open the checklist" }).click();
  await page.waitForURL(`**${CHECKLIST}`);
  await expect(
    page.getByText("North region · 2 of 6 steps done"),
  ).toBeVisible();
});

test("B7 shows Access denied without settings.manage", async ({ page }) => {
  await openSetupPage(page, COMPLETE, { choices: { rolePreset: "manager" } });
  await expect(
    page.getByRole("heading", { name: "You can't open this page" }),
  ).toBeVisible();
  await expect(page.getByText("Go to Home")).toHaveCount(0);
});

test("B7 marks Settings as the current area and leads back by its crumb", async ({
  page,
}) => {
  await openSetupPage(page, COMPLETE);
  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Settings" }),
  ).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Setup checklist" })
    .click();
  await page.waitForURL(`**${CHECKLIST}`);
});

test("B7 takes the keyboard in order", async ({ page }) => {
  await openSetupPage(page, COMPLETE, {
    choices: withVariant("setupMailboxDisconnected"),
  });
  await page.getByRole("main").focus();
  const names: string[] = [];
  for (let press = 0; press < 4; press += 1) {
    await page.keyboard.press("Tab");
    names.push(
      await page.evaluate(
        () => document.activeElement?.textContent?.trim() ?? "",
      ),
    );
  }
  expect(names).toEqual([
    "Setup checklist",
    "Back to the checklist",
    "Go to Home",
    "Open data sources",
  ]);
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 1024, 768, 390]) {
    for (const variant of [
      "setupRequiredDone",
      "setupMailboxDisconnected",
      "setupCompletePartial",
      "setupHalfway",
    ]) {
      test(`B7 passes accessibility checks in both themes: ${theme} at ${width}, ${variant}`, async ({
        page,
      }) => {
        await openSetupPage(page, COMPLETE, {
          theme,
          width,
          choices: withVariant(variant),
        });
        const shown =
          variant === "setupHalfway"
            ? page.getByText("Some required steps are still open.")
            : running(page, "First report");
        await expect(shown).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }

  test(`B7 passes accessibility checks in both themes: ${theme}, loading`, async ({
    page,
  }) => {
    await openHeldBack(page, COMPLETE, "unskip", theme);
    const busy = page.locator("main [aria-busy=true]").first();
    await expect(busy).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    await expect(busy).toBeVisible();
  });

  test(`B7 passes accessibility checks in both themes: ${theme}, error`, async ({
    page,
  }) => {
    await openSetupPage(page, COMPLETE, {
      theme,
      choices: { overrides: { workspaces: "error" } },
    });
    await expect(page.getByText("Couldn't load what's running")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test("B7 at the test widths", async ({ page }) => {
  for (const width of WIDTHS) {
    await openSetupPage(page, COMPLETE, { width });
    const [mailbox, schedule, report] = await Promise.all(
      CARDS.map((label) => boxOf(page, running(page, label))),
    );
    if (!mailbox || !schedule || !report) throw new Error("Three cards.");
    await expectNoSideways(page);
    const below = (one: typeof mailbox, other: typeof mailbox) =>
      expect(one.y).toBeGreaterThanOrEqual(other.y + other.height);
    if (width >= 1024) {
      expect([schedule.y, report.y]).toEqual([mailbox.y, mailbox.y]);
      expect(mailbox.width).toBeGreaterThanOrEqual(240);
    } else if (width >= 768) {
      expect(schedule.y).toBe(mailbox.y);
      below(report, mailbox);
    } else {
      below(schedule, mailbox);
      below(report, schedule);
    }
    const home = await boxOf(
      page,
      page.getByRole("link", { name: "Go to Home" }),
    );
    const back = await boxOf(
      page,
      page.getByRole("link", { name: "Back to the checklist" }),
    );
    if (width < 768) {
      below(back, home);
      expect(home.width).toBe(width - 32);
      expect(back.width).toBe(width - 32);
    } else {
      expect(home.y).toBe(back.y);
      expect(home.x).toBeGreaterThan(back.x + back.width);
    }
  }
});
// B7 in the browser (AC4, AC6, AC10 to AC12): Home, the unfinished setup, A8, its crumb and keyboard, accessibility, and the widths.

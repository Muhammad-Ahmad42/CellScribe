import { expect, test } from "@playwright/test";

import { HOME, NORTH, openFrame, ORGANISATION, SOUTH } from "./frame-kit";
import {
  atEachWidth,
  expectCardFits,
  expectNoSeriousViolations,
  openSetup,
  PATHS,
} from "./setup-kit";

const MEMBER = { rolePreset: "manager" };

test("B4 opens a workspace at its start route", async ({ page }) => {
  await openSetup(page, PATHS.choose, { choices: MEMBER });
  await page.getByRole("link", { name: /North region.*Manager/ }).click();
  await page.waitForURL(`**/w/${NORTH}`);
});

test("B4 marks the last workspace visited", async ({ page, context }) => {
  await context.addCookies([
    {
      name: "cellscribe-last-workspace",
      value: SOUTH,
      url: "http://localhost:3712",
    },
  ]);
  await openSetup(page, PATHS.choose, { choices: MEMBER });
  await expect(
    page.getByRole("link", { name: /South region.*Viewer.*Last visited/ }),
  ).toBeVisible();
  await expect(page.getByText("Last visited")).toHaveCount(1);
});

test("B4 empty state for a person with no membership", async ({ page }) => {
  await openSetup(page, PATHS.choose, {
    choices: { rolePreset: "viewer", variants: { session: "noMembership" } },
  });
  await expect(
    page.getByRole("heading", { name: "You're not in a workspace yet" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Manage workspaces" }),
  ).toHaveCount(0);
});

test("B4 offers Manage workspaces to an organisation admin", async ({
  page,
}) => {
  await openSetup(page, PATHS.choose);
  await page.getByRole("link", { name: "Manage workspaces" }).click();
  await page.waitForURL(`**/org/${ORGANISATION}/workspaces`);
});

test("B4 shows the loading rows under scenario slow", async ({ page }) => {
  await openSetup(page, PATHS.choose, {
    choices: { ...MEMBER, overrides: { session: "slow" } },
  });
  await expect(
    page.getByRole("list", { name: "Loading your workspaces" }),
  ).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Choose a workspace",
  );
  await expect(page.getByRole("list", { name: "Workspaces" })).toBeVisible();
});

test("B4 shows the error state under scenario error", async ({ page }) => {
  await openSetup(page, PATHS.choose, {
    choices: { ...MEMBER, overrides: { session: "error" } },
  });
  await expect(page.getByText("Couldn't load your workspaces")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

test("B4 opens from the switcher, access denied and page not found", async ({
  page,
}) => {
  await openFrame(page, HOME);
  await page
    .getByRole("button", { name: /switch workspace/ })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "All workspaces" }).click();
  await page.waitForURL("**/workspaces");
  await openFrame(page, `/w/019a6f99-0000-7000-8000-000000000000/approvals`);
  await page.getByRole("link", { name: "Choose a workspace" }).click();
  await page.waitForURL("**/workspaces");
});

test("B4 returns after session expiry", async ({ page }) => {
  await openSetup(page, PATHS.choose, { choices: { ...MEMBER, open: true } });
  await page.getByRole("button", { name: "End the session now" }).click();
  await page.waitForURL(/\/session-expired\?returnTo=%2Fworkspaces$/);
});

test("B4 holds its layout at the test widths", async ({ page }) => {
  await atEachWidth(
    page,
    PATHS.choose,
    async (width) => {
      await expect(
        page.getByRole("list", { name: "Workspaces" }),
      ).toBeVisible();
      await expectCardFits(page, width);
    },
    { choices: { ...MEMBER, variants: { session: "manyWorkspaces" } } },
  );
});

test("B4 truncates a long name with a tooltip and scrolls long lists with the page", async ({
  page,
}) => {
  await openSetup(page, PATHS.choose, {
    width: 390,
    choices: { ...MEMBER, variants: { session: "manyLongNames" } },
  });
  const first = page
    .getByRole("list", { name: "Workspaces" })
    .getByRole("link")
    .first();
  await first.hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  const scrolls = await page.evaluate(
    () => document.documentElement.scrollHeight > window.innerHeight,
  );
  expect(scrolls).toBe(true);
  const inner = await page
    .getByRole("list", { name: "Workspaces" })
    .evaluate((list) => list.scrollHeight <= list.clientHeight);
  expect(inner).toBe(true);
});

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test(`B4 passes accessibility checks in both themes: ${theme} at ${width}`, async ({
      page,
    }) => {
      await openSetup(page, PATHS.choose, { theme, width, choices: MEMBER });
      await page.getByRole("list", { name: "Workspaces" }).waitFor();
      await expectNoSeriousViolations(page);
    });
  }
}
// B4's flows (AC1 to AC8, AC10), truncation and scrolling (AC11), accessibility in both themes (AC12) and the test widths.

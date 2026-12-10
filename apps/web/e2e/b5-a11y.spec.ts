import { expect, type Page, test } from "@playwright/test";

import {
  CHECKLIST,
  openHeldBack,
  openSetupPage,
  step,
  toast,
  withVariant,
} from "./checklist-kit";
import { type Choices, seriousViolations } from "./frame-kit";

const STATES: readonly [string, Choices, (page: Page) => Promise<void>][] = [
  [
    "default",
    {},
    (page) => expect(step(page, "Invite the team")).toBeVisible(),
  ],
  [
    "partial",
    withVariant("setupPartial"),
    (page) =>
      expect(page.getByText("Some steps couldn't be checked.")).toBeVisible(),
  ],
  [
    "role cannot open a step",
    { ...withVariant("setupNew"), rolePreset: "workspace_admin" },
    (page) => expect(page.getByText("Needs a first file")).toBeVisible(),
  ],
  [
    "error",
    { overrides: { workspaces: "error" } },
    (page) =>
      expect(page.getByText("Couldn't load the checklist")).toBeVisible(),
  ],
];

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 1024, 390]) {
    for (const [name, choices, shown] of STATES) {
      test(`B5 passes accessibility checks in both themes: ${theme} at ${width}, ${name}`, async ({
        page,
      }) => {
        await openSetupPage(page, CHECKLIST, { theme, width, choices });
        await shown(page);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }

  test(`B5 passes accessibility checks in both themes: ${theme}, ready banner, conflict and toast`, async ({
    page,
  }) => {
    await openSetupPage(page, `${CHECKLIST}?created=1`, {
      theme,
      choices: withVariant("stepChanged"),
    });
    await expect(page.getByText("North region is ready.")).toBeVisible();
    const skip = page.getByRole("button", { name: "Skip Invite the team" });
    await skip.click();
    await expect(
      page.getByText("This checklist changed since you opened it."),
    ).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    await skip.click();
    await expect(toast(page, "Step skipped · Invite the team")).toBeVisible();
    await page.waitForTimeout(400);
    expect(await seriousViolations(page)).toEqual([]);
  });

  test(`B5 passes accessibility checks in both themes: ${theme}, loading`, async ({
    page,
  }) => {
    await openHeldBack(page, CHECKLIST, "unskip", theme);
    const busy = page.locator("main [aria-busy=true]").first();
    await expect(busy).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    await expect(busy).toBeVisible();
  });
}
// B5's accessibility checks (AC11): axe in both themes at 1440, 1024 and 390, in its states, with its banners, a toast and while loading.

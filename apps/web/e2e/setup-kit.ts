import { expect, type Page } from "@playwright/test";

import {
  type Choices,
  openFrame,
  ORGANISATION,
  seriousViolations,
  WIDTHS,
} from "./frame-kit";

export const BASE = `/org/${ORGANISATION}/setup`;
export const PATHS = {
  welcome: BASE,
  organisation: `${BASE}/organisation`,
  workspace: `${BASE}/workspace`,
  choose: "/workspaces",
} as const;

export const ADMIN: Choices = { rolePreset: "org_admin_no_membership" };

export interface SetupOptions {
  width?: number;
  theme?: string;
  choices?: Choices;
}

export async function openSetup(
  page: Page,
  path: string,
  { width, theme, choices }: SetupOptions = {},
) {
  await openFrame(page, path, {
    width,
    theme,
    choices: { ...ADMIN, ...choices },
  });
}

export const cardOf = (page: Page) => page.locator("main section").first();

export async function expectNoSeriousViolations(page: Page) {
  expect(await seriousViolations(page)).toEqual([]);
}

export async function expectCardFits(page: Page, width: number) {
  const metrics = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(metrics.scroll).toBeLessThanOrEqual(metrics.inner);
  const box = await cardOf(page).boundingBox();
  expect(box).not.toBeNull();
  const wide = width - 32;
  const expected = Math.min(wide, 420);
  expect(Math.abs((box?.width ?? 0) - expected)).toBeLessThanOrEqual(2);
}

export async function atEachWidth(
  page: Page,
  path: string,
  check: (width: number) => Promise<void>,
  options: SetupOptions = {},
) {
  for (const width of WIDTHS) {
    await openSetup(page, path, { ...options, width });
    await check(width);
  }
}

export async function chooseCountry(page: Page, name = "Saudi Arabia") {
  await page.getByRole("combobox", { name: "Country" }).click();
  await page.getByRole("option", { name }).click();
}
// Helpers for B1 to B4's browser tests: the setup paths, opening a page as an organisation admin, the card's fit and the country select.

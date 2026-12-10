import { expect, type Page } from "@playwright/test";

import { type Choices, NORTH, openFrame, seed } from "./frame-kit";

export const CHECKLIST = `/w/${NORTH}/setup`;
export const COMPLETE = `${CHECKLIST}/complete`;
const TOOLBAR_KEY = "cellscribe-dev-toolbar";

export const SETUP_ADMIN: Choices = {
  rolePreset: "org_admin",
  release: "mvp",
  clock: "referenceMorning",
};

export const withVariant = (workspaces: string): Choices => ({
  variants: { workspaces },
});

export interface PageOptions {
  width?: number;
  theme?: string;
  choices?: Choices;
}

export async function openSetupPage(
  page: Page,
  path: string,
  { width, theme, choices }: PageOptions = {},
) {
  await openFrame(page, path, {
    width,
    theme,
    choices: { ...SETUP_ADMIN, ...choices },
  });
}

export const step = (page: Page, title: string) =>
  page.getByRole("article", { name: title });

export const side = (page: Page) =>
  page.getByRole("complementary", { name: "Workspace mailbox" });

export const running = (page: Page, label: string) =>
  page.getByRole("region", { name: label });

export async function toolbarChooses(page: Page, workspaces: string) {
  await page.evaluate(
    ([key, variant]) => {
      if (!key || !variant) return;
      const held = JSON.parse(window.sessionStorage.getItem(key) ?? "{}");
      const variants = { ...held.variants, workspaces: variant };
      const text = JSON.stringify({ ...held, variants });
      window.sessionStorage.setItem(key, text);
    },
    [TOOLBAR_KEY, workspaces],
  );
  await page.reload();
  await page.waitForLoadState("networkidle");
}

export const toast = (page: Page, text: string) =>
  page.getByText(text, { exact: true });

export async function openHeldBack(
  page: Page,
  path: string,
  code: string,
  theme: string,
) {
  await page.route(/\/_next\/static\/chunks\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!body.includes(code)) await route.fulfill({ response, body });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await seed(page, SETUP_ADMIN, theme);
  await page.goto(path);
}

export async function boxOf(page: Page, find: ReturnType<typeof step>) {
  await expect(find).toBeVisible();
  const found = await find.boundingBox();
  if (!found) throw new Error("The part has no box.");
  return found;
}

export async function expectNoSideways(page: Page) {
  const over = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}
// Helpers for B5's and B7's browser tests: paths, the setup admin, the parts, a toolbar's variant, and a page whose code is held back.

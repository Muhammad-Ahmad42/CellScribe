import type { BrowserContext, Page } from "@playwright/test";

import { type Choices, heightFor, seed, WIDTHS } from "./frame-kit";

export { seriousViolations, WIDTHS } from "./frame-kit";

export const PASSWORD = "tower-signal-2027";
export const COMMON = "password1234";
export const SARA = "sara.nasser@example.com";
export const MUHAMMAD = "muhammad.aziz@example.com";
export const NORTH_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
export const REFERENCE = "4bf92f3577b34da6a3ce929d0e0e4736";
export const VIEWER_COOKIE = "cellscribe-mock-viewer";

export interface AuthOptions {
  width?: number;
  theme?: string;
  choices?: Choices;
  settle?: boolean;
}

export async function openAuth(
  page: Page,
  path: string,
  {
    width = 1440,
    theme = "dark",
    choices = {},
    settle = true,
  }: AuthOptions = {},
) {
  await page.setViewportSize({ width, height: heightFor(width) });
  await seed(page, { release: "v1", ...choices }, theme);
  await page.goto(path);
  if (settle) await page.waitForLoadState("networkidle");
}

export async function signInAs(
  context: BrowserContext,
  baseURL: string | undefined,
  email: string,
) {
  await context.addCookies([
    {
      name: VIEWER_COOKIE,
      value: encodeURIComponent(email),
      url: baseURL ?? "",
    },
  ]);
}

export const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });

export async function overflows(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
}

export async function cardWidth(page: Page): Promise<number> {
  const box = await page
    .getByRole("main")
    .locator("section")
    .first()
    .boundingBox();
  return box?.width ?? 0;
}

export const TEST_WIDTHS = WIDTHS;
// Helpers for A2 to A7's browser tests: opening a page, the mock's signed-in cookie, headings, overflow and the card's width.

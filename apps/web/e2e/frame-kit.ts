import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

export const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
export const SOUTH = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";
export const ORGANISATION = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";
export const WIDTHS = [1920, 1440, 1280, 1024, 768, 390] as const;
export type Width = (typeof WIDTHS)[number];

export const HOME = `/w/${NORTH}`;
export const APPROVALS = `/w/${NORTH}/approvals`;
export const ANALYSES = `/w/${NORTH}/analyses`;

const TOOLBAR_KEY = "cellscribe-dev-toolbar";
const THEME_KEY = "cellscribe-appearance";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export interface Choices {
  scenario?: string;
  overrides?: Record<string, string>;
  variants?: Record<string, string>;
  rolePreset?: string;
  workspaceId?: string | null;
  release?: string;
  clock?: string | null;
  hidden?: boolean;
  open?: boolean;
}

export const heightFor = (width: number) => (width <= 390 ? 844 : 900);

export async function seed(page: Page, choices: Choices = {}, theme = "dark") {
  const stored = JSON.stringify({ hidden: !choices.open, ...choices });
  await page.addInitScript(
    ([key, value, themeKey, themeValue]) => {
      if (!key || !value || !themeKey || !themeValue) return;
      if (window.sessionStorage.getItem("e2e-seeded")) return;
      window.sessionStorage.setItem(key, value);
      window.sessionStorage.setItem("e2e-seeded", "1");
      window.localStorage.setItem(themeKey, themeValue);
    },
    [TOOLBAR_KEY, stored, THEME_KEY, theme],
  );
}

export interface OpenOptions {
  width?: number;
  choices?: Choices;
  theme?: string;
}

export async function openFrame(
  page: Page,
  path: string,
  { width = 1440, choices = {}, theme = "dark" }: OpenOptions = {},
) {
  await page.setViewportSize({ width, height: heightFor(width) });
  await seed(page, choices, theme);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export const mainNav = (page: Page) =>
  page.getByRole("navigation", { name: "Main" });

export const approvalsLink = (page: Page, rest = "") =>
  mainNav(page).getByRole("link", {
    name: new RegExp(
      `^Approvals${rest.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
    ),
  });

export const bell = (page: Page, name: string) =>
  page.getByRole("banner").getByRole("button", { name, exact: true });

export async function emit(page: Page, name: string) {
  await page
    .getByRole("group", { name: "Play a live event" })
    .getByRole("button", { name })
    .click();
}

export async function box(page: Page, selector: string) {
  const found = await page.locator(selector).first().boundingBox();
  if (!found) throw new Error(`${selector} has no box`);
  return found;
}

export async function seriousViolations(page: Page, within?: string) {
  const axe = new AxeBuilder({ page }).withTags(TAGS);
  const { violations } = await (within ? axe.include(within) : axe).analyze();
  return violations
    .filter(({ impact }) => impact === "serious" || impact === "critical")
    .map(
      ({ id, nodes }) =>
        `${id}: ${nodes.map((node) => node.target.join(" ")).join(" | ")}`,
    );
}

export async function recordViolations(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.defineProperty(window, "cspSeen", { value: seen });
    document.addEventListener("securitypolicyviolation", (event) => {
      seen.push(
        `${event.violatedDirective} ${event.blockedURI} ${event.sample}`,
      );
    });
  });
}

export const violations = (page: Page) =>
  page.evaluate(() => Reflect.get(window, "cspSeen") as string[]);

export async function openSheet(page: Page, width: number) {
  const name = width >= 768 ? "Open the menu" : "More";
  await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("dialog", { name: "Menu" }).waitFor();
}

export function maxBlurStack(page: Page) {
  return page.evaluate(() => {
    const blurred = (element: Element) => {
      const style = getComputedStyle(element);
      return (
        (style.backdropFilter !== "none" && style.backdropFilter !== "") ||
        (style.getPropertyValue("-webkit-backdrop-filter") !== "none" &&
          style.getPropertyValue("-webkit-backdrop-filter") !== "")
      );
    };
    let most = 0;
    for (let x = 4; x < innerWidth; x += 24) {
      for (let y = 4; y < innerHeight; y += 24) {
        const count = document.elementsFromPoint(x, y).filter(blurred).length;
        most = Math.max(most, count);
      }
    }
    return most;
  });
}
// Helpers shared by the C1 frame flow tests: ids, widths, stored choices, landmarks, live events, axe, blur stack, policy violations.

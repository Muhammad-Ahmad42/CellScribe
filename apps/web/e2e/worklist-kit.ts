import { expect, type Locator, type Page } from "@playwright/test";

import { APPROVALS, type Choices, HOME, NORTH, openFrame } from "./frame-kit";

export const ISSUE_ID = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
export const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
export const RUN_ID = "019a8c3a-4e65-7f76-b087-c19daebfc005";
export const ISSUE = `/w/${NORTH}/issues/${ISSUE_ID}`;
export const RESULTS = `/w/${NORTH}/analyses/${RUN_ID}`;

const SETTINGS = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
} satisfies Choices;

export interface Opening {
  choices?: Choices;
  width?: number;
  theme?: string;
}

function openAt(page: Page, path: string, opening: Opening) {
  const { choices = {}, width, theme } = opening;
  const variants = { ...SETTINGS.variants, ...choices.variants };
  const all = { ...SETTINGS, ...choices, variants };
  return openFrame(page, path, { width, theme, choices: all });
}

export const openIssue = (page: Page, opening: Opening = {}, search = "") =>
  openAt(page, `${ISSUE}${search}`, opening);

export const openResults = (page: Page, opening: Opening = {}, search = "") =>
  openAt(page, `${RESULTS}${search}`, opening);

export const openQueue = (page: Page, opening: Opening = {}) =>
  openAt(page, APPROVALS, opening);

export const openHome = (page: Page, opening: Opening = {}) =>
  openAt(page, HOME, opening);

export const worklist = (variant: string): Choices => ({
  variants: { worklist: variant },
});

export const noteCard = (page: Page) =>
  page.getByRole("region", { name: "Note", exact: true });

export const noteButton = (page: Page, name: string) =>
  noteCard(page).getByRole("button", { name, exact: true });

export const issuesCard = (page: Page) =>
  page.getByRole("region", { name: "Issues, ranked by impact" }).first();

export const notesCard = (page: Page) =>
  page.getByRole("region", { name: "Notes waiting for review" }).first();

export async function openReject(page: Page) {
  await noteButton(page, "Reject").click();
  const dialog = page.getByRole("dialog", { name: "Reject the note" });
  await expect(dialog.getByRole("radio")).toHaveCount(5);
  await settled(dialog);
  return dialog;
}

export async function settled(part: Locator) {
  const still = () =>
    part.evaluate((element) => {
      const { opacity, transform } = getComputedStyle(element);
      return `${opacity} ${transform}`;
    });
  await expect.poll(still).toBe("1 none");
}

export async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}
// Helpers shared by the worklist's browser tests (D4, E6, D1's top issues, O7): openings with the reference settings, regions, the dialog.

import { expect, type Page, test } from "@playwright/test";

import {
  cardWidth,
  openAuth,
  overflows,
  seriousViolations,
  type AuthOptions,
  WIDTHS,
} from "./auth-kit";

export interface AuthState {
  path: string;
  options?: AuthOptions;
  ready(page: Page): Promise<unknown>;
}

const THEMES = ["dark", "light"] as const;

export function defineChecks(id: string, states: Record<string, AuthState>) {
  for (const theme of THEMES) {
    for (const [name, state] of Object.entries(states)) {
      test(`${id} has no serious accessibility violations: ${theme}, ${name}`, async ({
        page,
      }) => {
        await openAuth(page, state.path, { ...state.options, theme });
        await state.ready(page);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
  const [first] = Object.values(states);
  test(`${id} at 1920, 1440, 1280, 1024, 768 and 390`, async ({ page }) => {
    if (!first) return;
    for (const width of WIDTHS) {
      await openAuth(page, first.path, { ...first.options, width });
      await first.ready(page);
      expect(await overflows(page), `overflow at ${width}`).toBe(false);
      expect(await cardWidth(page)).toBeLessThanOrEqual(420);
    }
  });
}
// Shared by A2 to A7's browser tests: axe in both themes for each state, and no overflow with the card at most 420 wide at six widths.

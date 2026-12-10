import { expect, test } from "@playwright/test";

import {
  APPROVALS,
  openFrame,
  openSheet,
  seriousViolations,
  WIDTHS,
} from "./frame-kit";

const THEMES = ["dark", "light"] as const;

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`C1 passes accessibility checks in both themes at the test widths: ${theme} at ${width}, sheet closed`, async ({
      page,
    }) => {
      await openFrame(page, APPROVALS, { width, theme });
      await expect(page.getByRole("banner")).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });

    if (width < 1024) {
      test(`C1 passes accessibility checks in both themes at the test widths: ${theme} at ${width}, sheet open`, async ({
        page,
      }) => {
        await openFrame(page, APPROVALS, { width, theme });
        await openSheet(page, width);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  }
}
// C1 §13 AC27: axe in Midnight and Daylight at the test widths, the sheet open where there is one; serious and critical fail.

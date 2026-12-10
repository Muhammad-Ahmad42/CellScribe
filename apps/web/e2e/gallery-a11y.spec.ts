import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { BOARDS } from "../src/dev/gallery/board-list";

const STORAGE_KEY = "cellscribe-appearance";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PAGES = ["additions", ...BOARDS];
const THEMES = ["dark", "light"] as const;

for (const slug of PAGES) {
  for (const theme of THEMES) {
    test(`2.3 kit: /gallery/${slug} has no serious accessibility violation in ${theme}`, async ({
      page,
    }) => {
      await page.addInitScript(
        ([key, value]) => {
          if (key && value) window.localStorage.setItem(key, value);
        },
        [STORAGE_KEY, theme],
      );
      await page.goto(`/gallery/${slug}`);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page })
        .withTags(TAGS)
        .analyze();
      const serious = violations.filter(
        (violation) =>
          violation.impact === "serious" || violation.impact === "critical",
      );
      const report = serious.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.nodes
            .slice(0, 5)
            .map((node) => node.target.join(" "))
            .join(" | ")}`,
      );
      expect(report).toEqual([]);
    });
  }
}
// Axe checks of the gallery pages in both themes: no serious or critical violation against WCAG 2.0, 2.1 and 2.2 A and AA.

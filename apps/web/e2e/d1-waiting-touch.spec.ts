import { expect, type Page, test } from "@playwright/test";

import { F5_CHOICES } from "./approvals-kit";
import { HOME, openFrame } from "./frame-kit";

test.use({ hasTouch: true, isMobile: true });

const TARGET = 44;

const hits = (page: Page) =>
  page
    .getByRole("region", { name: /^Waiting for you/ })
    .getByRole("listitem")
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => {
        link.scrollIntoView({ block: "center" });
        const box = link.getBoundingClientRect();
        const x = box.left + Math.min(12, box.width / 2);
        const middle = Math.round(box.top + box.height / 2);
        const own = (y: number) => {
          const hit = document.elementFromPoint(x, y);
          return hit !== null && (hit === link || link.contains(hit));
        };
        const above = Array.from({ length: 60 }, (_, step) => middle - step);
        const below = Array.from({ length: 60 }, (_, step) => middle + step);
        const top = above.findIndex((y) => !own(y));
        const bottom = below.findIndex((y) => !own(y));
        return top + bottom - 1;
      }),
    );

const overlaps = (page: Page) =>
  page
    .getByRole("region", { name: /^Waiting for you/ })
    .getByRole("listitem")
    .evaluateAll((rows) =>
      rows.map((row) => {
        row.scrollIntoView({ block: "center" });
        const link = row.querySelector("a");
        const box = row.getBoundingClientRect();
        const x = box.left + 12;
        const edges = [box.top + 1, box.bottom - 1];
        return edges.every((y) => {
          const hit = document.elementFromPoint(x, y);
          return hit !== null && hit.closest("a") === link;
        });
      }),
    );

for (const width of [390, 768, 1440]) {
  test(`D1's waiting rows are 44 to the touch, none reaching into its neighbour, at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, HOME, { width, choices: F5_CHOICES });
    await expect(
      page
        .getByRole("region", { name: /^Waiting for you/ })
        .getByText("NR_0412_2"),
    ).toBeVisible();
    const found = await hits(page);
    expect(found).toHaveLength(3);
    for (const height of found) expect(height).toBeGreaterThanOrEqual(TARGET);
    expect(await overlaps(page)).toEqual([true, true, true]);
  });
}
// D1's Waiting for you rows on a coarse pointer (02 · DS5): each link's own hit area, probed pixel by pixel, and no row taking another's.

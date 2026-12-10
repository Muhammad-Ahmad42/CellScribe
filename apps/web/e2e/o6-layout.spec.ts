import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { dialogSettled, F5_CHOICES, REPLY, sideways } from "./approvals-kit";
import { heightFor, openFrame, WIDTHS } from "./frame-kit";
import { openSend, sendButton, sendDialog, withSend } from "./o6-kit";

const MAX_WIDTH = 560;
const EDGE = 20;
const PHONE = 390;

async function dialogBox(page: Page) {
  await dialogSettled(page);
  const box = await sendDialog(page).boundingBox();
  if (!box) throw new Error("O6 has no box");
  return box;
}

test.describe("O6 · layout and accessibility", () => {
  for (const width of WIDTHS) {
    test(`O6 at the test widths: ${width}`, async ({ page }) => {
      await openFrame(page, REPLY, { width, choices: F5_CHOICES });
      await openSend(page);
      const box = await dialogBox(page);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.width).toBeLessThanOrEqual(MAX_WIDTH);
      expect(box.y + box.height).toBeLessThanOrEqual(
        heightFor(width) - EDGE + 1,
      );
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      if (width > PHONE) return;
      expect(Math.round(box.width)).toBe(width - 2 * EDGE);
      const cancel = await sendDialog(page)
        .getByRole("button", { name: "Back to edit" })
        .boundingBox();
      const send = await sendButton(page).boundingBox();
      expect(send?.y ?? 0).toBeGreaterThan(cancel?.y ?? 0);
      expect(Math.round(send?.width ?? 0)).toBe(
        Math.round(cancel?.width ?? -1),
      );
    });
  }

  test("O6 scrolls a long message inside", async ({ page }) => {
    await openFrame(page, REPLY, { choices: withSend("outgoingLongBody") });
    await page.setViewportSize({ width: 1440, height: 640 });
    await page.getByRole("button", { name: "Approve and send" }).click();
    const dialog = sendDialog(page);
    await expect(sendButton(page)).toBeVisible();
    const box = await dialogBox(page);
    expect(box.height).toBeLessThanOrEqual(640 - 2 * EDGE + 1);
    const inside = await dialog.evaluate((element) => {
      const region = element.querySelector('[role="region"]');
      return {
        outer: element.scrollHeight - element.clientHeight,
        inner: region ? region.scrollHeight - region.clientHeight : -1,
      };
    });
    expect(inside.outer).toBeLessThanOrEqual(1);
    expect(inside.inner).toBeGreaterThan(0);
    const region = dialog.getByRole("region", {
      name: "Message and attachments",
    });
    await region.focus();
    await expect(region).toBeFocused();
    for (const name of ["Close", "Back to edit"]) {
      const part = await dialog.getByRole("button", { name }).boundingBox();
      expect(part?.y ?? -1).toBeGreaterThanOrEqual(0);
      expect((part?.y ?? 0) + (part?.height ?? 0)).toBeLessThanOrEqual(640);
    }
    await expect(sendButton(page)).toBeInViewport();
  });

  const states = [
    ["the default state", F5_CHOICES],
    ["a figure held back", withSend("outgoingFigureHeld")],
    [
      "the failed state",
      { ...withSend("timeout"), overrides: { approvalReasons: "error" } },
    ],
  ] as const;
  for (const theme of ["dark", "light"]) {
    for (const [name, choices] of states) {
      test(`O6 passes accessibility checks in both themes: ${theme}, ${name}`, async ({
        page,
      }) => {
        await openFrame(page, REPLY, { theme, choices });
        await page.getByRole("button", { name: "Approve and send" }).click();
        await expect(sendDialog(page)).toBeVisible();
        await expect(
          sendDialog(page).locator("[aria-busy=false]"),
        ).toBeVisible();
        await page.evaluate(() =>
          Promise.all(
            document
              .getAnimations()
              .filter(
                ({ effect }) =>
                  effect?.getComputedTiming().iterations !== Infinity,
              )
              .map(({ finished }) => finished),
          ),
        );
        const found = await new AxeBuilder({ page })
          .include("[role=dialog]")
          .exclude("iframe")
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        const serious = found.violations.filter(({ impact }) =>
          ["serious", "critical"].includes(impact ?? ""),
        );
        expect(serious.map(({ id }) => id)).toEqual([]);
      });
    }
  }
});
// O6's browser checks (O6 AC9, AC10, AC12): the six widths, a long message that scrolls inside, and axe in both themes.

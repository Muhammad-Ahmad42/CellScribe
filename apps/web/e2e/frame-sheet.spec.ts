import { expect, test } from "@playwright/test";

import { APPROVALS, openFrame } from "./frame-kit";

const TRIGGERS = [
  [768, "Open the menu"],
  [390, "More"],
] as const;

for (const [width, trigger] of TRIGGERS) {
  const closers = [
    "Escape",
    "the scrim",
    "the close button",
    "a choice",
  ] as const;

  test(`C1 menu sheet traps focus and returns it on close: opens with focus on its close button at ${width}`, async ({
    page,
  }) => {
    await openFrame(page, APPROVALS, { width });
    await page.getByRole("button", { name: trigger, exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toHaveAttribute("aria-modal", "true");
    const close = sheet.getByRole("button", { name: "Close the menu" });
    await expect(close).toBeFocused();
    const stops = await sheet.locator("a, button").count();
    for (let step = 0; step < stops; step += 1)
      await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(sheet.locator(":focus")).toHaveCount(1);
    await expect(page.locator("main#main")).not.toBeFocused();
  });

  for (const closer of closers) {
    test(`C1 menu sheet traps focus and returns it on close: closes on ${closer} at ${width}`, async ({
      page,
    }) => {
      await openFrame(page, APPROVALS, { width });
      const opener = page.getByRole("button", { name: trigger, exact: true });
      await opener.click();
      const sheet = page.getByRole("dialog", { name: "Menu" });
      await expect(sheet).toBeVisible();
      if (closer === "Escape") await page.keyboard.press("Escape");
      if (closer === "the scrim") await page.mouse.click(width - 10, 120);
      if (closer === "the close button") {
        await sheet.getByRole("button", { name: "Close the menu" }).click();
      }
      if (closer === "a choice") {
        await sheet.getByRole("link", { name: "Email agent" }).click();
        await expect(page).toHaveURL(/\/email-agent$/);
      }
      await expect(sheet).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }
}
// C1 §13 AC12: the menu sheet from the menu button and from More traps focus, closes four ways and returns focus to its trigger.

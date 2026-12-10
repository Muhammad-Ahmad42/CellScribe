import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.defineProperty(window, "policyViolations", { value: seen });
    document.addEventListener("securitypolicyviolation", (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  await page.goto("/gallery/additions");
  await page.waitForLoadState("networkidle");
});

const inside = (page: Page, selector: string) =>
  page.evaluate(
    (css) => Boolean(document.activeElement?.closest(css)),
    selector,
  );

async function openWithKeyboard(page: Page, name: string) {
  const trigger = page.getByRole("button", { name, exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  return trigger;
}

test("2.3 kit: the dialog takes focus in, Escape closes it and focus returns", async ({
  page,
}) => {
  const trigger = await openWithKeyboard(page, "Open dialog");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect.poll(() => inside(page, "[role=dialog]")).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("2.3 kit: opening the dialog causes no content security policy violation", async ({
  page,
}) => {
  await openWithKeyboard(page, "Open dialog");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const violations = await page.evaluate(() =>
    Reflect.get(window, "policyViolations"),
  );
  expect(violations).toEqual([]);
});

test("2.3 kit: the confirm dialog takes focus in and Escape returns it", async ({
  page,
}) => {
  const trigger = await openWithKeyboard(page, "Open confirm dialog");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect.poll(() => inside(page, "[role=alertdialog]")).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("2.3 kit: the drawer takes focus in, Escape closes it and focus returns", async ({
  page,
}) => {
  const trigger = await openWithKeyboard(page, "Open drawer");
  const drawer = page.getByRole("dialog", { name: "Cell details" });
  await expect(drawer).toBeVisible();
  await expect.poll(() => inside(page, "[role=dialog]")).toBe(true);
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("2.3 kit: the menu takes focus in, arrow keys move between items, Escape returns focus", async ({
  page,
}) => {
  const trigger = await openWithKeyboard(page, "Open menu");
  const menu = page.getByRole("menu", { name: "Report actions" });
  await expect(menu).toBeVisible();
  await expect.poll(() => inside(page, "[role=menu]")).toBe(true);
  const items = menu.getByRole("menuitem");
  await expect(items.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(items.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("2.5 kit: opening a Select causes no content security policy violation", async ({
  page,
}) => {
  await page.goto("/gallery/inputs");
  await page.waitForLoadState("networkidle");
  const trigger = page.getByRole("combobox").first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox").last()).toBeVisible();
  await page.keyboard.press("Escape");
  const violations = await page.evaluate(() =>
    Reflect.get(window, "policyViolations"),
  );
  expect(violations).toEqual([]);
});
// Keyboard checks of the live overlays: focus in, Escape out, focus back, and no policy violation from a dialog or a Select.

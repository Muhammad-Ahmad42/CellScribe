import { expect, test, type Page } from "@playwright/test";

const STORAGE_KEY = "cellscribe-appearance";

async function storeTheme(page: Page, theme: string) {
  await page.addInitScript(
    ([key, value]) => {
      if (key && value) window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, theme],
  );
}

async function themeBeforeHydration(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      Reflect.set(window, "firstTheme", document.documentElement.dataset.theme);
    });
  });
}

const rootValue = (page: Page, name: string) =>
  page.evaluate(
    (property) =>
      getComputedStyle(document.documentElement)
        .getPropertyValue(property)
        .trim(),
    name,
  );

const groundShown = (page: Page) =>
  page.locator("body > div[aria-hidden='true']").first().isVisible();

test("2.2 theme: Midnight on the image ground by default", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-ground", "image");
  expect(await groundShown(page)).toBe(true);
  expect(await rootValue(page, "--color-border")).toBe(
    await rootValue(page, "--color-glass-line"),
  );
});

test("2.2 theme: a stored Daylight is set before first paint, with no flash", async ({
  page,
}) => {
  await storeTheme(page, "light");
  await themeBeforeHydration(page);
  await page.goto("/");
  expect(await page.evaluate(() => Reflect.get(window, "firstTheme"))).toBe(
    "light",
  );
  expect(await groundShown(page)).toBe(false);
});

test("2.2 theme: solid surfaces turn glass solid and drop the ground", async ({
  page,
}) => {
  await storeTheme(page, "dark-solid");
  await themeBeforeHydration(page);
  await page.goto("/");
  expect(await page.evaluate(() => Reflect.get(window, "firstTheme"))).toBe(
    "dark-solid",
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "dark-solid",
  );
  expect((await rootValue(page, "--color-bg")).toLowerCase()).toBe("#070e0c");
  expect(await groundShown(page)).toBe(false);
  expect(await rootValue(page, "--color-glass")).toBe(
    await rootValue(page, "--color-surface-1"),
  );
  expect(await rootValue(page, "--glass-backdrop")).toBe("none");
});

test("2.2 theme: reduced transparency does the same without the setting", async ({
  page,
}) => {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await page.goto("/");
  expect(await groundShown(page)).toBe(false);
  expect(await rootValue(page, "--color-glass")).toBe(
    await rootValue(page, "--color-surface-1"),
  );
  expect(await rootValue(page, "--color-border")).not.toBe(
    await rootValue(page, "--color-glass-line"),
  );
});

test("2.2 theme: reduced motion stops transitions and loops", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(await rootValue(page, "--dur-fast")).toBe("0s");
  expect(await rootValue(page, "--animate-skeleton")).toBe("none");
});

test("2.2 fonts: Inter loads from our own origin", async ({
  page,
  baseURL,
}) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(request.url());
  });
  await page.goto("/");
  const loaded = await page.evaluate(async () =>
    (await document.fonts.load("14px inter")).map((face) => face.status),
  );
  expect(loaded.length).toBeGreaterThan(0);
  expect(loaded.every((status) => status === "loaded")).toBe(true);
  expect(fonts.length).toBeGreaterThan(0);
  for (const url of fonts) expect(url.startsWith(baseURL ?? "")).toBe(true);
});

// Browser tests of batch 2.2 on the production build: the default ground, no theme flash, solid surfaces, reduced motion, fonts.

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const TOOLBAR_KEY = "cellscribe-dev-toolbar";
const THEME_KEY = "cellscribe-appearance";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PAUSE_MS = 30_000;

async function seed(page: Page, choices: object, theme = "dark") {
  await page.addInitScript(
    ([key, value, themeKey, themeValue]) => {
      if (!key || !value || !themeKey || !themeValue) return;
      if (window.sessionStorage.getItem("e2e-seeded")) return;
      window.sessionStorage.setItem(key, value);
      window.sessionStorage.setItem("e2e-seeded", "1");
      window.localStorage.setItem(themeKey, themeValue);
    },
    [TOOLBAR_KEY, JSON.stringify(choices), THEME_KEY, theme],
  );
}

async function openData(page: Page, choices: object = {}, theme = "dark") {
  await seed(page, { open: true, ...choices }, theme);
  await page.goto("/data");
  return page.getByRole("region", { name: "Development toolbar" });
}

async function choose(page: Page, label: string, option: string, group = "") {
  const toolbar = await openData(page);
  const scope = group ? toolbar.getByRole("group", { name: group }) : toolbar;
  await scope.getByLabel(label).click();
  const reloaded = page.waitForEvent("load");
  await page.getByRole("option", { name: option, exact: true }).click();
  await reloaded;
}

const main = (page: Page) => page.locator("main");

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const approvals = (page: Page, rest = "") =>
  main(page).getByRole("link", {
    name: new RegExp(`^Approvals${escaped(rest)}$`),
  });

const bell = (page: Page, name: string) =>
  main(page).getByRole("button", { name, exact: true });

test("2.5 data layer: the sample feature shows the session and both counts by default", async ({
  page,
}) => {
  await openData(page);
  await expect(main(page).getByText("Muhammad Aziz")).toBeVisible();
  await expect(main(page).getByText("North region")).toBeVisible();
  await expect(approvals(page, ", 3 waiting for you")).toBeVisible();
  await expect(bell(page, "Notifications, 2 unread")).toBeVisible();
});

test("2.5 data layer: the toolbar's empty scenario hides the count and the dot", async ({
  page,
}) => {
  await choose(page, "Scenario for every source", "Empty");
  await expect(approvals(page)).toBeVisible();
  await expect(bell(page, "Notifications")).toBeVisible();
});

test("2.5 data layer: the toolbar's error scenario shows the session error with Retry", async ({
  page,
}) => {
  await choose(page, "Scenario for every source", "Error");
  const alert = main(page).getByRole("alert");
  await expect(alert).toHaveText(
    /Couldn't load your workspaces.*The server ran into a problem\. Nothing was lost\.Reference 4bf92f3577b34da6a3ce929d0e0e4736/,
  );
  await alert.getByRole("button", { name: "Retry" }).click();
  await expect(main(page).getByRole("alert")).toContainText("Reference");
});

test("2.5 data layer: the toolbar's slow scenario shows the loading state first", async ({
  page,
}) => {
  await choose(page, "Scenario for every source", "Slow");
  const loading = main(page).getByRole("status", {
    name: "Loading the session",
  });
  await expect(loading).toHaveAttribute("aria-busy", "true");
  await expect(main(page).getByText("Muhammad Aziz")).toBeVisible();
  await expect(loading).toHaveCount(0);
});

test("2.5 data layer: a role without approvals.read hides the count and disables the decision", async ({
  page,
}) => {
  await choose(page, "Role preset", "Field engineer");
  await expect(
    main(page).getByText("Approvals are hidden for this role."),
  ).toBeVisible();
  await expect(
    main(page).getByRole("link", { name: /^Approvals/ }),
  ).toHaveCount(0);
  await expect(
    main(page).getByRole("button", { name: "Approve the reply" }),
  ).toHaveAttribute("aria-disabled", "true");
});

test("2.5 data layer: a partial approvals source fails one count while the bell keeps its own", async ({
  page,
}) => {
  await choose(page, "Scenario", "Partial", "Approvals count");
  const item = approvals(page, ", count not loaded");
  await expect(item).toContainText("–");
  await expect(bell(page, "Notifications, 2 unread")).toBeVisible();
});

test("2.5 data layer: the many variant shows 99+ and names the full count", async ({
  page,
}) => {
  await choose(page, "Fixture variant", "Many, 120", "Approvals count");
  const item = approvals(page, ", 120 waiting for you");
  await expect(item).toContainText("99+");
});

test("2.5 data layer: the workspace choice reloads the page into South region", async ({
  page,
}) => {
  await choose(page, "Workspace", "South region");
  await expect(main(page).getByText("South region")).toBeVisible();
  await expect(approvals(page)).toBeVisible();
});

test("2.5 data layer: a mock approval request makes the count read again", async ({
  page,
}) => {
  const toolbar = await openData(page);
  await expect(approvals(page, ", 3 waiting for you")).toBeVisible();
  const reads = main(page).getByText("Approvals count reads").locator("+ dd");
  await expect(reads).toHaveText("1");
  await toolbar.getByRole("button", { name: "Approval requested" }).click();
  await expect(reads).toHaveText("2");
});

test("2.5 data layer: a dropped stream shows Live updates paused after 30 s, and goes when it is back", async ({
  page,
}) => {
  await page.clock.install();
  const toolbar = await openData(page);
  await expect(
    main(page).getByText("Connected", { exact: true }),
  ).toBeVisible();
  await toolbar.getByRole("button", { name: "Stream dropped" }).click();
  await expect(main(page).getByText("Not connected")).toBeVisible();
  await page.clock.runFor(PAUSE_MS - 1000);
  await expect(main(page).getByText("Live updates paused")).toHaveCount(0);
  await page.clock.runFor(1000);
  await expect(main(page).getByText("Live updates paused")).toBeVisible();
  await toolbar.getByRole("button", { name: "Stream restored" }).click();
  await expect(main(page).getByText("Live updates paused")).toHaveCount(0);
});

test("2.5 data layer: the toolbar hides by choice, moves focus to main, and comes back by shortcut or address", async ({
  page,
}) => {
  await seed(page, { hidden: true });
  await page.goto("/data");
  await expect(main(page).getByText("Muhammad Aziz")).toBeVisible();
  const toggle = page.getByRole("button", { name: "Development toolbar" });
  await expect(toggle).toHaveCount(0);
  await page.keyboard.press("Alt+Shift+KeyD");
  await toggle.focus();
  await page.keyboard.press("Alt+Shift+KeyD");
  await expect(toggle).toHaveCount(0);
  await expect(main(page)).toBeFocused();
  await page.goto("/data?toolbar=show");
  await expect(toggle).toBeVisible();
});

test("2.5 data layer: at 390 the open toolbar ends above the Demo data badge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const toolbar = await openData(page);
  await toolbar.evaluate((panel) => panel.scrollTo(0, panel.scrollHeight));
  const panel = await toolbar.boundingBox();
  const badge = await page.locator("[data-demo-badge]").boundingBox();
  expect((panel?.y ?? 0) + (panel?.height ?? 0)).toBeLessThan(badge?.y ?? 0);
});

const BADGE_PAGES = ["/", "/data", "/gallery/navigation", "/gallery/additions"];
const BADGE_WIDTHS = [1440, 390];

const controlsUnderBadge = (page: Page) =>
  page.evaluate(() => {
    const area = document
      .querySelector("[data-demo-badge]")
      ?.getBoundingClientRect();
    if (!area) return ["no badge"];
    const controls = document.querySelectorAll(
      "a[href], button, input, select, textarea, [role='button'], [tabindex]:not([tabindex='-1'])",
    );
    return Array.from(controls)
      .filter((control) => {
        const box = control.getBoundingClientRect();
        const shown = box.width > 0 && box.height > 0;
        const apart =
          box.right <= area.left ||
          box.left >= area.right ||
          box.bottom <= area.top ||
          box.top >= area.bottom;
        return shown && !apart;
      })
      .map((control) => control.outerHTML.slice(0, 80));
  });

test("2.5 data layer: the Demo data badge shows on every page and covers no control", async ({
  page,
}) => {
  for (const width of BADGE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of BADGE_PAGES) {
      await page.goto(path);
      const badge = page.getByRole("complementary", { name: "Demo data" });
      await expect(badge).toBeVisible();
      await expect(badge).toHaveCSS("position", "fixed");
      expect(await controlsUnderBadge(page), `${path} at ${width}`).toEqual([]);
    }
  }
});

for (const theme of ["dark", "light"]) {
  test(`2.5 data layer: the data page, its open toolbar and a toast pass axe in ${theme}`, async ({
    page,
  }) => {
    await openData(page, {}, theme);
    await expect(approvals(page, ", 3 waiting for you")).toBeVisible();
    await main(page).getByRole("button", { name: "Show a toast" }).click();
    const toast = page.getByRole("status").filter({ hasText: "sample toast" });
    await expect(toast.first()).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .withTags(TAGS)
      .analyze();
    const serious = violations
      .filter(({ impact }) => impact === "serious" || impact === "critical")
      .map(
        ({ id, nodes }) =>
          `${id}: ${nodes.map((node) => node.target.join(" ")).join(" | ")}`,
      );
    expect(serious).toEqual([]);
  });
}
// Flow tests of batch 2.5's data page and toolbar: every state, a live refresh, the paused stream, hiding, the badge, axe in both themes.

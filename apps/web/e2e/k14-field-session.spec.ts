import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  heightFor,
  NORTH,
  type OpenOptions,
  seed,
  seriousViolations,
} from "./frame-kit";

const BASELINE = "019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e03";
const ROUTE = "019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e02";
const ARRIVING = "019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const page = (id: string, search = "") =>
  `/w/${NORTH}/field-sessions/${id}${search}`;
const OPEN: Choices = {
  release: "v1",
  rolePreset: "engineer",
  clock: "referenceMorning",
};

async function openFrame(
  view: Page,
  path: string,
  { width = 1440, choices = {}, theme = "dark" }: OpenOptions = {},
) {
  await view.setViewportSize({ width, height: heightFor(width) });
  await seed(view, choices, theme);
  await view.goto(path);
  await expect(view.getByRole("main")).toBeVisible();
}

async function noSideways(view: Page) {
  const over = await view.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

async function mapOrNotice(view: Page) {
  const zoom = view.getByRole("button", { name: "Zoom in" });
  const none = view.getByText(
    "This browser can't draw the map. The table shows every place.",
  );
  await expect(zoom.or(none)).toBeVisible();
}

test.describe("K14 · Field session", () => {
  test("K14 shows a session's places and results at 1440 and 390", async ({
    page: view,
  }) => {
    for (const width of [1440, 390]) {
      await openFrame(view, page(BASELINE), { width, choices: OPEN });
      await expect(
        view.getByRole("heading", {
          level: 1,
          name: "Site 0174 · Standard test",
        }),
      ).toBeVisible();
      await expect(view.getByText("Where it was measured")).toBeVisible();
      await mapOrNotice(view);
      await view.getByRole("button", { name: "Table" }).click();
      await expect(view).toHaveURL(/view=table/);
      const places = width >= 768 ? "table" : "list";
      await expect(
        view
          .getByRole(places, { name: "Places and radio readings" })
          .filter({ visible: true }),
      ).toBeVisible();
      await expect(view.getByText("Waiting for the window")).toBeVisible();
      await expect(view.getByText("About this session")).toBeVisible();
      await noSideways(view);
      await view.getByRole("button", { name: "Map" }).click();
      await expect(view).not.toHaveURL(/view=table/);
    }
  });

  test("K14 picks a point from the table", async ({ page: view }) => {
    await openFrame(view, page(BASELINE, "?view=table"), { choices: OPEN });
    const table = view.getByRole("table", {
      name: "Places and radio readings",
    });
    await table.getByRole("button", { name: "Point 2" }).click();
    await expect(view).toHaveURL(/point=/);
    await expect(table.getByRole("row").nth(2)).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("K14 shows a route session", async ({ page: view }) => {
    await openFrame(view, page(ROUTE, "?view=table"), { choices: OPEN });
    await expect(view.getByText("Showing 50 of 612 readings")).toBeVisible();
    await expect(
      view.getByText("This phone reports only the LTE anchor in NSA mode."),
    ).toBeVisible();
    await view.getByRole("button", { name: "Show more" }).click();
    await expect(view.getByText("Showing 100 of 612 readings")).toBeVisible();
    await expect(
      view.getByRole("table", { name: "Tests along the route" }),
    ).toBeVisible();
  });

  test("K14 shows a session still uploading", async ({ page: view }) => {
    await openFrame(view, page(ARRIVING), { choices: OPEN });
    await expect(
      view.getByText("This session is still uploading from the phone."),
    ).toBeVisible();
    await expect(view.getByText("Arriving").first()).toBeVisible();
  });

  test("K14 downloads the results once", async ({ page: view }) => {
    await openFrame(view, page(BASELINE), { choices: OPEN });
    const download = view.waitForEvent("download");
    await view.getByRole("button", { name: "Download the results" }).click();
    expect((await download).suggestedFilename()).toBe(
      "cellscribe-session-site-0174-2026-11-17.xlsx",
    );
  });

  test("K14 explains the disabled download", async ({ page: view }) => {
    await openFrame(view, page(BASELINE), {
      choices: { ...OPEN, rolePreset: "manager" },
    });
    const button = view.getByRole("button", { name: "Download the results" });
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await button.focus();
    await expect(button).toHaveAccessibleDescription(
      "Engineers download field results",
    );
  });

  test("K14 shows access denied for another engineer's session", async ({
    page: view,
  }) => {
    await openFrame(view, page(ROUTE), {
      choices: { ...OPEN, rolePreset: "field_engineer" },
    });
    await expect(view.getByText("You can't open this page")).toBeVisible();
  });

  test("K14 loads the map library on demand", async ({ page: view }) => {
    const names: string[] = [];
    view.on("response", (response) => names.push(response.url()));
    await openFrame(view, `/w/${NORTH}`, { choices: OPEN });
    expect(names.some((url) => /maplibre/i.test(url))).toBe(false);
  });

  test("K14 passes accessibility checks in both themes", async ({
    page: view,
  }) => {
    for (const [width, theme, search] of [
      [1440, "dark", ""],
      [390, "light", "?view=table"],
    ] as const) {
      await openFrame(view, page(BASELINE, search), {
        width,
        choices: OPEN,
        theme,
      });
      await expect(view.getByText("About this session")).toBeVisible();
      expect(await seriousViolations(view)).toEqual([]);
    }
  });

  test("K14 is not found with the flag off", async ({ page: view }) => {
    await openFrame(view, page(BASELINE), {
      choices: { ...OPEN, release: "mvp" },
    });
    await expect(
      view.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
// Browser tests of K14: places and results at 1440 and 390, a picked point, a route, uploading, the download, access, the flag off.

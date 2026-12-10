import { expect, type Page, test } from "@playwright/test";

import {
  type Choices,
  NORTH,
  openFrame,
  seriousViolations,
  WIDTHS,
} from "./frame-kit";

const DAILY = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const HELD = "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01";
const FAILED = "019a8d2c-3a4b-7c5d-9e6f-7a8b9c0d1e01";
const run = (id: string) => `/w/${NORTH}/email-agent/emails/${id}`;

const OPEN: Choices = {
  release: "v1",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

const waiting: Choices = {
  ...OPEN,
  variants: { session: "designedShell", emailAgent: "analysisHeld" },
};

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("F3 · Email run", () => {
  test("F3 approves and sends a waiting reply", async ({ page }) => {
    await openFrame(page, run(DAILY), { choices: waiting });
    await expect(page.getByText(/You are the named approver/)).toBeVisible();
    await page
      .getByRole("button", { name: /Approve and send the reply/ })
      .click();
    await expect(page.getByText(/Approved by you/).first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Approve and send the reply/ }),
    ).toHaveCount(0);
  });

  test("F3 runs an email again from the header", async ({ page }) => {
    await openFrame(page, run(FAILED), {
      choices: { ...OPEN, rolePreset: "workspace_admin" },
    });
    await expect(
      page.getByText(/Delivery failed after 3 tries/).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "Run again" }).click();
    await expect(page.getByRole("button", { name: "Run again" })).toHaveCount(
      0,
    );
    await expect(page.getByText("Attempt", { exact: true })).toBeVisible();
    await expect(
      page.getByText(/Run again from the start, attempt 2/),
    ).toBeVisible();
  });

  test("F3 opens the analysis and the data health", async ({ page }) => {
    await openFrame(page, run(DAILY), { choices: OPEN });
    await page.getByRole("link", { name: /Open the analysis/ }).click();
    await expect(page).toHaveURL(/\/analyses\//);
    await page.goBack();
    await page
      .getByRole("link", { name: /Data health 91 of 100/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/analyses\/loads\//);
  });

  test("F3 at the test widths", async ({ page }) => {
    for (const width of WIDTHS) {
      await openFrame(page, run(DAILY), { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { name: "Gate checks" }),
      ).toBeVisible();
      await noSideways(page);
      if (width <= 390) {
        await expect(page.getByRole("table")).toBeHidden();
      }
    }
  });

  for (const theme of ["dark", "light"]) {
    test(`F3 passes accessibility checks in both themes: ${theme}`, async ({
      page,
    }) => {
      for (const [id, choices] of [
        [DAILY, OPEN],
        [DAILY, waiting],
        [HELD, OPEN],
        [FAILED, OPEN],
      ] as const) {
        await openFrame(page, run(id), { theme, choices });
        await expect(
          page.getByRole("heading", { name: "Gate checks" }),
        ).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      }
    });
  }
});
// F3's flow, width and accessibility tests (F3 §13): approve and send, run again, the links out, the six widths and both themes.

import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame } from "./frame-kit";

const WORKLOAD = `/w/${NORTH}/manager/workload`;
const OPEN: Choices = { release: "v1", clock: "referenceMorning" };
const REASSIGNS: Choices = {
  ...OPEN,
  variants: { managerPages: "workloadManagerReassigns" },
};

async function noSideways(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test.describe("H2 · Team workload", () => {
  test("H2 shows the workload at 1440 and 390", async ({ page }) => {
    for (const width of [1440, 390]) {
      await openFrame(page, WORKLOAD, { width, choices: OPEN });
      await expect(
        page.getByRole("heading", { level: 1, name: "Team workload" }),
      ).toBeVisible();
      await expect(
        page.getByText("Wednesday 18 Nov 2026 · North region"),
      ).toBeVisible();
      await expect(
        page.getByRole("article", { name: /Open issues/ }),
      ).toContainText("18 not assigned");
      await expect(
        page.getByRole("article", { name: /Approval turnaround/ }),
      ).toContainText("45 min");
      await expect(
        page.getByText("Waiting times to 08:40 · Asia/Riyadh"),
      ).toBeVisible();
      await expect(page.getByText("View only.")).toBeVisible();
      if (width === 1440) {
        await expect(page.getByRole("table")).toBeVisible();
      } else {
        await expect(page.getByRole("table")).toHaveCount(0);
        await expect(
          page.getByRole("list", { name: "People list" }),
        ).toBeVisible();
      }
      await noSideways(page);
    }
  });

  test("H2 opens a queue and reassigns an issue at 1440", async ({ page }) => {
    await openFrame(page, WORKLOAD, { choices: REASSIGNS });
    await page
      .getByRole("button", { name: "Omer Farooq", exact: true })
      .click();
    const queue = page.getByRole("region", {
      name: "Open issues for Omer Farooq",
    });
    await expect(queue).toContainText("Open issues · Omer Farooq · 6");
    await queue.getByRole("button", { name: "Reassign NR_0412_2" }).click();
    await page.getByRole("menuitem", { name: "Sara Nasser" }).click();
    await expect(
      page.getByText("Reassigned NR_0412_2 to Sara Nasser", { exact: true }),
    ).toBeVisible();
    await expect(queue).toContainText("Open issues · Omer Farooq · 5");
    await expect(page.getByRole("link", { name: "NR_0412_2" })).toHaveCount(0);
  });

  test("H2 opens a queue and reassigns on a phone", async ({ page }) => {
    await openFrame(page, WORKLOAD, { width: 390, choices: REASSIGNS });
    await page
      .getByRole("button", { name: "Bilal Ahmed", exact: true })
      .click();
    const queue = page.getByRole("region", {
      name: "Open issues for Bilal Ahmed",
    });
    await expect(queue).toContainText("NR_0640_1");
    await queue.getByRole("button", { name: "Reassign NR_0640_1" }).click();
    await page.getByRole("menuitem", { name: "Omer Farooq" }).click();
    await expect(
      page.getByText("Reassigned NR_0640_1 to Omer Farooq", { exact: true }),
    ).toBeVisible();
    await noSideways(page);
  });

  test("H2 keeps the sort and the open queue in the address", async ({
    page,
  }) => {
    await openFrame(page, `${WORKLOAD}?sort=-open_issues`, { choices: OPEN });
    await expect(page.getByRole("combobox", { name: "Sort by" })).toContainText(
      "Open issues, most first",
    );
    await page
      .getByRole("button", { name: "Sara Nasser", exact: true })
      .click();
    await expect(page).toHaveURL(/person=/);
    await expect(
      page.getByRole("region", { name: "Open issues for Sara Nasser" }),
    ).toBeVisible();
  });

  test("H2 shows partial data", async ({ page }) => {
    await openFrame(page, WORKLOAD, {
      choices: { ...OPEN, overrides: { managerPages: "partial" } },
    });
    await expect(page.getByText("Partial data.")).toBeVisible();
  });

  test("H2 shows its empty state", async ({ page }) => {
    await openFrame(page, WORKLOAD, {
      choices: { ...OPEN, overrides: { managerPages: "empty" } },
    });
    await expect(page.getByText("No open work")).toBeVisible();
  });

  test("H2 is not found with the flag off", async ({ page }) => {
    await openFrame(page, WORKLOAD, { choices: { ...OPEN, release: "mvp" } });
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});
// Browser tests of H2: 1440 and 390, a queue and a reassign on both, the address, the data states and the flag off.

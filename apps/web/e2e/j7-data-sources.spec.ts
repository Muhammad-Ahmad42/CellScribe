import { expect, type Page, test } from "@playwright/test";

import { type Choices, NORTH, openFrame, seriousViolations } from "./frame-kit";

const PATH = `/w/${NORTH}/settings/data-sources`;
const ADDRESS = "kpi-reports@mail.cellscribe.example";
const ADMIN: Choices = { rolePreset: "workspace_admin", release: "mvp" };

const mailbox = (page: Page) => page.getByRole("article", { name: ADDRESS });

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

async function open(
  page: Page,
  width: number,
  choices: Choices = {},
  theme = "dark",
) {
  await openFrame(page, PATH, {
    width,
    theme,
    choices: { ...ADMIN, ...choices },
  });
  await expect(
    page.getByRole("heading", { level: 1, name: "Data sources" }),
  ).toBeVisible();
  await expect(mailbox(page)).toBeVisible();
}

for (const width of [1440, 390]) {
  test.describe(`J7 at ${width}`, () => {
    test(`J7 shows the sources and pauses the mailbox at ${width}`, async ({
      page,
    }) => {
      await open(page, width);
      await expect(mailbox(page).getByText("Receiving")).toBeVisible();
      await expect(
        page
          .getByRole("region", { name: "Sites and cells" })
          .getByRole("button", { name: "Choose a file" }),
      ).toBeVisible();
      await mailbox(page).getByRole("button", { name: "Pause" }).click();
      await expect(page.getByText("Mailbox paused").first()).toBeVisible();
      await expect(
        mailbox(page).getByRole("button", { name: "Resume" }),
      ).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: test.info().outputPath(`j7-${width}.png`),
        fullPage: true,
      });
    });

    for (const theme of ["dark", "light"]) {
      test(`J7 passes accessibility checks in ${theme} at ${width}`, async ({
        page,
      }) => {
        await open(page, width, {}, theme);
        await expect(
          page.getByText("318 sites · 956 cells · 6 groups"),
        ).toBeVisible();
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  });
}

test("J7 links to the allowlist and the mapping", async ({ page }) => {
  await open(page, 1440, { variants: { admin: "sourcesTestProblems" } });
  const mapping = mailbox(page).getByRole("link", {
    name: "Open file formats and mapping",
  });
  await expect(mapping).toHaveAttribute(
    "href",
    new RegExp(`/w/${NORTH}/settings/file-formats\\?source=`),
  );
  const allowlist = mailbox(page).getByRole("link", {
    name: "Open the allowlist",
  });
  await expect(allowlist).toHaveAttribute(
    "href",
    `/w/${NORTH}/settings/email-agent?tab=senders`,
  );
  await allowlist.click();
  await expect(page).toHaveURL(
    new RegExp("/settings/email-agent\\?tab=senders"),
  );
});
// J7's flow in the browser at 1440 and 390: the cards, a pause with its toast, axe in both themes, and the allowlist and mapping links.

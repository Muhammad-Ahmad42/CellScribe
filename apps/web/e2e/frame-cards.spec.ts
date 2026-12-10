import { expect, type Locator, test } from "@playwright/test";

import { ANALYSES, NORTH, openFrame } from "./frame-kit";

const CARD_WIDTH = 420;
const ACCOUNT = "/account/profile";

const PAGES = [
  ["A8 in the frame", ANALYSES, "You can't open this page", "care_agent"],
  ["A9 in the frame", `/w/${NORTH}/no-such-page`, "Page not found", "manager"],
  ["A9 at the root", "/no-such-address", "Page not found", "manager"],
] as const;

async function cardOf(heading: Locator) {
  return heading.locator(
    "xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' max-w-sign-in-card ')][1]",
  );
}

for (const [name, path, title, rolePreset] of PAGES) {
  test(`${name}: the card is 420 wide at 1440 and its focused heading shows no ring`, async ({
    page,
  }) => {
    await openFrame(page, path, { choices: { rolePreset } });
    const heading = page.getByRole("heading", { level: 1, name: title });
    await expect(heading).toBeFocused();
    await expect(heading).toHaveCSS("outline-style", "none");
    const box = await (await cardOf(heading)).boundingBox();
    expect(box?.width).toBe(CARD_WIDTH);
  });
}

test("A9 at the root shows A1's footer with the public settings' links", async ({
  page,
}) => {
  await openFrame(page, "/no-such-address");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText(
    "Invitation only: ask your workspace admin for access",
  );
  await expect(
    footer.getByRole("link", { name: "Service status" }),
  ).toHaveAttribute("href", "https://status.cellscribe.example/");
  await expect(footer.getByRole("link", { name: "Privacy" })).toHaveAttribute(
    "href",
    "https://cellscribe.example/privacy",
  );
});

test("A9 at the root hides a footer link whose address is not set", async ({
  page,
}) => {
  await openFrame(page, "/no-such-address", {
    choices: { variants: { session: "noSupport" } },
  });
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Privacy" })).toBeVisible();
  await expect(
    footer.getByRole("link", { name: "Service status" }),
  ).toHaveCount(0);
});

for (const theme of ["dark", "light"] as const) {
  test(`C1 settings column sits on the card panel at 1440 in ${theme}`, async ({
    page,
  }) => {
    await openFrame(page, ACCOUNT, { theme });
    const menu = page.getByRole("navigation", { name: "Settings" });
    const box = await menu.boundingBox();
    expect(box?.width).toBe(240);
    await expect(menu).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(menu).toHaveCSS("border-top-style", "solid");
    const blur = theme === "dark" ? /blur/ : /^none$/;
    await expect(menu).toHaveCSS("backdrop-filter", blur);
  });
}

test("C1 settings disclosure turns its chevron when open, below 1024", async ({
  page,
}) => {
  await openFrame(page, ACCOUNT, { width: 768 });
  const toggle = page.getByRole("button", { name: /Profile/ });
  const chevron = toggle.locator("svg.lucide-chevron-down");
  await expect(chevron).toHaveCSS("rotate", "none");
  await toggle.click();
  await expect(chevron).toHaveCSS("rotate", "180deg");
  const menu = page.getByRole("navigation", { name: "Settings" });
  await expect(menu).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});
// A8 and A9 cards at 420 with a ringless focused heading, A9's root footer from the public settings, and the settings column's panel.

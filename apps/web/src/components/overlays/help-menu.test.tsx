import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NAV_ENTRY_LIST } from "@/config/navigation";
import { hrefFor } from "@/lib/navigation";
import {
  type Me,
  type PublicSettings,
  PublicSettingsProvider,
  SessionProvider,
  SessionScopeProvider,
} from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";
import {
  publicSettingsMvp,
  publicSettingsNoSupport,
} from "@/lib/session/mocks/public-settings.fixtures";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { HelpMenu } from "./help-menu";
import { helpMenuWords } from "./help-menu-words";
import { messagesOf } from "./message-test-kit";
import { renderOverlay } from "./overlay-test-kit";

const SUPPORT = "https://support.cellscribe.example/help";
const route = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

const shell = messagesOf("shell");
const helpOf = (id: string) => ({
  title: String(shell(`nav.${id}`)),
  text: String(shell(`help.${id}`)),
});
const words = {
  ...helpMenuWords(shell),
  pages: {
    "approvals.queue": helpOf("approvals.queue"),
    "organisation.workspaces": helpOf("organisation.workspaces"),
  },
};
const OTHER_ORGANISATION = "019a6e81-0000-7000-8000-000000000001";
const admin = buildMe({
  preset: "workspace_admin",
  workspaceId: NORTH.id,
  release: "v1",
});
function renderHelp(me: Me, settings: PublicSettings = publicSettingsMvp) {
  const scope = me.workspaces.length
    ? { workspaceId: NORTH.id }
    : { organisationId: ORGANISATION.id };
  const service = { getPublicSettings: async () => settings };
  renderOverlay(
    <SessionProvider service={fakeSession(me).service}>
      <PublicSettingsProvider service={service}>
        <SessionScopeProvider scope={scope}>
          <HelpMenu words={words} />
        </SessionScopeProvider>
      </PublicSettingsProvider>
    </SessionProvider>,
  );
}

async function openHelp() {
  const user = userEvent.setup();
  const trigger = await screen.findByRole("button", { name: "Help" });
  await user.click(trigger);
  return {
    user,
    trigger,
    panel: await screen.findByRole("dialog", { name: "Help" }),
  };
}

beforeEach(() => {
  route.pathname = hrefFor("approvals.queue", { workspaceId: NORTH.id });
});

describe("O4 · help and support", () => {
  it("O4 shows the help of the current page", async () => {
    renderHelp(meFixtures.twoWorkspaces);
    const { trigger, panel } = await openHelp();
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    const page = await within(panel).findByRole("region", {
      name: "Approvals",
    });
    expect(page).toHaveTextContent("Approve or reject what waits for you.");
    expect(
      within(panel).getByText(
        "Ask your workspace admin first. They can give CellScribe support read-only access for a limited time.",
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("link", { name: /Service health/ }),
    ).toBeNull();
  });

  it("O4 shows support only where a page has no help", async () => {
    route.pathname = "/w/not-a-page/anywhere/else";
    renderHelp(meFixtures.twoWorkspaces);
    const { panel } = await openHelp();
    expect(
      within(panel)
        .getAllByRole("region")
        .map((r) => r.getAttribute("aria-labelledby")),
    ).toHaveLength(1);
    expect(
      within(panel).getByRole("region", { name: "Support" }),
    ).toBeInTheDocument();
  });

  it("O4 links to service health for workspace admins", async () => {
    renderHelp(admin);
    const { panel } = await openHelp();
    expect(
      await within(panel).findByRole("link", {
        name: "Service health and support",
      }),
    ).toHaveAttribute(
      "href",
      hrefFor("settings.serviceHealth", { workspaceId: NORTH.id }),
    );
    expect(
      within(panel).getByText(
        "Give CellScribe support read-only access for a limited time, and check that mail, files and jobs are flowing.",
      ),
    ).toBeInTheDocument();
  });

  it("O4 shows the support links the deployment sets: a mailto contact, the status page in a new tab", async () => {
    renderHelp(meFixtures.twoWorkspaces);
    const { panel } = await openHelp();
    const contact = await within(panel).findByRole("link", {
      name: "Contact support",
    });
    expect(contact).toHaveAttribute("href", publicSettingsMvp.supportUrl);
    expect(contact).not.toHaveAttribute("target");
    expect(contact.querySelector("svg")).toHaveAttribute(
      "data-glyph",
      "arrow-square-out",
    );
    const status = within(panel).getByRole("link", {
      name: "Service status, opens in a new tab",
    });
    expect(status).toHaveAttribute("href", publicSettingsMvp.statusUrl);
    expect(status).toHaveAttribute("target", "_blank");
    expect(status).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("O4 opens an https contact in a new tab and says so", async () => {
    renderHelp(meFixtures.twoWorkspaces, {
      ...publicSettingsMvp,
      supportUrl: SUPPORT,
    });
    const { panel } = await openHelp();
    expect(
      await within(panel).findByRole("link", {
        name: "Contact support, opens in a new tab",
      }),
    ).toHaveAttribute("target", "_blank");
  });

  it("O4 hides the links the deployment does not set", async () => {
    renderHelp(meFixtures.twoWorkspaces, publicSettingsNoSupport);
    const { panel } = await openHelp();
    await waitFor(() => expect(within(panel).queryByRole("link")).toBeNull());
    expect(
      within(panel).getByRole("region", { name: "Support" }),
    ).toHaveTextContent("Ask your workspace admin first.");
  });

  it("O4 shows support without a workspace", async () => {
    route.pathname = hrefFor("organisation.workspaces", {
      organisationId: ORGANISATION.id,
    });
    renderHelp(meFixtures.orgAdminNoMembership);
    const { panel } = await openHelp();
    expect(
      await within(panel).findByText(
        "Support access is given in each workspace, from its Service health page.",
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("link", { name: /Service health/ }),
    ).toBeNull();
  });

  it("O4 checks an organisation page in that organisation, not in the frame's workspace", async () => {
    route.pathname = hrefFor("organisation.workspaces", {
      organisationId: ORGANISATION.id,
    });
    renderHelp(meFixtures.orgAdmin);
    const { panel } = await openHelp();
    expect(
      within(panel).getByRole("region", { name: "Workspaces" }),
    ).toBeInTheDocument();
  });

  it("O4 shows no page help for another organisation's page", async () => {
    route.pathname = hrefFor("organisation.workspaces", {
      organisationId: OTHER_ORGANISATION,
    });
    renderHelp(meFixtures.orgAdmin);
    const { panel } = await openHelp();
    expect(within(panel).getAllByRole("region")).toHaveLength(1);
    expect(
      within(panel).getByRole("region", { name: "Support" }),
    ).toBeInTheDocument();
  });

  it("O4 works from the keyboard", async () => {
    renderHelp(meFixtures.twoWorkspaces);
    const { user, trigger, panel } = await openHelp();
    const heading = within(panel).getByRole("heading", {
      level: 2,
      name: "Help",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    await within(panel).findByRole("link", { name: /Contact support/ });
    await user.tab();
    expect(
      within(panel).getByRole("link", { name: /Contact support/ }),
    ).toHaveFocus();
    await user.tab();
    expect(
      within(panel).getByRole("link", { name: /Service status/ }),
    ).toHaveFocus();
    await user.tab();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "Help" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("O4 has a help text for every page in the frame", () => {
    const missing = NAV_ENTRY_LIST.filter(
      ({ scope }) => scope !== "public" && scope !== "setup",
    ).filter(({ id }) => typeof shell(`help.${id}`) !== "string");
    expect(missing.map(({ id }) => id)).toEqual([]);
  });
});
// Tests O4: the page's help in its own scope, no help, J21 for admins, the public settings' links, no workspace, the keyboard, every text.

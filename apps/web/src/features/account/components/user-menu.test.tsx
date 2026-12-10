import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LAST_WORKSPACE_COOKIE } from "@/lib/navigation";
import { replaceDocument } from "@/lib/navigation/full-load";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";
import { deferred } from "@/lib/session/mocks/session-test-kit";

import {
  renderInAccountFrame,
  testUserMenuWords,
  type AccountFrame,
} from "../mocks/account-test-kit";
import { UserMenu } from "./user-menu";

const route = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock(import("@/lib/theme/use-appearance"), async () => {
  const { useState } = await import("react");
  return {
    useAppearance: () => {
      const [mode, setMode] = useState<"dark" | "light">("dark");
      const [solid, setSolid] = useState(false);
      return { mode, solid, setMode, setSolid };
    },
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: route.replace }),
}));

vi.mock(import("@/lib/navigation/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  replaceDocument: vi.fn(),
}));

function renderUserMenu(frame?: AccountFrame) {
  return renderInAccountFrame(<UserMenu words={testUserMenuWords} />, frame);
}

async function openUserMenu() {
  const user = userEvent.setup();
  const trigger = await screen.findByRole("button", { name: "Your account" });
  await user.click(trigger);
  const menu = await screen.findByRole("menu", { name: "Your account" });
  return { user, trigger, menu };
}

beforeEach(() => {
  route.replace.mockClear();
  vi.mocked(replaceDocument).mockClear();
});
afterEach(() => {
  document.cookie = `${LAST_WORKSPACE_COOKIE}=; Path=/; Max-Age=0`;
});

describe("O2 · user menu", () => {
  it("O2 shows the name and the role in this workspace", async () => {
    renderUserMenu();
    const { trigger, menu } = await openUserMenu();
    expect(trigger).toHaveTextContent("MA");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(within(menu).getByText("Muhammad Aziz")).toBeInTheDocument();
    expect(
      within(menu).getByText("Manager · North region"),
    ).toBeInTheDocument();
    expect(menu).toHaveAccessibleDescription(
      "Muhammad Aziz Manager · North region",
    );
    expect(menu).toHaveClass("w-menu-account");
    expect(
      within(menu).getByRole("menuitem", { name: "Profile" }),
    ).toHaveAttribute("href", "/account/profile");
    expect(
      within(menu).getByRole("menuitem", { name: "Notification preferences" }),
    ).toHaveAttribute(
      "href",
      `/account/notification-preferences?workspace=${NORTH.id}`,
    );
  });

  it("O2 names the last workspace on an account page", async () => {
    document.cookie = `${LAST_WORKSPACE_COOKIE}=${SOUTH.id}; Path=/`;
    renderUserMenu({ scope: null });
    const { menu } = await openUserMenu();
    expect(within(menu).getByText("Viewer · South region")).toBeInTheDocument();
  });

  it("O2 shows an organisation admin with no workspace", async () => {
    renderUserMenu({ me: meFixtures.orgAdminNoMembership, scope: null });
    const { menu } = await openUserMenu();
    expect(within(menu).getByText("Layla Haddad")).toBeInTheDocument();
    expect(
      within(menu).getByText("Organisation admin · Sample Telecom"),
    ).toBeInTheDocument();
  });

  it("O2 shows the role as display text", async () => {
    const me = meFixtures.twoWorkspaces;
    const odd = {
      ...me,
      workspaces: me.workspaces.map((each) => ({
        ...each,
        role: "Night shift lead",
      })),
    };
    renderUserMenu({ me: odd });
    const { menu } = await openUserMenu();
    expect(
      within(menu).getByText("Night shift lead · North region"),
    ).toBeInTheDocument();
  });

  it("O2 works from the keyboard and keeps the menu open for the appearance", async () => {
    const user = userEvent.setup();
    renderUserMenu();
    const trigger = await screen.findByRole("button", { name: "Your account" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    const profile = await screen.findByRole("menuitem", { name: "Profile" });
    await waitFor(() => expect(profile).toHaveFocus());
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const light = screen.getByRole("menuitemradio", { name: "Light" });
    expect(light).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(light).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("group", { name: "Theme" })).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const solid = screen.getByRole("menuitemcheckbox", {
      name: "Solid surfaces",
    });
    expect(solid).toHaveFocus();
    await user.keyboard(" ");
    expect(solid).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("O2 signs out and leads to A1", async () => {
    const fake = renderUserMenu();
    const pending = deferred<void>();
    fake.service.signOut.mockReturnValue(pending.promise);
    const { user, trigger, menu } = await openUserMenu();
    await user.click(within(menu).getByRole("menuitem", { name: "Sign out" }));
    expect(trigger).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Signing you out")).toBeInTheDocument();
    pending.resolve();
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith("/sign-in"),
    );
    expect(route.replace).not.toHaveBeenCalled();
  });

  it("O2 reports a failed sign-out", async () => {
    const fake = renderUserMenu();
    fake.service.signOut.mockRejectedValue({
      kind: "unavailable",
      status: 503,
    });
    const { user, trigger, menu } = await openUserMenu();
    await user.click(within(menu).getByRole("menuitem", { name: "Sign out" }));
    expect(
      await screen.findByText("Couldn't sign you out. Try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(trigger).not.toHaveAttribute("aria-busy");
    expect(replaceDocument).not.toHaveBeenCalled();
  });
});
// Tests O2: the head in this and the last workspace, an admin with no workspace, role text, the keyboard order, sign-out and its failure.

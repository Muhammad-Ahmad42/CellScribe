import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { LAST_WORKSPACE_COOKIE } from "@/lib/navigation";
import { emitMockEvent } from "@/lib/realtime/mocks";
import { NORTH, ORGANISATION, SOUTH } from "@/lib/session/mocks/mock-directory";

import { openWorkspace } from "../lib/full-load";
import {
  meVariants,
  renderSwitcher,
  triggers,
} from "../mocks/switcher-test-kit";

vi.mock(import("../lib/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  openWorkspace: vi.fn(),
}));

const NORTH_NAME = "North region, switch workspace";

beforeAll(async () => {
  await preloadTooltip();
});
beforeEach(() => vi.mocked(openWorkspace).mockClear());
afterEach(() => {
  document.cookie = `${LAST_WORKSPACE_COOKIE}=; Path=/; Max-Age=0`;
});

describe("O1 · workspace switcher", () => {
  it("O1 lists the workspaces with the current one checked", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.two);
    const { button } = await triggers(NORTH_NAME);
    expect(button).toHaveAttribute("aria-haspopup", "menu");
    await user.click(button);
    const menu = await screen.findByRole("menu", { name: "Workspaces" });
    const items = within(menu).getAllByRole("menuitemradio");
    expect(items.map((item) => item.getAttribute("aria-label"))).toEqual([
      "North region, Manager",
      "South region, Viewer",
    ]);
    expect(items[0]).toHaveAttribute("aria-checked", "true");
    expect(items[1]).toHaveAttribute("aria-checked", "false");
    expect(
      within(menu).getByText("· Manager", { exact: false }),
    ).toBeInTheDocument();
    const all = within(menu).getByRole("menuitem", { name: "All workspaces" });
    expect(all).toHaveAttribute("href", "/workspaces");
    expect(
      within(menu).getByText(
        "Switching reloads the page; nothing carries over.",
      ),
    ).toBeInTheDocument();
  });

  it("O1 still opens with one workspace", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.one);
    await user.click((await triggers(NORTH_NAME)).button);
    const menu = await screen.findByRole("menu", { name: "Workspaces" });
    expect(within(menu).getAllByRole("menuitemradio")).toHaveLength(1);
  });

  it("O1 works from the keyboard", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.two);
    const { button } = await triggers(NORTH_NAME);
    button.focus();
    await user.keyboard("{ArrowDown}");
    const north = await screen.findByRole("menuitemradio", {
      name: "North region, Manager",
    });
    await waitFor(() => expect(north).toHaveFocus());
    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("menuitemradio", { name: "South region, Viewer" }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    const again = await screen.findByRole("menuitemradio", {
      name: "North region, Manager",
    });
    await waitFor(() => expect(again).toHaveFocus());
    await user.keyboard("{ArrowDown}{Enter}");
    expect(openWorkspace).toHaveBeenCalledWith(SOUTH.id, `/w/${SOUTH.id}`);
  });

  it("O1 handles the current workspace", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.two);
    await user.click((await triggers(NORTH_NAME)).button);
    await user.click(
      await screen.findByRole("menuitemradio", {
        name: "North region, Manager",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(openWorkspace).not.toHaveBeenCalled();
  });

  it("O1 opens the current workspace from an account page, the cookie naming it", async () => {
    document.cookie = `${LAST_WORKSPACE_COOKIE}=${SOUTH.id}; Path=/`;
    const user = userEvent.setup();
    renderSwitcher(meVariants.two, null);
    const { button } = await triggers("South region, switch workspace");
    await user.click(button);
    await user.click(
      await screen.findByRole("menuitemradio", {
        name: "South region, Viewer",
      }),
    );
    expect(openWorkspace).toHaveBeenCalledWith(SOUTH.id, `/w/${SOUTH.id}`);
  });

  it("O1 finds a workspace in a long list", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.many);
    await user.click((await triggers(NORTH_NAME)).button);
    const search = await screen.findByRole("combobox", {
      name: "Find a workspace",
    });
    expect(search).toHaveAttribute("placeholder", "Find a workspace");
    await waitFor(() => expect(search).toHaveFocus());
    expect(screen.getAllByRole("option")).toHaveLength(25);
    await user.type(search, "medina");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Médina east · Manager",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("1 workspace shown");
    await user.clear(search);
    await user.type(search, "zz");
    expect(screen.queryByRole("option")).toBeNull();
    expect(screen.getByText('No workspace matches "zz".')).toBeInTheDocument();
    expect(search).toHaveValue("zz");
  });

  it("O1 shows the empty form without a membership", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.adminNoMembership, {
      organisationId: ORGANISATION.id,
    });
    const { button, mark } = await triggers("Sample Telecom, switch workspace");
    expect(mark).toHaveTextContent("S");
    await user.click(button);
    const menu = await screen.findByRole("menu", { name: "Workspaces" });
    expect(
      within(menu).getByText("You're not in a workspace yet"),
    ).toBeInTheDocument();
    expect(
      within(menu).getByText(
        "You can see your organisation's workspaces and add yourself to one.",
      ),
    ).toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "Manage workspaces" }),
    ).toHaveAttribute("href", `/org/${ORGANISATION.id}/workspaces`);
  });

  it("O1 shows the ask-your-admin form to a person who is not an admin", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.noMembership, null);
    await user.click(
      (await triggers("Sample Telecom, switch workspace")).button,
    );
    const menu = await screen.findByRole("menu", { name: "Workspaces" });
    expect(
      within(menu).getByText("Ask your admin to add you to one."),
    ).toBeInTheDocument();
    expect(within(menu).queryByRole("menuitem")).toBeNull();
  });

  it("O1 opens as a sheet on phones", async () => {
    const user = userEvent.setup();
    renderSwitcher(meVariants.two);
    const { mark } = await triggers(NORTH_NAME);
    expect(mark).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(mark);
    const sheet = await screen.findByRole("dialog", {
      name: "Switch workspace",
    });
    const rows = within(sheet).getAllByRole("button", { name: /region/ });
    expect(rows[0]).toHaveTextContent("North region Manager");
    expect(rows[0]).toHaveAttribute("aria-current", "true");
    await waitFor(() => expect(rows[0]).toHaveFocus());
    await user.click(rows[1]!);
    expect(openWorkspace).toHaveBeenCalledWith(SOUTH.id, `/w/${SOUTH.id}`);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("O1 follows a membership change", async () => {
    const user = userEvent.setup();
    const fake = renderSwitcher(meVariants.two);
    await user.click((await triggers(NORTH_NAME)).button);
    await screen.findByRole("menu");
    fake.service.getMe.mockResolvedValue({
      me: meVariants.one,
      expiresAt: Date.now() + 60_000,
      limitAt: Date.now() + 120_000,
    });
    act(() => emitMockEvent("membershipChanged"));
    await waitFor(() =>
      expect(screen.getAllByRole("menuitemradio")).toHaveLength(1),
    );
    expect(NORTH.id).toBeTruthy();
  });
});
// Tests O1: the list, one workspace, keyboard, the current workspace, search, the empty forms, the sheet and a live change.

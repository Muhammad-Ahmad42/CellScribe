import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  renderAccess,
  setAccessControls,
} from "../mocks/workspace-access-test-kit";
import { membershipsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/memberships",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const ALL = "Roles in Sample Telecom's workspaces";
const table = () => screen.findByRole("table", { name: ALL }, WAIT);
const toasts = () => screen.getByRole("region", { name: /Messages/ });

async function choose(label: string, option: string) {
  const user = userEvent.setup();
  const form = screen.getByRole("form", { name: "Add a person" });
  await user.click(within(form).getByRole("combobox", { name: label }));
  await user.click(await screen.findByRole("option", { name: option }));
}

async function fillAdd() {
  const user = userEvent.setup();
  await table();
  await user.click(screen.getByRole("button", { name: "Add a person" }));
  await choose("Workspace", "South region");
  await choose("Person", "Layla Haddad");
  await choose("Role", "Viewer");
  await user.click(screen.getByRole("button", { name: "Add to workspace" }));
}

describe("I2 · Workspace access writes", () => {
  beforeEach(() => setAccessControls());

  it("I2 adds a person to a workspace", async () => {
    renderAccess();
    await fillAdd();
    const added = "Layla Haddad added to South region as Viewer";
    expect(
      await within(toasts()).findByText(added, {}, WAIT),
    ).toBeInTheDocument();
    expect(within(await table()).getAllByRole("row")).toHaveLength(7);
  });

  it("I2 keeps the choices when the person already has a role", async () => {
    setAccessControls({ variants: { workspaces: "accessAddExists" } });
    renderAccess();
    await fillAdd();
    expect(
      await screen.findByText(
        "Layla Haddad already has a role in South region. Change it in the list instead.",
        {},
        WAIT,
      ),
    ).toBeVisible();
    expect(screen.getByRole("form", { name: "Add a person" })).toBeVisible();
  });

  it("I2 removes access after confirming", async () => {
    const end = vi.spyOn(membershipsService, "end");
    const user = userEvent.setup();
    renderAccess();
    const frame = within(await table());
    const name = "Remove access for Bilal Ahmed from North region";
    await user.click(frame.getByRole("button", { name }));
    const dialog = await screen.findByRole("alertdialog", {}, WAIT);
    expect(dialog).toHaveTextContent("Remove Bilal Ahmed from North region?");
    await user.click(
      within(dialog).getByRole("button", { name: "Keep access" }),
    );
    expect(end).not.toHaveBeenCalled();
    await user.click(frame.getByRole("button", { name }));
    const again = await screen.findByRole("alertdialog", {}, WAIT);
    await user.click(
      within(again).getByRole("button", { name: "Remove access" }),
    );
    expect(
      await within(toasts()).findByText(
        "Access removed · Bilal Ahmed from North region",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(end).toHaveBeenCalledTimes(1);
    end.mockRestore();
  });

  it("I2 warns before you remove your own access", async () => {
    const user = userEvent.setup();
    const { session } = renderAccess();
    const frame = within(await table());
    const before = session.service.getMe.mock.calls.length;
    await user.click(
      frame.getByRole("button", {
        name: "Remove access for Layla Haddad from North region",
      }),
    );
    const dialog = await screen.findByRole("alertdialog", {}, WAIT);
    expect(dialog).toHaveTextContent(
      "You lose access to North region at once.",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Remove access" }),
    );
    await vi.waitFor(
      () =>
        expect(session.service.getMe.mock.calls.length).toBeGreaterThan(before),
      WAIT,
    );
  });

  it("I2 shows its states", async () => {
    setAccessControls({ scenario: "empty" });
    const first = renderAccess();
    expect(
      await screen.findByText("No one has access yet", {}, WAIT),
    ).toBeVisible();
    first.unmount();
    setAccessControls({ scenario: "empty" });
    const filtered = renderAccess({ search: `?workspace=${SOUTH.id}` });
    expect(
      await screen.findByText("No one has access to South region", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Show all workspaces" }),
    ).toBeVisible();
    filtered.unmount();
    setAccessControls({ scenario: "error" });
    const failed = renderAccess();
    expect(
      await screen.findByText("Couldn't load workspace access", {}, WAIT),
    ).toBeVisible();
    failed.unmount();
    setAccessControls({ scenario: "no_permission" });
    renderAccess();
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });
});
// I2's writes and states (I2 §13: 3, 6, 8, 9): add with its 409, removal behind O13, one's own access, and the page's states.

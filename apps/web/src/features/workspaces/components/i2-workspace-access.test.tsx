import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  renderAccess,
  setAccessControls,
} from "../mocks/workspace-access-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/memberships",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const ALL = "Roles in Sample Telecom's workspaces";
const table = (name = ALL) => screen.findByRole("table", { name }, WAIT);
const rowsOf = async (name = ALL) =>
  within(await table(name))
    .getAllByRole("row")
    .slice(1);

describe("I2 · Workspace access", () => {
  beforeEach(() => setAccessControls());

  it("I2 lists who holds which role in each workspace", async () => {
    renderAccess();
    const rows = await rowsOf();
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent("Bilal Ahmed");
    expect(rows[0]).toHaveTextContent("bilal.ahmed@example.com");
    expect(rows[0]).toHaveTextContent("North region");
    expect(rows[0]).toHaveTextContent("Manager");
    expect(rows[0]).toHaveTextContent("18 Nov 2026");
    expect(rows[1]).toHaveTextContent("Layla Haddad · you");
    expect(rows[4]).toHaveTextContent("South region");
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
    expect(
      screen.getByText(
        "Who holds which role in each workspace of Sample Telecom.",
      ),
    ).toBeVisible();
  });

  it("I2 keeps the workspace filter in the URL", async () => {
    const view = renderAccess({ search: `?workspace=${SOUTH.id}` });
    expect(await rowsOf("Roles in South region")).toHaveLength(2);
    view.unmount();
    setAccessControls();
    renderAccess({ search: "?workspace=019a6f99-0000-7000-8000-000000000000" });
    expect(await rowsOf()).toHaveLength(5);
  });

  it("I2 offers the roles the API lists", async () => {
    setAccessControls({ variants: { workspaces: "accessFieldOn" } });
    const user = userEvent.setup();
    renderAccess();
    const frame = within(await table());
    await user.click(
      frame.getByRole("button", {
        name: "Change role for Bilal Ahmed in North region",
      }),
    );
    await user.click(
      frame.getByRole("combobox", {
        name: "Role for Bilal Ahmed in North region",
      }),
    );
    const names = (await screen.findAllByRole("option")).map(
      (option) => option.textContent,
    );
    expect(names).toEqual([
      "Workspace admin",
      "Manager",
      "Reviewer",
      "Engineer",
      "Field engineer",
      "Care agent",
      "Viewer",
    ]);
  });

  it("I2 changes a role and handles a conflict", async () => {
    const user = userEvent.setup();
    renderAccess();
    const frame = within(await table());
    const change = "Change role for Bilal Ahmed in North region";
    await user.click(frame.getByRole("button", { name: change }));
    await user.click(frame.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Reviewer" }));
    await user.click(frame.getByRole("button", { name: "Save role" }));
    expect(
      await screen.findByText(
        "Bilal Ahmed is now Reviewer in North region",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    setAccessControls({ variants: { workspaces: "accessRoleChanged" } });
    const again = within(await table());
    await user.click(
      again.getAllByRole("button", {
        name: /^Change role for Muhammad Aziz/,
      })[0]!,
    );
    await user.click(again.getByRole("button", { name: "Save role" }));
    expect(
      await screen.findByText(
        "This access changed since you opened the page.",
        {},
        WAIT,
      ),
    ).toBeVisible();
  });

  it("I2 keeps a workspace's last admin", async () => {
    const reason =
      "Every workspace keeps a workspace admin. Make someone else its admin first.";
    const user = userEvent.setup();
    renderAccess();
    const frame = within(await table());
    const remove = frame.getByRole("button", {
      name: "Remove access for Sami Rahman from South region",
    });
    expect(remove).toHaveAttribute("aria-disabled", "true");
    expect(remove).toHaveAccessibleDescription(reason);
    setAccessControls({ variants: { workspaces: "accessLastAdmin" } });
    await user.click(
      frame.getByRole("button", {
        name: "Change role for Bilal Ahmed in North region",
      }),
    );
    await user.click(frame.getByRole("button", { name: "Save role" }));
    const toasts = screen.getByRole("region", { name: /Messages/ });
    expect(
      await within(toasts).findByText(reason, {}, WAIT),
    ).toBeInTheDocument();
  });

  it("I2 shows roles as display text", async () => {
    setAccessControls({ variants: { workspaces: "accessUnknownRole" } });
    renderAccess();
    const rows = await rowsOf();
    expect(rows[2]).toHaveTextContent("Network auditor");
  });
});
// I2's list, filter, roles and role changes (I2 §13: 1, 2, 4, 5, 7, 10) on the mock memberships service.

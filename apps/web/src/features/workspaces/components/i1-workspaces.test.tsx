import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  holdControls,
  renderWorkspaces,
  rowOf,
  WAIT,
} from "../mocks/organisation-workspaces-test-kit";
import { organisationWorkspacesService } from "../services";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const variant = (name: string) => ({ variants: { workspaces: name } });
const assignIn = (row: HTMLElement) =>
  within(row).getByRole("button", {
    name: "Add me as its admin: South region",
  });

describe("I1 · Workspaces", () => {
  beforeEach(() => holdControls());
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("I1 lists the organisation's workspaces", async () => {
    renderWorkspaces();
    const north = await rowOf("North region");
    for (const text of [
      "Sample Telecom",
      "North",
      "3 people",
      "Analysed 06:38",
    ]) {
      expect(north).toHaveTextContent(text);
    }
    expect(north).toHaveTextContent("Analysed at 06:38, Asia/Riyadh time");
    expect(
      within(north).getByRole("link", {
        name: "Open settings for North region",
      }),
    ).not.toHaveAttribute("aria-disabled");
    expect(
      screen.getByRole("table", { name: "Workspaces in Sample Telecom" }),
    ).toBeInTheDocument();
  });

  it("I1 shows no load for a workspace the admin is not a member of", async () => {
    const list = vi.spyOn(organisationWorkspacesService, "listWorkspaces");
    renderWorkspaces();
    const south = await rowOf("South region");
    expect(south).toHaveTextContent("Not a member");
    expect(south).toHaveTextContent(
      "Only members see a workspace's load. Add yourself to see it.",
    );
    const open = within(south).getByRole("link", {
      name: "Open settings for South region",
    });
    expect(open).toHaveAttribute("aria-disabled", "true");
    const page = await list.mock.results[0]?.value;
    const row = page.data.find(({ id }: { id: string }) => id === SOUTH.id);
    expect(row.load).toBeNull();
  });

  it("I1 sends one request with an Idempotency-Key and makes the row a member row", async () => {
    const assign = vi.spyOn(organisationWorkspacesService, "assignMeAdmin");
    renderWorkspaces();
    const user = userEvent.setup();
    const south = await rowOf("South region");
    await user.click(assignIn(south));
    await screen.findByText("You're now the admin of South region", {}, WAIT);
    expect(assign).toHaveBeenCalledTimes(1);
    expect(assign.mock.calls[0]?.[3].idempotencyKey).toMatch(/\S/);
    const after = await rowOf("South region");
    expect(after).not.toHaveTextContent("Not a member");
    expect(after).toHaveTextContent("Analysed 06:38");
  });

  it.each([
    [
      "assignAdminForbidden",
      "You don't have access to change who runs South region.",
    ],
    [
      "assignAdminConflict",
      "You're already the admin of South region. The list is up to date.",
    ],
    ["assignAdminRateLimited", "Too many requests. Try again in 30 seconds."],
    [
      "assignAdminTimeout",
      "Couldn't make you the admin of South region. The request timed out.",
    ],
  ])("I1 handles a failed admin assignment: %s", async (name, message) => {
    holdControls(variant(name));
    renderWorkspaces();
    const user = userEvent.setup();
    await user.click(assignIn(await rowOf("South region")));
    await screen.findByText(message, {}, WAIT);
    expect(await rowOf("South region")).toHaveTextContent("Not a member");
  });

  it("I1 flags a workspace with no admin", async () => {
    holdControls(variant("workspacesNoAdmin"));
    renderWorkspaces();
    expect(await rowOf("South region")).toHaveTextContent("No workspace admin");
    expect(
      screen.getByText("1 workspace has no workspace admin."),
    ).toBeInTheDocument();
  });

  it("I1 keeps the list when one load fails", async () => {
    holdControls(variant("workspacesLoadFailedOne"));
    renderWorkspaces();
    const north = await rowOf("North region");
    expect(north).toHaveTextContent(
      "Couldn't read today's load for North region.",
    );
    expect(
      screen.getByText("Today's load is missing for 1 workspace."),
    ).toBeInTheDocument();
    expect(await rowOf("South region")).toHaveTextContent("2 people");
  });
});
// Unit tests of I1's acceptance criteria 1, 2, 4, 5, 7 and 8 against the mock service (I1 §13).

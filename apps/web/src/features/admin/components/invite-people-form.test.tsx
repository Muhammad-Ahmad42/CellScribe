import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  chooseRole,
  dialog,
  emails,
  fillPerson,
  openInvite,
  WAIT,
  send,
} from "../mocks/invite-people-test-kit";
import { setInviteControls } from "../mocks/invitations-test-kit";

const ROLES = [
  "Workspace admin",
  "Manager",
  "Reviewer",
  "Engineer",
  "Care agent",
  "Viewer",
];

describe("O12 · Invite people", () => {
  beforeEach(() => setInviteControls());

  it("O12 offers the workspace roles only", async () => {
    const user = userEvent.setup();
    await openInvite();
    await user.click(within(dialog()).getByRole("combobox"));
    const names = (await screen.findAllByRole("option")).map(
      (each) => each.textContent,
    );
    expect(names).toEqual(ROLES);
  });

  it("O12 offers Field engineer only where the workspace has it", async () => {
    setInviteControls({ variants: { admin: "optionsFieldOn" } });
    const user = userEvent.setup();
    await openInvite();
    await user.click(within(dialog()).getByRole("combobox"));
    expect(
      await screen.findByRole("option", { name: "Field engineer" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("checkbox", { name: "South region" }));
    await user.click(within(dialog()).getByRole("combobox"));
    await screen.findAllByRole("option");
    expect(screen.queryByRole("option", { name: "Field engineer" })).toBeNull();
  });

  it("O12 counts one invitation per workspace", async () => {
    const user = userEvent.setup();
    await openInvite();
    expect(screen.getByText("1 person · 1 invitation")).toBeInTheDocument();
    expect(send()).toHaveTextContent("Send 1 invitation");
    await user.click(screen.getByRole("checkbox", { name: "South region" }));
    expect(screen.getByText("1 person · 2 invitations")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add a person" }));
    expect(screen.getByText("2 people · 3 invitations")).toBeInTheDocument();
    expect(send()).toHaveTextContent("Send 3 invitations");
  });

  it("O12 opens from Users with no workspace chosen", async () => {
    await openInvite({ workspaceId: null });
    expect(screen.getByText("1 person · 0 invitations")).toBeInTheDocument();
    expect(send()).toHaveTextContent("Send invitations");
    expect(
      screen.getByRole("checkbox", { name: "North region" }),
    ).not.toBeChecked();
  });

  it("O12 checks each address", async () => {
    const user = userEvent.setup();
    await openInvite({ workspaceId: null });
    await user.click(send());
    for (const line of [
      "Enter an email address, or remove this person",
      "Choose at least one workspace",
    ]) {
      expect(await screen.findByText(line)).toBeInTheDocument();
    }
    expect(await screen.findAllByText("Choose a role")).toHaveLength(2);
    await focused(emails()[0]);
    await user.type(emails()[0] ?? dialog(), "abc");
    await user.click(send());
    expect(
      await screen.findByText("Enter a full address, like name@example.com"),
    ).toBeInTheDocument();
    expect(emails()[0]).toHaveValue("abc");
  });

  it("O12 refuses an address twice for one workspace", async () => {
    const user = userEvent.setup();
    await openInvite();
    await fillPerson(user, 0, { email: "twice@example.com", role: "Viewer" });
    await user.click(screen.getByRole("button", { name: "Add a person" }));
    await fillPerson(user, 1, { email: "TWICE@example.com", role: "Viewer" });
    await user.click(send());
    expect(
      await screen.findByText(
        "This address is already in the form for North region.",
      ),
    ).toBeInTheDocument();
    await user.click(
      within(dialog()).getAllByRole("checkbox", { name: "North region" })[1]!,
    );
    await user.click(
      within(dialog()).getAllByRole("checkbox", { name: "South region" })[1]!,
    );
    await user.click(send());
    expect(screen.queryByText(/already in the form for/)).toBeNull();
  });

  it("O12 adds and removes people", async () => {
    const user = userEvent.setup();
    await openInvite();
    const add = screen.getByRole("button", { name: "Add a person" });
    await user.click(add);
    expect(screen.getByText("Person 2 added")).toBeInTheDocument();
    await focused(emails()[1]);
    await user.type(emails()[1] ?? dialog(), "second@example.com");
    await user.click(
      screen.getByRole("button", { name: "Remove second@example.com" }),
    );
    expect(screen.getByText("second@example.com removed")).toBeInTheDocument();
    await focused(add);
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
    await chooseRole(user, 0, "Viewer");
  });

  it("O12 stops at 20 people with its reason", async () => {
    const user = userEvent.setup();
    await openInvite();
    const add = screen.getByRole("button", { name: "Add a person" });
    for (let count = 1; count < 20; count += 1) await user.click(add);
    expect(emails()).toHaveLength(20);
    const full = screen.getByRole("button", { name: "Add a person" });
    expect(full).toHaveAttribute("aria-disabled", "true");
    expect(full).toHaveAccessibleDescription(
      "Invite up to 20 people at a time.",
    );
  });
});

const focused = (element: HTMLElement | undefined) =>
  vi.waitFor(() => expect(element).toHaveFocus(), WAIT);

// O12's unit tests of its rows: the roles offered, the counts, the checks of each address, and adding and removing people.

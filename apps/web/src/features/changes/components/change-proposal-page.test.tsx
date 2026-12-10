import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { routeAccess } from "@/lib/navigation";

import { openProposal, WAIT } from "../mocks/change-proposal-test-kit";
import { PROPOSAL_APPROVAL_ID } from "../mocks/change-proposals.fixtures";
import { changeProposalsService } from "../services";

const title = () =>
  screen.findByRole("heading", { level: 1, name: /Sleep mode/ }, WAIT);
const headers = (caption: string) =>
  within(screen.getByRole("table", { name: caption }))
    .getAllByRole("columnheader")
    .map((cell) => cell.textContent);
const button = (name: string) => screen.getByRole("button", { name });

describe("D14 change proposal", () => {
  it("D14 is not found with the flag off", () => {
    const entry = navEntry("changes.proposal");
    const answer = routeAccess(entry, { can: () => true, flag: () => false });
    expect(entry.flag).toBe("change_proposals");
    expect(answer).toBe("missing");
  });

  it("D14 shows the change and its rollback", async () => {
    openProposal();
    await title();
    expect(headers("Parameter changes")).toEqual([
      "Parameter",
      "Now",
      "Proposed",
    ]);
    expect(headers("Rollback")).toEqual(["Parameter", "Back to"]);
    expect(headers("KPIs that must hold")).toEqual(["KPI", "Limit", "Now"]);
    expect(screen.getByText("0.4%")).toBeVisible();
    expect(document.title).toBe(
      "Sleep mode on NR_0412_2, 01:00 to 05:00 UTC+03:00 · CellScribe",
    );
    expect(screen.getByText("Energy-saving advisor")).toBeVisible();
    expect(
      screen.getByText(/Written by CellScribe on 17 Nov 2026 · 23:10/),
    ).toBeVisible();
  });

  it("D14 states that nothing is pushed to the network", async () => {
    openProposal({ variant: "proposalApproved", search: "?from=approvals" });
    await title();
    expect(
      screen.getByText("Nothing is changed on the network."),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Approvals" })).toBeVisible();
  });

  it("D14 approves a proposal", async () => {
    const decide = vi.spyOn(changeProposalsService, "decide");
    const { user } = openProposal();
    await title();
    await user.click(button("Approve"));
    expect(
      await screen.findByText(/Approved by Muhammad Aziz/, {}, WAIT),
    ).toBeVisible();
    expect(decide).toHaveBeenCalledWith(
      expect.any(String),
      PROPOSAL_APPROVAL_ID,
      { decision: "approved", content_hash: expect.stringMatching(/^sha256:/) },
      { idempotencyKey: expect.any(String), ifMatch: null },
    );
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    decide.mockRestore();
  });

  it("D14 rejects a proposal with a reason", async () => {
    const { user } = openProposal();
    await title();
    await user.click(button("Reject"));
    const dialog = await screen.findByRole("dialog", {}, WAIT);
    await user.click(
      await within(dialog).findByRole(
        "radio",
        { name: "Not enough evidence" },
        WAIT,
      ),
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Reject draft" }),
    );
    expect(
      await screen.findByText("Reason: not enough evidence", {}, WAIT),
    ).toBeVisible();
  });

  it("D14 explains the disabled decision buttons", async () => {
    openProposal({ variant: "proposalOwnAuthor" });
    await title();
    for (const name of ["Approve", "Reject"]) {
      expect(button(name)).toHaveAttribute("aria-disabled", "true");
      expect(button(name)).toHaveAccessibleDescription(
        "You wrote this proposal, so someone else must decide it.",
      );
    }
  });

  it("D14 reloads after a conflict", async () => {
    const get = vi.spyOn(changeProposalsService, "get");
    const { user } = openProposal({ variant: "proposalDecideConflict" });
    await title();
    const before = get.mock.calls.length;
    await user.click(button("Approve"));
    expect(
      await screen.findByText(/This proposal changed since/, {}, WAIT),
    ).toBeVisible();
    expect(get.mock.calls.length).toBeGreaterThan(before);
    get.mockRestore();
  });
});
// Unit tests of D14 §13: the flag, the three cards, the network line, approving, rejecting, disabled buttons and a conflict.

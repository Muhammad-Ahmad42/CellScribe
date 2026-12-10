import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { openProposal, WAIT } from "../mocks/change-proposal-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
  useParams: () => ({}),
}));

const find = (text: string | RegExp) => screen.findByText(text, {}, WAIT);

describe("D14 shows its states", () => {
  it.each([
    ["proposalRejected", /Rejected by RAN optimisation/],
    ["proposalExpired", "This proposal expired"],
    ["proposalNotForYou", /Reviewers must approve this since 17 Nov 2026/],
    ["proposalNoGuardrails", /No KPI guardrails were set/],
  ])("D14 shows its states: %s", async (variant, text) => {
    openProposal({ variant });
    expect(await find(text)).toBeVisible();
  });

  it("D14 shows its states: partial", async () => {
    openProposal({ scenario: "partial" });
    expect(await find("Some KPI values are missing.")).toBeVisible();
    expect(screen.getByText("Not measured")).toBeVisible();
    expect(screen.getByRole("button", { name: "Approve" })).toBeEnabled();
  });

  it("D14 shows its states: error", async () => {
    openProposal({ scenario: "error" });
    expect(await find("Couldn't load the proposal")).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("D14 shows its states: not found", async () => {
    openProposal({ variant: "proposalNotFound" });
    expect(await find(/Page not found/i)).toBeVisible();
  });

  it("D14 shows its states: no permission", async () => {
    openProposal({ scenario: "no_permission" });
    expect(await screen.findByRole("heading", {}, WAIT)).toBeVisible();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
// Unit tests of D14 §8: rejected, expired, waiting for others, no guardrails, partial, error, not found and no permission.

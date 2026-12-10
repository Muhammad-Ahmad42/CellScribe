import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CHANGE_IDS, openChange, WAIT } from "../mocks/verification-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/changes/x",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const verdict = () => screen.findByRole("region", { name: "Verdict" }, WAIT);

describe("D10 · Change verification states", () => {
  it("D10 suggests the rollback on a failed verdict", async () => {
    openChange({ variant: "changeFailed" });
    const card = await verdict();
    await within(card).findByText("Failed");
    expect(card).toHaveTextContent(
      "This change failed. Roll it back with its plan: Set the offset back to its earlier value.",
    );
  });

  it("D10 says when a failed change has no rollback plan", async () => {
    openChange({ variant: "changeFailedNoRollback" });
    const card = await verdict();
    expect(
      await within(card).findByText(/No rollback plan was registered with it/),
    ).toBeInTheDocument();
  });

  it("D10 shows its states", async () => {
    openChange({ variant: "changeWaiting" });
    const card = await verdict();
    expect(card).toHaveTextContent(
      "CellScribe judges this change on 20 Nov 2026 · 14:00 Asia/Riyadh.",
    );
    expect(within(card).queryByRole("button")).toBeNull();
    expect(
      screen.queryByRole("table", { name: "Before and after by KPI" }),
    ).toBeNull();
    expect(
      screen.getByText(/The comparison starts when the window closes on/),
    ).toBeInTheDocument();
  });

  it("D10 shows checking with the earlier verdict", async () => {
    openChange({ variant: "changeChecking" });
    const card = await verdict();
    expect(card).toHaveTextContent("Comparing before and after.");
    expect(card).toHaveTextContent("Comparing the after window");
    expect(
      await screen.findByText(/The verdict below is from 17 Nov;/, {}, WAIT),
    ).toBeInTheDocument();
  });

  it("D10 shows not enough data without a confidence", async () => {
    openChange({ variant: "changeNotEnoughData" });
    const card = await verdict();
    expect(
      await within(card).findByText(
        "3 of 4 KPIs had too few samples, so CellScribe does not guess.",
      ),
    ).toBeInTheDocument();
    expect(within(card).queryByText(/How sure/)).toBeNull();
    expect(card).toHaveTextContent("Run it again once more data has arrived.");
  });

  it("D10 shows an earlier verdict without buttons", async () => {
    openChange({
      changeId: CHANGE_IDS.rerun,
      search: "?verification=019a8e20-1a2b-7c3d-8e4f-5a6b7c8d9e06",
    });
    expect(
      await screen.findByText(
        /You are viewing an earlier verdict, from/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    const card = await verdict();
    expect(within(card).queryByRole("button")).toBeNull();
    expect(
      screen.getByRole("region", { name: "Verdicts for this change" }),
    ).toBeInTheDocument();
  });

  it("D10 shows partial data, errors and no permission", async () => {
    openChange({ variant: "verificationPartial" });
    expect(
      await screen.findByText("6 hours have no data in the windows.", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("D10 fails the verdict alone", async () => {
    openChange({ variant: "verificationFails" });
    expect(
      await screen.findAllByText("Couldn't load the verdict", {}, WAIT),
    ).not.toHaveLength(0);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "X2 link repaired on ring R-12",
      }),
    ).toBeInTheDocument();
  });

  it("D10 shows access denied without permission", async () => {
    openChange({ controls: { scenario: "no_permission" } });
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("D10 shows the change failing as a page error", async () => {
    openChange({ controls: { scenario: "error" } });
    expect(
      await screen.findByText("Couldn't load this change", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("D10 shows field results with the field flag", async () => {
    openChange({ variant: "verificationWithField" });
    const card = await screen.findByRole(
      "region",
      { name: "Field results at the same points" },
      WAIT,
    );
    expect(
      await within(card).findAllByRole("link", {
        name: /Open the (before|after) session/,
      }),
    ).toHaveLength(2);
    expect(card).toHaveTextContent(
      "Before: 17 Nov, Omar Haddad · After: 19 Nov, Omar Haddad",
    );
    expect(within(card).getByText("−17 ms")).toBeInTheDocument();
  });

  it("D10 hides field results without the field flag", async () => {
    openChange({ variant: "verificationWithField", withoutField: true });
    await verdict();
    expect(
      screen.queryByRole("region", {
        name: "Field results at the same points",
      }),
    ).toBeNull();
  });
});
// Tests D10's states by their variants as acceptance criteria 9 to 11 name them: failed, too little data, earlier, partial, errors, field.

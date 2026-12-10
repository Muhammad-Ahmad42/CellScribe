import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";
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
import { squareCheckGlyph } from "@/components/ui/icons";
import { CountFrame } from "@/lib/counts/count-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockEvent } from "@/lib/realtime/mocks";

import { approvalsService } from "../services";
import { ApprovalsNavItem, type ApprovalsWords } from "./approvals-nav-item";

const words: ApprovalsWords = {
  waiting: ", {count} waiting for you",
  notLoaded: ", count not loaded",
  tooltip: "Couldn't load the count",
};

function renderItem(enabled = true) {
  return render(
    <CountFrame>
      <ApprovalsNavItem
        href="#approvals"
        label="Approvals"
        icon={squareCheckGlyph}
        words={words}
        enabled={enabled}
      />
    </CountFrame>,
  );
}

describe("ApprovalsNavItem (C1 §6, §8)", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setMockControls(DEFAULT_CONTROLS));
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("shows nothing while the count loads", () => {
    renderItem();
    expect(screen.getByRole("link", { name: "Approvals" })).toBeInTheDocument();
    expect(screen.queryByText("3")).not.toBeInTheDocument();
  });

  it("shows 3 and names the item with the words", async () => {
    renderItem();
    const link = await screen.findByRole("link", {
      name: "Approvals, 3 waiting for you",
    });
    expect(link).toBeInTheDocument();
    expect(screen.getByText("3")).toHaveAttribute("aria-hidden", "true");
  });

  it("hides the count at 0", async () => {
    setMockControls({ variants: { approvals: "none" } });
    const read = vi.spyOn(approvalsService, "getWaitingCount");
    renderItem();
    await vi.waitFor(() => expect(read).toHaveBeenCalled());
    await act(async () => {
      await read.mock.results[0]?.value;
    });
    expect(screen.getByRole("link", { name: "Approvals" })).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("shows 99+ above 99", async () => {
    setMockControls({ variants: { approvals: "many" } });
    renderItem();
    expect(await screen.findByText("99+")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Approvals, 120 waiting for you" }),
    ).toBeInTheDocument();
  });

  it("shows a dash with a tooltip and its own name on error", async () => {
    setMockControls({ scenario: "error" });
    renderItem();
    const link = await screen.findByRole("link", {
      name: "Approvals, count not loaded",
    });
    expect(screen.getByText("–")).toBeInTheDocument();
    await userEvent.setup().hover(link);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Couldn't load the count",
    );
  });

  it("keeps focus on the same link when the count recovers", async () => {
    setMockControls({ scenario: "error" });
    renderItem();
    const link = await screen.findByRole("link", {
      name: "Approvals, count not loaded",
    });
    act(() => link.focus());
    act(() => setMockControls({ scenario: "default" }));
    const after = await screen.findByRole("link", {
      name: "Approvals, 3 waiting for you",
    });
    expect(after).toBe(link);
    expect(after).toHaveFocus();
  });

  it("fails alone in the partial scenario", async () => {
    setMockControls({ scenario: "partial" });
    renderItem();
    expect(
      await screen.findByRole("link", { name: "Approvals, count not loaded" }),
    ).toBeInTheDocument();
  });

  it("shows the tooltip on keyboard focus", async () => {
    setMockControls({ scenario: "error" });
    renderItem();
    await screen.findByRole("link", { name: "Approvals, count not loaded" });
    await userEvent.setup().tab();
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();
  });

  it("fetches nothing when disabled", async () => {
    const read = vi.spyOn(approvalsService, "getWaitingCount");
    renderItem(false);
    await act(async () => undefined);
    expect(read).not.toHaveBeenCalled();
  });

  it("refreshes when an approval is requested", async () => {
    vi.spyOn(approvalsService, "getWaitingCount")
      .mockResolvedValueOnce({ count: 3 })
      .mockResolvedValue({ count: 4 });
    renderItem();
    await screen.findByText("3");
    act(() => emitMockEvent("approvalRequested"));
    expect(await screen.findByText("4")).toBeInTheDocument();
  });
});
// Tests the Approvals item: loading, 3, 0, 99+, error with its tooltip, disabled, and the refresh on a live event.

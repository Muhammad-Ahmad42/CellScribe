import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  approvalsScreen,
  meFor,
  renderApprovals,
  setApprovalControls,
  testHomeWords,
} from "../mocks/approvals-test-kit";
import { approvalsService } from "../services";
import { WaitingForYouCard } from "./waiting-for-you-card";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const card = <WaitingForYouCard workspaceId={NORTH.id} words={testHomeWords} />;
const named = (count: number) =>
  screen.findByText(`Waiting for you, ${count} items`, {}, WAIT);

describe("D1 Waiting for you card", () => {
  beforeEach(() => setApprovalControls());

  it("D1 shows 3 and the three oldest items", async () => {
    renderApprovals(card);
    const region = await screen.findByRole(
      "region",
      { name: /^Waiting for you/ },
      WAIT,
    );
    expect(await named(3)).toBeInTheDocument();
    expect(
      (await within(region).findAllByRole("listitem")).map(
        (each) => each.querySelector("a")?.textContent,
      ),
    ).toEqual([
      "Note · NR_0412_2",
      "External reply · regulator desk",
      "Compliance pack · week 46",
    ]);
    expect(screen.getByText("2 h")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open approvals" }),
    ).toHaveAttribute("href", `/w/${NORTH.id}/approvals`);
  });

  it("D1 reads one item as one item, at release MVP", async () => {
    const controls = { release: "mvp" as const };
    setApprovalControls(controls);
    renderApprovals(card, { me: meFor(controls) });
    expect(
      await screen.findByText("Waiting for you, 1 item", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("D1 drops an item approved on E7, the two reading one count", async () => {
    renderApprovals(
      <>
        {card}
        {approvalsScreen}
      </>,
    );
    expect(await named(3)).toBeInTheDocument();
    await userEvent
      .setup()
      .click(
        await screen.findByRole(
          "button",
          { name: "Approve the note on NR_0412_2" },
          WAIT,
        ),
      );
    expect(await named(2)).toBeInTheDocument();
    expect(
      await screen.findByRole("tab", { name: /^Waiting for you,\s?2$/ }, WAIT),
    ).toBeInTheDocument();
    const region = screen.getByRole("region", { name: /^Waiting for you/ });
    await waitFor(
      () => expect(region).not.toHaveTextContent("Note · NR_0412_2"),
      WAIT,
    );
  });

  it("D1 shows the card's empty form", async () => {
    setApprovalControls({ scenario: "empty" });
    renderApprovals(card);
    expect(
      await screen.findByText(
        "Items that need your approval appear here.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("D1 shows the card's error, and Retry reads both its parts again", async () => {
    setApprovalControls({ scenario: "error" });
    renderApprovals(card);
    expect(
      await screen.findByText("Couldn't load your approvals", {}, WAIT),
    ).toBeInTheDocument();
    const list = vi.spyOn(approvalsService, "list");
    const summary = vi.spyOn(approvalsService, "getSummary");
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    expect(list).toHaveBeenCalledTimes(1);
    expect(summary).toHaveBeenCalledTimes(1);
    act(() => setMockControls({ scenario: "default" }));
    expect(await named(3)).toBeInTheDocument();
  });

  it("D1 leaves the card out without approvals.read, and reads nothing", async () => {
    const controls = { rolePreset: "field_engineer" };
    setApprovalControls(controls);
    const read = vi.spyOn(approvalsService, "getSummary");
    const { container } = renderApprovals(card, { me: meFor(controls) });
    await new Promise((done) => setTimeout(done, 300));
    expect(container.querySelector("section")).toBeNull();
    expect(read).not.toHaveBeenCalled();
  });
});
// Unit tests of D1's Waiting for you card (D1 §8): its count and rows, E7's decisions, the empty and error forms, no card without the read.

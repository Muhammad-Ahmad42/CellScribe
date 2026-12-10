import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LiveEventType } from "@/lib/realtime";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import {
  noteOnNr04122,
  regulatorDeskReply,
  week46Pack,
} from "../mocks/approval-items";
import { waitingForYouLong } from "../mocks/approval-long-list";
import {
  approvalsScreen,
  renderApprovals,
  setApprovalControls,
} from "../mocks/approvals-test-kit";
import { approvalsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/approvals",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const tab = (name: RegExp) => screen.findByRole("tab", { name }, WAIT);

const play = (type: LiveEventType, id: string, version: string) =>
  act(() =>
    emitMockLiveEvent({
      type,
      resource_type: "approval",
      resource_id: id,
      version,
    }),
  );

const cards = (count: number) =>
  vi.waitFor(
    () => expect(screen.getAllByRole("article")).toHaveLength(count),
    WAIT,
  );

describe("E7 follows live approval events", () => {
  beforeEach(() => setApprovalControls());

  it("adds a requested item and removes a decided one, focus staying where it was", async () => {
    renderApprovals(approvalsScreen);
    await cards(3);
    const held = screen.getByRole("link", { name: week46Pack.title });
    held.focus();
    const asked = waitingForYouLong[0];
    play("approval.requested", asked?.id ?? "", "1");
    await cards(4);
    expect(
      screen.getByRole("link", { name: asked?.title }),
    ).toBeInTheDocument();
    expect(await tab(/^Waiting for you,\s?4$/)).toBeInTheDocument();
    expect(held).toHaveFocus();
    play("approval.decided", regulatorDeskReply.id, "approved");
    await cards(3);
    expect(
      screen.queryByRole("link", { name: regulatorDeskReply.title }),
    ).toBeNull();
    expect(await tab(/^Waiting for you,\s?3$/)).toBeInTheDocument();
    expect(await tab(/^Decided today,\s?5$/)).toBeInTheDocument();
    expect(held).toHaveFocus();
    expect(held).toBeInTheDocument();
  });

  it("takes the new hash of a note edited on its own page, and Approve sends that one", async () => {
    const read = vi.spyOn(approvalsService, "list");
    const sent = vi.spyOn(approvalsService, "decide");
    renderApprovals(approvalsScreen);
    await cards(3);
    const hash = "sha256:019a8c41-7b22-7c33-8d44-9e55f066a701-v2";
    play("approval.requested", noteOnNr04122.id, hash);
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(2), WAIT);
    await act(async () => void (await read.mock.results[1]?.value));
    const approve = { name: "Approve the note on NR_0412_2" };
    await userEvent.setup().click(screen.getByRole("button", approve));
    await cards(2);
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent.mock.calls[0]?.[2].content_hash).toBe(hash);
  });

  it("shows an item decided on its own page in Decided today, with who and when", async () => {
    renderApprovals(approvalsScreen, { search: "?tab=decided-today" });
    const table = await screen.findByRole("table", {}, WAIT);
    expect(within(table).getAllByRole("row")).toHaveLength(5);
    play("approval.decided", regulatorDeskReply.id, "rejected:needs_person");
    await vi.waitFor(
      () => expect(within(table).getAllByRole("row")).toHaveLength(6),
      WAIT,
    );
    const row = within(table).getAllByRole("row")[1];
    expect(row).toHaveTextContent("External reply · regulator desk");
    expect(row).toHaveTextContent("Rejected · needs a person to answer");
    expect(row).toHaveTextContent("You");
    expect(row).toHaveTextContent("08:40");
  });
});
// Unit tests of E7's live events (E7 AC14): a requested item joins, a decided one leaves, both keep focus; another page's decision shows.

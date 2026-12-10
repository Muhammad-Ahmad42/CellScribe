import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { noteOnNr04122 } from "../mocks/approval-items";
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
const NOTE = "the note on NR_0412_2";
const CHANGED = "This note changed since you opened it.";
const DONE = "Note rejected · NR_0412_2";

const changeNote = (version: string) =>
  act(() =>
    emitMockLiveEvent({
      type: "approval.requested",
      resource_type: "approval",
      resource_id: noteOnNr04122.id,
      version,
    }),
  );

async function openReject(variant?: string) {
  if (variant) setApprovalControls({ variants: { approvals: variant } });
  const sent = vi.spyOn(approvalsService, "decide");
  const read = vi.spyOn(approvalsService, "list");
  const user = userEvent.setup();
  renderApprovals(approvalsScreen);
  await user.click(
    await screen.findByRole("button", { name: `Reject ${NOTE}` }, WAIT),
  );
  await screen.findByRole("dialog", { name: `Reject ${NOTE}` }, WAIT);
  await user.click(
    await screen.findByRole("radio", { name: "The cause is wrong" }, WAIT),
  );
  const submit = () =>
    user.click(screen.getByRole("button", { name: `Reject ${NOTE}` }));
  const reads = async (count: number) => {
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(count), WAIT);
    await act(async () => void (await read.mock.results[count - 1]?.value));
  };
  const hash = (index: number) => sent.mock.calls[index]?.[2].content_hash;
  const key = (index: number) => sent.mock.calls[index]?.[3].idempotencyKey;
  return { sent, submit, reads, hash, key };
}

describe("E7 rejects an item with a reason", () => {
  beforeEach(() => setApprovalControls());

  it("sends the reason with the hash shown, and the item leaves", async () => {
    const { sent, submit } = await openReject();
    await submit();
    expect(await screen.findByText(DONE, {}, WAIT)).toBeInTheDocument();
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent.mock.calls[0]?.[2]).toEqual({
      decision: "rejected",
      content_hash: noteOnNr04122.content_hash,
      reason_code: "cause_wrong",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("reads the item again at submit: one that changed shows the banner first, then its own hash is sent", async () => {
    const { sent, submit, reads, hash } = await openReject();
    changeNote("sha256:0f0f");
    await reads(2);
    await submit();
    expect(await screen.findByText(CHANGED, {}, WAIT)).toBeInTheDocument();
    expect(sent).not.toHaveBeenCalled();
    expect(
      screen.getByRole("radio", { name: "The cause is wrong" }),
    ).toBeChecked();
    await submit();
    expect(await screen.findByText(DONE, {}, WAIT)).toBeInTheDocument();
    expect(hash(0)).toBe("sha256:0f0f");
  });

  it("recovers from a 412: the list reloads and the next submit sends the new hash under a new key", async () => {
    const { submit, reads, hash, key } = await openReject("decisionChanged");
    await submit();
    expect(await screen.findByText(CHANGED, {}, WAIT)).toBeInTheDocument();
    await reads(2);
    act(() => setMockControls({ variants: {} }));
    await reads(3);
    changeNote("sha256:0e0e");
    await reads(4);
    await submit();
    await submit();
    expect(await screen.findByText(DONE, {}, WAIT)).toBeInTheDocument();
    expect(hash(0)).toBe(noteOnNr04122.content_hash);
    expect(hash(1)).toBe("sha256:0e0e");
    expect(key(1)).not.toBe(key(0));
  });

  it.each([
    [
      "decisionAlreadyDecided",
      `Already decided: ${NOTE}. The list is up to date.`,
    ],
    [
      "decisionGone",
      "The note on NR_0412_2 no longer exists. The list is up to date.",
    ],
    ["decisionForbidden", `You don't have access to reject ${NOTE}.`],
  ])("closes O7 and reloads the list: %s", async (variant, copy) => {
    const { submit, reads } = await openReject(variant);
    await submit();
    expect(await screen.findByText(copy, {}, WAIT)).toBeInTheDocument();
    await reads(2);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
// Unit tests of O7 from E7 (E7 AC7; O7 §8): the reason sent, the current item read at submit, a 412 recovered from, and what closes it.

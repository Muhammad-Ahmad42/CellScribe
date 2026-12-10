import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NORTH } from "@/lib/session/mocks/mock-directory";

import { regulatorDesk } from "../mocks/reply-regulator";
import {
  bannerText,
  renderReply,
  setReplyControls,
} from "../mocks/reply-test-kit";
import { repliesService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const REASON = "Needs a person to answer";

async function openReject(variant?: string) {
  if (variant) setReplyControls({ variants: { emailAgent: variant } });
  const sent = vi.spyOn(repliesService, "decide");
  const read = vi.spyOn(repliesService, "getReply");
  const user = userEvent.setup();
  renderReply();
  await screen.findByRole("heading", { level: 1 }, WAIT);
  await user.click(screen.getByRole("button", { name: "Reject" }));
  const dialog = await screen.findByRole(
    "dialog",
    { name: "Reject the reply" },
    WAIT,
  );
  await user.click(await screen.findByRole("radio", { name: REASON }, WAIT));
  const submit = () =>
    user.click(screen.getByRole("button", { name: "Reject reply" }));
  return { sent, read, dialog, submit };
}

describe("F5 rejects a reply through O7", () => {
  beforeEach(() => setReplyControls());

  it("names the email it goes back for, sends the reason with the hash shown, then shows the rejected banner", async () => {
    const { sent, dialog, submit } = await openReject();
    expect(dialog).toHaveTextContent(
      "Nothing is sent. The regulator desk email goes back to the queue with your reason.",
    );
    await submit();
    await vi.waitFor(
      () =>
        expect(bannerText()).toBe(
          "Rejected by you at 08:40 · needs a person to answer. Nothing was sent.",
        ),
      WAIT,
    );
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent.mock.calls[0]?.slice(1, 3)).toEqual([
      regulatorDesk.approval?.id,
      {
        decision: "rejected",
        content_hash: regulatorDesk.approval?.content_hash,
        reason_code: "needs_person",
      },
    ]);
  });

  it("reads the reply again at submit: one edited meanwhile shows the banner first, then its own hash is sent", async () => {
    const { sent, read, submit } = await openReject();
    const reads = read.mock.calls.length;
    const { reply } = await repliesService.updateReply(
      NORTH.id,
      regulatorDesk.id,
      "Availability was 99.31%.",
      { idempotencyKey: crypto.randomUUID(), ifMatch: '"1"' },
    );
    await vi.waitFor(
      () => expect(read.mock.calls.length).toBeGreaterThan(reads),
      WAIT,
    );
    await act(async () => void (await read.mock.results[reads]?.value));
    await submit();
    expect(
      await screen.findByText(
        "This reply changed since you opened it.",
        { selector: "strong" },
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(sent).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: REASON })).toBeChecked();
    await submit();
    await vi.waitFor(
      () => expect(bannerText()).toMatch(/^Rejected by you/),
      WAIT,
    );
    expect(sent.mock.calls[0]?.[2].content_hash).toBe(
      reply.approval?.content_hash,
    );
  });

  it.each([
    [
      "decisionAlreadyDecided",
      "Someone already decided this reply. It now shows the latest state.",
    ],
    ["decisionGone", "This reply no longer exists."],
    ["decisionForbidden", "You don't have access to reject this reply."],
  ])("closes O7 and reloads the reply: %s", async (variant, copy) => {
    const { read, submit } = await openReject(variant);
    const reads = read.mock.calls.length;
    await submit();
    expect(await screen.findByText(copy, {}, WAIT)).toBeInTheDocument();
    expect(read.mock.calls.length).toBe(reads + 1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
// Unit tests of O7 from F5 (F5 AC9; O7 §8): its words, the reason sent, the current reply read at submit, and what closes it.

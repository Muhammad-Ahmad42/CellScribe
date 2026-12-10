import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  approve,
  goLive,
  pressApprove,
  rehashed,
  WAIT,
} from "../mocks/reply-decide-kit";
import { regulatorDesk } from "../mocks/reply-regulator";
import { decided } from "../mocks/reply-states";
import {
  bannerText,
  renderReply,
  setReplyControls,
} from "../mocks/reply-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const SAM = { id: "019a6e8f-7a1b-7c2d-8e3f-4a5b6c7d8e9f", name: "Sam Example" };
const at = "2026-11-18T05:41:00Z";

describe("F5 follows live decisions", () => {
  beforeEach(() => setReplyControls());

  it.each([
    [
      "approved",
      "Sam Example approved this reply.",
      "Approved by Sam Example at 08:41. Sending the reply now.",
    ],
    [
      "rejected",
      "Sam Example rejected this reply.",
      "Rejected by Sam Example at 08:41 · wrong recipients. Nothing was sent.",
    ],
  ] as const)(
    "someone else's decision reloads the reply and is announced: %s",
    async (decision, announced, banner) => {
      renderReply();
      await approve();
      const extra = { by: SAM, reason_label: "wrong recipients" };
      const after = decided(regulatorDesk, decision, at, extra);
      await goLive({
        ...after,
        delivery: { status: "sending", sent_at: null, attempts: 1 },
      });
      expect(await screen.findByText(announced, {}, WAIT)).toBeInTheDocument();
      expect(bannerText()).toBe(banner);
      expect(
        screen.queryByRole("button", { name: "Approve and send" }),
      ).toBeNull();
    },
  );

  it("someone else's edit is announced, and the draft shows who wrote it", async () => {
    renderReply();
    await approve();
    const written_by = {
      kind: "person" as const,
      name: SAM.name,
      user_id: SAM.id,
    };
    await goLive({ ...rehashed, draft: { ...rehashed.draft, written_by } });
    expect(
      await screen.findByText("Sam Example edited this reply.", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Edited by Sam Example at/)).toBeInTheDocument();
  });

  it("the person's own decision is not announced as someone else's", async () => {
    await pressApprove();
    await vi.waitFor(() => expect(bannerText()).toMatch(/^Approved by you/));
    expect(screen.queryByText(/approved this reply\./)).toBeNull();
  });
});
// Unit tests of F5 following live decisions and edits (F5 AC12): others' decisions are announced, one's own is not.

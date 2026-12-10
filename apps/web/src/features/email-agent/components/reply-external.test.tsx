import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { approveBound, type DecisionContext } from "../hooks/decide-bound";
import { bindApproval } from "../lib/bound-decision";
import { analysisHeld } from "../mocks/reply-analysis";
import { regulatorDesk } from "../mocks/reply-regulator";
import {
  bannerText,
  renderReply,
  setReplyControls,
  testReplyWords,
} from "../mocks/reply-test-kit";
import type { Reply } from "../schemas/reply-schema";
import { repliesService } from "../services";
import { decideReply } from "../store/reply-actions";
import { createReplyStore } from "../store/reply-store";

const live = vi.hoisted(() => ({ sources: [] as string[] }));

vi.mock("@/config/data-source", () => ({
  sourceOf: (key: string) => (live.sources.includes(key) ? "http" : "mock"),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const BUILDS = [["approvals"], ["emailAgent"], ["approvals", "emailAgent"]];

const approve = () =>
  screen.findByRole("button", { name: "Approve and send" }, WAIT);

beforeEach(() => {
  live.sources = [];
  setReplyControls();
});

describe("F5 and O6, which confirms external sends", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });

  it.each(BUILDS.map((sources) => [sources.join(" and "), sources] as const))(
    "F5 can't approve an external reply with %s live: disabled with its reason, and nothing is sent",
    async (_name, sources) => {
      live.sources = sources;
      const sent = vi.spyOn(repliesService, "decide");
      const user = userEvent.setup();
      renderReply();
      expect(await approve()).toHaveAttribute("aria-disabled", "true");
      await user.hover(await approve());
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "External replies can't be sent from here yet.",
      );
      await user.click(await approve());
      expect(sent).not.toHaveBeenCalled();
      for (const name of ["Edit", "Reject"]) {
        expect(screen.getByRole("button", { name })).not.toHaveAttribute(
          "aria-disabled",
        );
      }
    },
  );

  it.each(["analysisHeld", "complaintUnassigned"])(
    "F5 still approves a reply inside the company on live data: %s",
    async (emailAgent) => {
      live.sources = ["approvals", "emailAgent"];
      setReplyControls({ variants: { emailAgent } });
      renderReply();
      expect(await approve()).not.toHaveAttribute("aria-disabled");
    },
  );

  it("F5 confirms an external send with O6 on mock data: nothing is posted until it is confirmed", async () => {
    const sent = vi.spyOn(repliesService, "decide");
    const user = userEvent.setup();
    renderReply();
    await user.click(await approve());
    const dialog = await screen.findByRole("dialog", {}, WAIT);
    expect(dialog).toHaveAccessibleName("Send this reply outside the company?");
    expect(sent).not.toHaveBeenCalled();
    const send = await within(dialog).findByRole(
      "button",
      { name: /^Approve and send the reply to / },
      WAIT,
    );
    await user.click(send);
    await vi.waitFor(
      () => expect(bannerText()).toMatch(/^Approved by you and sent/),
      WAIT,
    );
    expect(sent).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("F5 sends a reply inside the company without a confirmation", async () => {
    const sent = vi.spyOn(repliesService, "decide");
    setReplyControls({ variants: { emailAgent: "analysisHeld" } });
    renderReply();
    await userEvent.setup().click(await approve());
    await vi.waitFor(
      () => expect(bannerText()).toMatch(/^Approved by you and sent/),
      WAIT,
    );
    expect(sent).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("F5's decide actions", () => {
  async function opened(reply: Reply) {
    const version = `"${reply.version}"`;
    vi.spyOn(repliesService, "getReply").mockResolvedValue({ reply, version });
    const sent = vi.spyOn(repliesService, "decide").mockResolvedValue();
    const store = createReplyStore(NORTH.id, reply.id);
    await store.getState().load();
    const bound = bindApproval(reply);
    if (!bound) throw new Error("the reply has no approval");
    return { store, sent, bound };
  }

  it("decideReply refuses a held external approval, sending no request, and passes its rejection", async () => {
    live.sources = ["approvals"];
    const { store, sent, bound } = await opened(regulatorDesk);
    expect(await decideReply(store, NORTH.id, bound)).toMatchObject({
      ok: false,
      error: { kind: "permission" },
    });
    expect(sent).not.toHaveBeenCalled();
    const { approvalId, body } = bound;
    const { content_hash } = body;
    await decideReply(store, NORTH.id, {
      approvalId,
      body: { decision: "rejected", content_hash, reason_code: "other" },
    });
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("decideReply refuses when it cannot tell what the reply is", async () => {
    live.sources = ["approvals"];
    const { sent, bound } = await opened(analysisHeld);
    const unread = createReplyStore(NORTH.id, analysisHeld.id);
    expect(await decideReply(unread, NORTH.id, bound)).toMatchObject({
      ok: false,
    });
    expect(sent).not.toHaveBeenCalled();
  });

  it.each([
    ["holds an external reply", regulatorDesk, 0],
    ["sends a reply inside the company", analysisHeld, 1],
  ])("approveBound %s", async (_name, reply, requests) => {
    live.sources = ["emailAgent"];
    const { store, sent, bound } = await opened(reply);
    const context: DecisionContext = {
      store,
      workspaceId: NORTH.id,
      toasts: testReplyWords.toasts,
      banner: { current: null },
      show: vi.fn(),
      setSent: vi.fn(),
      setChanged: vi.fn(),
    };
    await approveBound(context, bound);
    expect(sent).toHaveBeenCalledTimes(requests);
  });
});
// Unit tests of F5's external replies until O6 (F5 AC5, batch 3.4): held by the buttons and the store actions in live and mixed builds.

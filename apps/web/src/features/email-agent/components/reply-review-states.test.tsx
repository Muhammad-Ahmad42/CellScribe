import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { repliesFixtures } from "../mocks/replies.fixtures";
import { regulatorDesk } from "../mocks/reply-regulator";
import {
  bannerText,
  renderReply,
  setReplyControls,
  shownText,
} from "../mocks/reply-test-kit";
import { repliesService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const deniedTitle = testAccessWords().denied.title;
const UNKNOWN = "019a8dff-0000-7000-8000-000000000000";
const ready = () => screen.findByRole("heading", { level: 1 }, WAIT);
const withVariant = (name: string) => ({ variants: { emailAgent: name } });

function steps() {
  const release = screen.getByRole("region", { name: "Release" });
  return within(release).getAllByRole("listitem").map(shownText);
}

const DRAFTED = "Drafted 07:22Read-only queries on week 46 files";
const CHECKED = "Number check passed 07:226 of 6 figures match the source rows";

describe("F5 shows the send state", () => {
  beforeEach(() => setReplyControls());

  it.each([
    [
      "regulatorDeskSent",
      "Approved by you and sent at 08:14. The reply and its sources are kept in the audit log.",
      ["Approved by you 08:14", "Sent 08:14"],
    ],
    [
      "replySending",
      "Approved by you at 08:14. Sending the reply now.",
      ["Approved by you 08:14", "Sending 08:14"],
    ],
    [
      "replyRejected",
      "Rejected by you at 08:14 · needs a person to answer. Nothing was sent.",
      ["Rejected by you 08:14", "Not sent"],
    ],
    [
      "replyExpired",
      "Nobody decided this reply before its approval expired. Nothing was sent.",
      ["Expired 08:30"],
    ],
  ])("%s: its banner and steps", async (variant, banner, last) => {
    setReplyControls(withVariant(variant));
    renderReply();
    await ready();
    expect(bannerText()).toBe(banner);
    expect(steps()).toEqual([DRAFTED, CHECKED, ...last]);
    expect(
      screen.queryByRole("button", { name: "Approve and send" }),
    ).toBeNull();
  });

  it("replySendFailed: its banner and steps, with the way to the processing queue", async () => {
    setReplyControls(withVariant("replySendFailed"));
    renderReply();
    await ready();
    expect(bannerText()).toBe(
      "Not sent. Approved by you at 08:14; delivery failed after three tries. The reply stays here.Open the processing queue",
    );
    expect(steps().slice(2)).toEqual([
      "Approved by you 08:14",
      "Send failed 08:14",
    ]);
    expect(
      screen.getByRole("link", { name: "Open the processing queue" }),
    ).toHaveAttribute("href", expect.stringMatching(/\/email-agent\/jobs$/));
  });

  it("moves from sending to sent on a live reply.updated, and announces it", async () => {
    setReplyControls(withVariant("replySending"));
    renderReply();
    await ready();
    const reply = repliesFixtures.regulatorDeskSent;
    vi.spyOn(repliesService, "getReply").mockResolvedValue({
      reply,
      version: '"1"',
    });
    act(() =>
      emitMockLiveEvent({
        type: "reply.updated",
        resource_type: "reply",
        resource_id: reply.id,
        version: "1",
      }),
    );
    await vi.waitFor(
      () =>
        expect(bannerText()).toMatch(/^Approved by you and sent at 08:14\./),
      WAIT,
    );
    expect(steps().at(-1)).toBe("Sent 08:14");
    expect(screen.getByText("Reply sent.")).toBeInTheDocument();
  });
});

describe("F5 · Reply review, states", () => {
  beforeEach(() => setReplyControls());

  it("F5 marks partial data and missing causes", async () => {
    setReplyControls({ scenario: "partial" });
    renderReply();
    const health = await screen.findByRole(
      "link",
      { name: "Open data health" },
      WAIT,
    );
    expect(shownText(health.closest("div"))).toBe(
      "Partial data. 3 of 4 files loaded for 17 Nov; the reply is marked partial.Open data health",
    );
    expect(health).toHaveAttribute(
      "href",
      expect.stringMatching(
        /\/analyses\/loads\/019a8c39-5f76-7087-9198-d2a3b4c5d6e7$/,
      ),
    );
    expect(screen.getByText("No cause in the files")).toBeInTheDocument();
  });

  it("F5 shows the fallback's sentence and every fact's source", async () => {
    setReplyControls(withVariant("replyFallback"));
    renderReply();
    expect(
      await screen.findByText(
        /couldn't write this reply so every figure matches/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("button")
        .map((each) => each.getAttribute("aria-label")),
    ).toEqual([
      "99.31%, open its source",
      "0.62%, open its source",
      "3 cells, open its source",
      "97.8%, open its source",
      "98.4%, open its source",
      "98.9%, open its source",
    ]);
  });

  it("F5 shows loading with skeletons marked busy", async () => {
    setReplyControls({ scenario: "slow" });
    renderReply();
    expect(
      await screen.findByText("Loading the reply", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll('[aria-busy="true"]').length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("F5 shows the error with its reference, and Retry loads the reply", async () => {
    setReplyControls({ scenario: "error" });
    renderReply();
    expect(
      await screen.findByText("Couldn't load this reply", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Reference /)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Reply review" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Release" })).toBeNull();
    const read = vi.spyOn(repliesService, "getReply");
    read.mockResolvedValueOnce({ reply: regulatorDesk, version: '"1"' });
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole(
        "heading",
        { level: 1, name: "Reply to the regulator desk" },
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("F5 shows access denied on a 403", async () => {
    setReplyControls({ scenario: "no_permission" });
    renderReply();
    expect(await screen.findByText(deniedTitle, {}, WAIT)).toBeInTheDocument();
  });

  it("F5 shows not found on a 404", async () => {
    renderReply({ replyId: UNKNOWN });
    expect(
      await screen.findByRole("heading", { name: "Page not found" }, WAIT),
    ).toBeInTheDocument();
  });

  it("F5 hides the reply when access is lost while it is open", async () => {
    renderReply();
    await ready();
    act(() => setMockControls({ scenario: "no_permission" }));
    expect(await screen.findByText(deniedTitle, {}, WAIT)).toBeInTheDocument();
    expect(screen.queryByText("6 of 6 figures match")).toBeNull();
  });
});
// Unit tests of F5's states (F5 §8): each send state's banner and steps, the live send, partial, fallback, loading, errors and access.

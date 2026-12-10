import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
const mvp = (emailAgent: string) =>
  setReplyControls({ release: "mvp", variants: { emailAgent } });

const approve = () =>
  screen.findByRole("button", { name: "Approve and send" }, WAIT);

describe("F5 reviews internal and complaint replies at release MVP", () => {
  beforeEach(() => setReplyControls());

  it.each([
    ["analysisHeld", "Reply", "Analysis replies: a reviewer approves first."],
    [
      "complaintUnassigned",
      "Complaint reply",
      "Complaint replies: a manager approves.",
    ],
  ])(
    "%s decides at once, with no confirmation",
    async (variant, kind, rule) => {
      mvp(variant);
      const sent = vi.spyOn(repliesService, "decide");
      renderReply();
      const button = await approve();
      expect(screen.getByText(kind)).toBeInTheDocument();
      expect(bannerText()).toBe(
        `${rule} You are the named approver. Nothing is sent until you approve.`,
      );
      await userEvent.setup().click(button);
      await vi.waitFor(
        () =>
          expect(bannerText()).toMatch(/^Approved by you and sent at 08:40/),
        WAIT,
      );
      expect(sent).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("dialog")).toBeNull();
    },
  );

  it("an external reply shows not found", async () => {
    mvp("");
    renderReply();
    expect(
      await screen.findByRole("heading", { name: "Page not found" }, WAIT),
    ).toBeInTheDocument();
  });

  it.each([
    [
      "complaintRiverside",
      "Waiting for Care lead 1 hComplaint replies: the care lead approves",
    ],
    [
      "complaintUnassigned",
      "Waiting for you 1 hComplaint replies: a manager approves",
    ],
  ])("a complaint reply tells one story: %s", async (variant, waiting) => {
    mvp(variant);
    renderReply();
    await screen.findByRole("heading", { level: 1 }, WAIT);
    const release = screen.getByRole("region", { name: "Release" });
    const steps = within(release).getAllByRole("listitem").map(shownText);
    expect(steps).toEqual([
      "Drafted 07:22Read-only queries on 17 Nov files",
      "Number check passed 07:22No figures in the reply",
      waiting,
      "Send",
    ]);
    expect(screen.queryByText(/of \d+ figures/)).toBeNull();
    expect(screen.getByText("C", { exact: true })).toBeInTheDocument();
  });

  it("names an approver inside a sentence without its capital article", async () => {
    setReplyControls({ rolePreset: "reviewer" });
    renderReply();
    await screen.findByRole("heading", { level: 1 }, WAIT);
    expect(bannerText()).toBe(
      "External reply: a manager approves. Waiting for a manager since 08:00. Nothing is sent until they approve.",
    );
    const release = screen.getByRole("region", { name: "Release" });
    expect(
      within(release).getByText("Waiting for a manager"),
    ).toBeInTheDocument();
  });
});
// Unit tests of F5 by kind (F5 AC3, AC11): internal and complaint replies at MVP, what a complaint reply says, and who it waits for.

import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { problemFixtures } from "@/lib/mock";
import { setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { waitingForYouLong } from "../mocks/approval-long-list";
import {
  approvalsScreen,
  renderApprovals,
  setApprovalControls,
  testAccess,
} from "../mocks/approvals-test-kit";
import { approvalsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/approvals",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const long = { variants: { approvals: "long" } };

const cards = (count: number) =>
  vi.waitFor(
    () => expect(screen.getAllByRole("article")).toHaveLength(count),
    WAIT,
  );

const more = () => screen.findByRole("button", { name: "Show more" }, WAIT);

describe("E7 · Approvals, states", () => {
  beforeEach(() => setApprovalControls());

  it.each([
    [
      "",
      "Nothing waits for you",
      "When a note, reply or pack needs your approval, it appears here.",
    ],
    [
      "?tab=waiting-for-others",
      "Nothing waits for anyone else",
      "Items waiting for other approvers appear here.",
    ],
    [
      "?tab=decided-today",
      "Nothing decided today",
      "Approvals and rejections from today appear here.",
    ],
  ])("E7 shows its empty states: %s", async (search, title, line) => {
    setApprovalControls({ scenario: "empty" });
    renderApprovals(approvalsScreen, { search });
    expect(await screen.findByText(title, {}, WAIT)).toBeInTheDocument();
    expect(screen.getByText(line)).toBeInTheDocument();
  });

  it("E7 leads from an empty Waiting for you to Waiting for others", async () => {
    setApprovalControls({ scenario: "empty" });
    renderApprovals(approvalsScreen);
    await userEvent
      .setup()
      .click(
        await screen.findByRole(
          "button",
          { name: "Show waiting for others" },
          WAIT,
        ),
      );
    expect(
      await screen.findByText("Nothing waits for anyone else", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("E7 shows the filtered empty state for a zero chip, and Show all types clears it", async () => {
    renderApprovals(approvalsScreen, { search: "?type=reply" });
    expect(
      await screen.findByText("No replies wait for you", {}, WAIT),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Show all types" }));
    await cards(3);
  });

  it.each(["", "?tab=waiting-for-others", "?tab=decided-today"])(
    "E7 shows the error in the panel when the summary fails, with no count, chip or skeleton left: %s",
    async (search) => {
      vi.spyOn(approvalsService, "getSummary").mockRejectedValueOnce(
        problemFixtures.timeout,
      );
      renderApprovals(approvalsScreen, { search });
      expect(
        await screen.findByText("Couldn't load approvals", {}, WAIT),
      ).toBeInTheDocument();
      expect(
        screen.getByText("The request timed out. Nothing was lost."),
      ).toBeInTheDocument();
      await screen.findByText("Email agent level: Advise", {}, WAIT);
      expect(
        screen.getAllByRole("tab").map((each) => each.textContent),
      ).toEqual(["Waiting for you", "Waiting for others", "Decided today"]);
      expect(screen.queryByRole("group")).toBeNull();
      expect(document.querySelector(".animate-skeleton")).toBeNull();
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Retry" }));
      expect(
        await screen.findByRole(
          "tab",
          { name: /^Waiting for you,\s?3$/ },
          WAIT,
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText("Couldn't load approvals")).toBeNull();
    },
  );

  it("E7 shows the error in the panel when the list fails, the counts kept, and Retry loads it", async () => {
    vi.spyOn(approvalsService, "list").mockRejectedValueOnce(
      problemFixtures.timeout,
    );
    renderApprovals(approvalsScreen);
    expect(
      await screen.findByText("Couldn't load approvals", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("tab", { name: /^Waiting for you,\s?3$/ }, WAIT),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    await cards(3);
  });

  it("E7 keeps no skeleton pulsing when every read fails", async () => {
    setApprovalControls({ scenario: "error" });
    renderApprovals(approvalsScreen);
    expect(
      await screen.findByText("Couldn't load approvals", {}, WAIT),
    ).toBeInTheDocument();
    await screen.findByText("Couldn't load who approves what", {}, WAIT);
    expect(document.querySelector(".animate-skeleton")).toBeNull();
  });

  it("E7 fails the side card alone while the list works", async () => {
    setApprovalControls({ variants: { approvals: "rulesError" } });
    renderApprovals(approvalsScreen);
    expect(
      await screen.findByText("Couldn't load who approves what", {}, WAIT),
    ).toBeInTheDocument();
    expect(await screen.findAllByRole("article")).toHaveLength(3);
  });

  it("E7 loads more approvals", async () => {
    setApprovalControls(long);
    renderApprovals(approvalsScreen);
    await cards(50);
    await userEvent.setup().click(await more());
    await cards(80);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("E7 finishes Show more when a live event refreshes the list meanwhile", async () => {
    setApprovalControls(long);
    renderApprovals(approvalsScreen);
    await cards(50);
    const { list } = approvalsService;
    const held = Promise.withResolvers<void>();
    const read = vi
      .spyOn(approvalsService, "list")
      .mockImplementation(async (workspaceId, query) => {
        const page = await list(workspaceId, query);
        if (query.cursor) await held.promise;
        return page;
      });
    await userEvent.setup().click(await more());
    act(() =>
      emitMockLiveEvent({
        type: "approval.decided",
        resource_type: "approval",
        resource_id: waitingForYouLong[0]?.id ?? "",
        version: "approved",
      }),
    );
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(2), WAIT);
    await act(async () => void (await read.mock.results[1]?.value));
    read.mockRestore();
    held.resolve();
    await cards(79);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    const titles = screen
      .getAllByRole("article")
      .map((card) => card.getAttribute("aria-labelledby"));
    expect(new Set(titles).size).toBe(79);
  });

  it("E7 says when more approvals can't load, and Retry loads them", async () => {
    setApprovalControls(long);
    renderApprovals(approvalsScreen);
    await cards(50);
    const { list } = approvalsService;
    vi.spyOn(approvalsService, "list").mockImplementationOnce(() =>
      Promise.reject(new Error("the network is down")),
    );
    const user = userEvent.setup();
    await user.click(await more());
    expect(
      await screen.findByText("Couldn't load more approvals", {}, WAIT),
    ).toBeInTheDocument();
    vi.mocked(approvalsService.list).mockImplementation(list);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await cards(80);
  });

  it("E7 opens A8 in place when its reads answer 403", async () => {
    setApprovalControls({ scenario: "no_permission" });
    renderApprovals(approvalsScreen);
    expect(
      await screen.findByText(testAccess.denied.title, {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("E7 replaces what it shows with A8 when access is lost while it is open", async () => {
    renderApprovals(approvalsScreen);
    await cards(3);
    act(() => setMockControls({ scenario: "no_permission" }));
    expect(
      await screen.findByText(testAccess.denied.title, {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.queryByRole("article")).toBeNull();
  });
});
// Unit tests of E7's states (E7 §8, §13): each panel's empty form, errors with Retry, Show more, refreshed meanwhile or failing, and A8.

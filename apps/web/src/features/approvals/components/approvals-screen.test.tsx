import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";

import { approvalItem, noteOnNr04122 } from "../mocks/approval-items";
import {
  approvalsScreen,
  meFor,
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
const HIDDEN = /external repl|compliance pack|ticket|change draft|network/i;
const tab = (name: RegExp) => screen.findByRole("tab", { name }, WAIT);

async function shownRows() {
  const table = await screen.findByRole("table", {}, WAIT);
  return within(table).getAllByRole("row").slice(1);
}

describe("E7 · Approvals", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setApprovalControls());

  it("E7 shows the board's default state", async () => {
    renderApprovals(approvalsScreen);
    expect(await tab(/^Waiting for you,\s?3$/)).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(await tab(/^Waiting for others,\s?4$/)).toBeInTheDocument();
    const cards = await screen.findAllByRole("article", {}, WAIT);
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("Number check 5 of 5 · waiting 2 h");
    expect(cards[2]).toHaveTextContent("12 tables · built 06:45");
    expect(cards[2]).toHaveTextContent(
      "built 06:45, Asia/Riyadh time · waiting 15 min",
    );
    expect(
      await screen.findByText("Email agent level: Advise", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Approve and send the external reply to regulator desk",
      }),
    ).toBeInTheDocument();
  });

  it("E7 hides the V1 and V2 types at release MVP: tabs, chips, cards, rows and rules", async () => {
    const controls = { release: "mvp" as const };
    setApprovalControls(controls);
    renderApprovals(approvalsScreen, { me: meFor(controls) });
    expect(await tab(/^Waiting for you,\s?1$/)).toBeInTheDocument();
    const others = await tab(/^Waiting for others,\s?3$/);
    const decided = await tab(/^Decided today,\s?4$/);
    await userEvent
      .setup()
      .click(screen.getByRole("combobox", { name: "Filter by type" }));
    expect(
      (await screen.findAllByRole("option")).map((each) => each.textContent),
    ).toEqual([
      "All types",
      "Notes · 1",
      "Replies · 0",
      "Complaint replies · 0",
    ]);
    await userEvent.setup().keyboard("{Escape}");
    expect(await screen.findAllByRole("article", {}, WAIT)).toHaveLength(1);
    const rules = await screen.findByRole("complementary");
    expect(await within(rules).findAllByRole("term", {}, WAIT)).toHaveLength(3);
    expect(rules).not.toHaveTextContent(HIDDEN);
    const user = userEvent.setup();
    for (const [each, count] of [
      [others, 3],
      [decided, 4],
    ] as const) {
      await user.click(each);
      const rows = await shownRows();
      expect(rows).toHaveLength(count);
      for (const row of rows) expect(row).not.toHaveTextContent(HIDDEN);
    }
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("E7 disables an action the item does not allow", async () => {
    setApprovalControls({ variants: { approvals: "approveNotAllowed" } });
    renderApprovals(approvalsScreen);
    const approve = await screen.findByRole(
      "button",
      { name: "Approve the compliance pack for week 46" },
      WAIT,
    );
    expect(approve).toHaveAttribute("aria-disabled", "true");
    await userEvent.setup().hover(approve);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Managers approve compliance packs",
    );
  });

  it("E7 disables Review, with its reason, when the role can't open the item's page", async () => {
    const me = meFor();
    const workspaces = me.workspaces.map((each) => ({
      ...each,
      capabilities: each.capabilities.filter((name) => name !== "issues.read"),
    }));
    renderApprovals(approvalsScreen, { me: { ...me, workspaces } });
    const review = await screen.findByRole(
      "button",
      { name: "Review the note on NR_0412_2" },
      WAIT,
    );
    expect(review).toHaveAttribute("aria-disabled", "true");
    await userEvent.setup().hover(review);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Your role can't open this page.",
    );
  });

  it.each(["engineer", "viewer"])(
    "E7 shows view only without a decide capability: %s",
    async (rolePreset) => {
      setApprovalControls({ rolePreset });
      renderApprovals(approvalsScreen, { me: meFor({ rolePreset }) });
      expect(
        await screen.findByText("View only.", {}, WAIT),
      ).toBeInTheDocument();
      expect(
        await screen.findByText("Nothing waits for you", {}, WAIT),
      ).toBeInTheDocument();
    },
  );

  it("E7 lists for a reviewer only what a reviewer may decide", async () => {
    const controls = { rolePreset: "reviewer" };
    setApprovalControls(controls);
    renderApprovals(approvalsScreen, { me: meFor(controls) });
    expect(await tab(/^Waiting for you,\s?1$/)).toBeInTheDocument();
    const cards = await screen.findAllByRole("article", {}, WAIT);
    expect(cards.map((card) => card.getAttribute("aria-labelledby"))).toEqual([
      `approval-title-${noteOnNr04122.id}`,
    ]);
  });

  it("E7 shows a card for a type that has no chip", async () => {
    const report = approvalItem({
      ...noteOnNr04122,
      subject_type: "report",
      title: "Daily report · North region",
      label: "North region",
    });
    vi.spyOn(approvalsService, "list").mockResolvedValue({
      checked_at: "2026-11-18T05:40:00Z",
      data: [report],
      next_cursor: null,
    });
    renderApprovals(approvalsScreen, { search: "?type=report" });
    expect(
      await screen.findByRole(
        "button",
        { name: "Approve the report for North region" },
        WAIT,
      ),
    ).toBeInTheDocument();
  });
});
// Unit tests of E7 (E7 §13): the default state, release MVP, withheld actions, Review without its page, roles and a type with no chip.

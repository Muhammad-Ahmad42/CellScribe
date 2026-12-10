import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { noteOnNr04122, regulatorDeskReply } from "../mocks/approval-items";
import {
  approvalsScreen,
  renderApprovals,
  setApprovalControls,
} from "../mocks/approvals-test-kit";
import type { Approval } from "../schemas/approval-schema";
import { approvalsService } from "../services";
import { decide } from "../store/approval-actions";
import {
  createApprovalListStore,
  createMoreStore,
} from "../store/approvals-store";

const live = vi.hoisted(() => ({ sources: [] as string[] }));

vi.mock("@/config/data-source", () => ({
  sourceOf: (key: string) => (live.sources.includes(key) ? "http" : "mock"),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/approvals",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const SEND = "Approve and send the external reply to regulator desk";
const NOTE = "Approve the note on NR_0412_2";
const BUILDS = [["approvals"], ["emailAgent"], ["approvals", "emailAgent"]];

const send = () => screen.findByRole("button", { name: SEND }, WAIT);

describe("E7 and O6, which confirms external sends", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => {
    live.sources = [];
    setApprovalControls();
  });

  it.each(BUILDS.map((sources) => [sources.join(" and "), sources] as const))(
    "E7 can't approve an external reply with %s live: disabled with its reason, and nothing is sent",
    async (_name, sources) => {
      live.sources = sources;
      const sent = vi.spyOn(approvalsService, "decide");
      const user = userEvent.setup();
      renderApprovals(approvalsScreen);
      expect(await send()).toHaveAttribute("aria-disabled", "true");
      await user.hover(await send());
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "External replies can't be sent from here yet.",
      );
      await user.click(await send());
      expect(sent).not.toHaveBeenCalled();
    },
  );

  it("E7 still rejects an external reply, and approves a note, on live data", async () => {
    live.sources = ["approvals", "emailAgent"];
    renderApprovals(approvalsScreen);
    expect(
      await screen.findByRole(
        "button",
        { name: "Reject the external reply to regulator desk" },
        WAIT,
      ),
    ).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("button", { name: NOTE })).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("E7 confirms the external reply with O6 on mock data: nothing is decided until it is confirmed", async () => {
    const sent = vi.spyOn(approvalsService, "decide");
    const user = userEvent.setup();
    renderApprovals(approvalsScreen);
    expect(await send()).not.toHaveAttribute("aria-disabled");
    await user.click(await send());
    const dialog = await screen.findByRole("dialog", {}, WAIT);
    expect(sent).not.toHaveBeenCalled();
    await user.click(
      await within(dialog).findByRole(
        "button",
        { name: /^Approve and send the reply to / },
        WAIT,
      ),
    );
    expect(
      await screen.findByText(
        "External reply approved · regulator desk",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    await user.click(
      await screen.findByRole("tab", { name: /^Decided today,\s?5$/ }, WAIT),
    );
    const table = await screen.findByRole("table", {}, WAIT);
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent(
      "Approved and sent",
    );
  });
});

describe("E7's decide action", () => {
  const act = (item: Approval, decision: "approved" | "rejected") => {
    const key = { view: "waiting_for_you", type: null, limit: 50 } as const;
    const list = createApprovalListStore(NORTH.id, key, createMoreStore());
    const hash = { content_hash: item.content_hash };
    return decision === "approved"
      ? decide(list, NORTH.id, item, { decision, ...hash })
      : decide(list, NORTH.id, item, {
          decision,
          reason_code: "other",
          ...hash,
        });
  };

  beforeEach(() => setApprovalControls());

  it("refuses to approve a held external reply, sending no request", async () => {
    live.sources = ["emailAgent"];
    const sent = vi.spyOn(approvalsService, "decide");
    const outcome = await act(regulatorDeskReply, "approved");
    expect(outcome).toMatchObject({ ok: false, error: { kind: "permission" } });
    expect(sent).not.toHaveBeenCalled();
  });

  it("passes its rejection, another item's approval, and its approval on mock data", async () => {
    live.sources = ["emailAgent"];
    expect(await act(regulatorDeskReply, "rejected")).toMatchObject({
      ok: true,
    });
    expect(await act(noteOnNr04122, "approved")).toMatchObject({ ok: true });
    live.sources = [];
    setApprovalControls();
    expect(await act(regulatorDeskReply, "approved")).toMatchObject({
      ok: true,
    });
  });
});
// Unit tests of E7's external replies until O6 (E7 AC6, batch 3.4): held by the buttons and the store action in live and mixed builds.

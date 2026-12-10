import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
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
const CHANGED = "This item changed since you opened it.";
const NEW_HASH = "sha256:0f0f";

const approve = () =>
  screen.findByRole("button", { name: `Approve ${NOTE}` }, WAIT);

const changeNote = () =>
  act(() =>
    emitMockLiveEvent({
      type: "approval.requested",
      resource_type: "approval",
      resource_id: noteOnNr04122.id,
      version: NEW_HASH,
    }),
  );

const force = (variant: string | null) =>
  act(() =>
    setMockControls({ variants: variant ? { approvals: variant } : {} }),
  );

async function approveNote(variant?: string) {
  if (variant) setApprovalControls({ variants: { approvals: variant } });
  const sent = vi.spyOn(approvalsService, "decide");
  const read = vi.spyOn(approvalsService, "list");
  const user = userEvent.setup();
  renderApprovals(approvalsScreen);
  await user.click(await approve());
  const call = (index: number) => {
    const [, id, body, options] = sent.mock.calls[index] ?? [];
    return { id, hash: body?.content_hash, key: options?.idempotencyKey };
  };
  return { user, sent, read, call };
}

describe("E7 decides an item", () => {
  beforeEach(() => setApprovalControls());

  it("E7 approves an item and moves it to decided today: one decision, with its hash and a key", async () => {
    const { user, sent, call } = await approveNote();
    expect(
      await screen.findByText("Note approved · NR_0412_2", {}, WAIT),
    ).toBeInTheDocument();
    expect(sent).toHaveBeenCalledTimes(1);
    expect(call(0)).toEqual({
      id: noteOnNr04122.id,
      hash: noteOnNr04122.content_hash,
      key: expect.stringMatching(/^[\da-f-]{36}$/),
    });
    expect(screen.getAllByRole("article")).toHaveLength(2);
    const decided = await screen.findByRole(
      "tab",
      { name: /^Decided today,\s?5$/ },
      WAIT,
    );
    await user.click(decided);
    const table = await screen.findByRole("table", {}, WAIT);
    const row = within(table).getAllByRole("row")[1];
    expect(row).toHaveTextContent("Note · NR_0412_2");
    expect(row).toHaveTextContent("You");
    expect(row).toHaveTextContent("08:40");
  });

  it.each([
    [
      "decisionAlreadyDecided",
      `Already decided: ${NOTE}. The list is up to date.`,
      true,
    ],
    [
      "decisionGone",
      "The note on NR_0412_2 no longer exists. The list is up to date.",
      true,
    ],
    ["decisionForbidden", `You don't have access to decide ${NOTE}.`, true],
    [
      "decisionRateLimited",
      "Too many requests. Try again in 30 seconds.",
      false,
    ],
    [
      "decisionTimeout",
      `Couldn't approve ${NOTE}. The request timed out.`,
      false,
    ],
  ])(
    "E7 handles a failed decision: %s says so, and the list reloads only when it must",
    async (variant, copy, reloads) => {
      const { read } = await approveNote(variant);
      expect(await screen.findByText(copy, {}, WAIT)).toBeInTheDocument();
      expect(read).toHaveBeenCalledTimes(reloads ? 2 : 1);
    },
  );

  it("E7 disables Approve after a 403, with the roles that may", async () => {
    await preloadTooltip();
    const { user } = await approveNote("decisionForbidden");
    await vi.waitFor(
      async () =>
        expect(await approve()).toHaveAttribute("aria-disabled", "true"),
      WAIT,
    );
    await user.hover(await approve());
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Needs the Reviewer or Manager role.",
    );
  });

  it("E7 shows the changed banner after a 412, and the next press sends the hash now shown", async () => {
    const { user, read, call } = await approveNote("decisionChanged");
    expect(await screen.findByText(CHANGED, {}, WAIT)).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
    force(null);
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(3), WAIT);
    changeNote();
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(4), WAIT);
    await act(async () => void (await read.mock.results[3]?.value));
    await user.click(await approve());
    await screen.findByText("Note approved · NR_0412_2", {}, WAIT);
    expect(call(1).hash).toBe(NEW_HASH);
  });

  it("E7 retries a timed-out decision with the same item, hash and key, whatever tab is open by then", async () => {
    const { user, call } = await approveNote("decisionTimeout");
    const retry = await screen.findByRole("button", { name: "Retry" }, WAIT);
    await user.click(screen.getByRole("combobox", { name: "Filter by type" }));
    await user.click(
      await screen.findByRole("option", { name: /^External replies/ }),
    );
    force(null);
    await user.click(retry);
    await screen.findByText("Note approved · NR_0412_2", {}, WAIT);
    expect(call(1)).toEqual(call(0));
  });

  it("E7 never signs a new hash on Retry: it shows the changed banner and sends nothing", async () => {
    const { user, sent } = await approveNote("decisionTimeout");
    const retry = await screen.findByRole("button", { name: "Retry" }, WAIT);
    changeNote();
    await vi.waitFor(
      () => expect(vi.mocked(approvalsService.list).mock.calls.length).toBe(2),
      WAIT,
    );
    await user.click(retry);
    expect(await screen.findByText(CHANGED, {}, WAIT)).toBeInTheDocument();
    expect(sent).toHaveBeenCalledTimes(1);
  });
});
// Unit tests of E7's decisions (E7 AC5, AC8): one request with its hash and key, each failure's copy and reload, Retry never re-signing.

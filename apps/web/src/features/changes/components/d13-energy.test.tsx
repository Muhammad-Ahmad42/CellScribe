import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { RouteGate } from "@/components/layout/route-gate";
import { SessionProvider } from "@/lib/session";

import {
  energyRow,
  energyTable,
  openEnergy,
  setEnergyControls,
  WAIT,
  WS,
} from "../mocks/energy-test-kit";
import { energyService } from "../services";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const PROPOSAL = "019a8d27-8172-73a4-95b6-2b3c4d5e6f78";

afterEach(() => {
  cleanup();
  push.mockClear();
  vi.restoreAllMocks();
});

const review = (cell: string) =>
  screen
    .findAllByRole("complementary", { name: cell }, WAIT)
    .then((cards) => cards.at(-1) as HTMLElement);

async function choose(
  user: ReturnType<typeof openEnergy>["user"],
  cell: string,
) {
  const row = await energyRow(cell);
  await user.click(within(row).getByRole("button", { name: "Review" }));
  return review(cell);
}

describe("D13 energy-saving advisor", () => {
  it("D13 is not found with the flag off", async () => {
    setEnergyControls({ controls: { release: "v1" } });
    render(
      <SessionProvider>
        <RouteGate
          id="changes.energySavings"
          page="Energy-saving advisor"
          words={testAccessWords()}
        >
          <p>advisor</p>
        </RouteGate>
      </SessionProvider>,
    );
    const heading = testAccessWords().notFound.title;
    expect(await screen.findByText(heading, {}, WAIT)).toBeTruthy();
    expect(screen.queryByText("advisor")).toBeNull();
  });

  it("D13 lists energy candidates", async () => {
    openEnergy();
    const row = await energyRow("NR_0412_2");
    expect(row.textContent).toContain("Site 0412");
    expect(row.textContent).toContain("01:00 to 05:00 · Mon to Sun");
    expect(row.textContent).toContain("Sleep-mode candidate");
    expect(row.textContent).toContain("Drop rate");
    expect(row.textContent).toContain("Holds");
    expect(screen.getByText(/Data to 17 Nov 2026 · 23:00/)).toBeTruthy();
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("D13 reviews a candidate", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openEnergy({ onUrlUpdate });
    const card = await choose(user, "NR_0412_2");
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toContain("candidate=");
    expect(card.textContent).toContain("Stays below 1.0%");
    expect(card.textContent).toContain("0.4%");
    expect(card.textContent).toContain("Nothing is changed on the network.");
    expect(screen.getByText("Showing NR_0412_2")).toBeTruthy();
    const row = await energyRow("NR_0412_2");
    expect(row.getAttribute("aria-selected")).toBe("true");
  });

  it("D13 sends a candidate for approval", async () => {
    const post = vi.spyOn(energyService, "createChangeProposal");
    const { user } = openEnergy();
    const card = await choose(user, "NR_0412_2");
    await user.click(
      within(card).getByRole("button", { name: "Send for approval" }),
    );
    expect(
      await screen.findByText("Sent for approval · NR_0412_2", {}, WAIT),
    ).toBeTruthy();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0]?.[2].idempotencyKey).toBeTruthy();
    expect(push).toHaveBeenCalledWith(`/w/${WS}/change-proposals/${PROPOSAL}`);
  });

  it("D13 shows the banner for a proposal that already exists", async () => {
    const { user } = openEnergy({ variant: "energyProposalExists" });
    const card = await choose(user, "NR_0412_2");
    await user.click(
      within(card).getByRole("button", { name: "Send for approval" }),
    );
    const line = "A proposal for this candidate already exists.";
    expect(await screen.findAllByText(line, {}, WAIT)).not.toHaveLength(0);
    const open = screen.getAllByRole("button", { name: "Open proposal" });
    await user.click(open.at(-1) as HTMLElement);
    expect(push).toHaveBeenCalledWith(`/w/${WS}/change-proposals/${PROPOSAL}`);
  });

  it("D13 shows a failed send and a rate limit as alerts", async () => {
    const { user } = openEnergy({ variant: "energySendFails" });
    const card = await choose(user, "NR_0412_2");
    await user.click(
      within(card).getByRole("button", { name: "Send for approval" }),
    );
    expect(
      await screen.findByText("Couldn't send for approval", {}, WAIT),
    ).toBeTruthy();
    cleanup();
    const next = openEnergy({ variant: "energySendRateLimited" });
    const again = await choose(next.user, "NR_0412_2");
    await next.user.click(
      within(again).getByRole("button", { name: "Send for approval" }),
    );
    const line = "Too many requests. Try again in 30 seconds.";
    expect(await screen.findByText(line, {}, WAIT)).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("D13 explains the disabled send action", async () => {
    const { user } = openEnergy({ controls: { rolePreset: "manager" } });
    const card = await choose(user, "NR_0412_2");
    const send = within(card).getByRole("button", {
      name: "Send for approval",
    });
    expect(send.getAttribute("aria-disabled")).toBe("true");
    expect(card.textContent).toContain(
      "Engineers send candidates for approval",
    );
  });

  it("D13 never shows a missing guardrail as zero", async () => {
    const { user } = openEnergy();
    const card = await choose(user, "NR_0174_1");
    const row = within(card)
      .getAllByRole("row")
      .find((each) => each.textContent?.includes("Accessibility"));
    expect(row?.textContent).toContain("Not measured");
    expect(row?.textContent).toContain("No data for this KPI.");
    expect(row?.lastElementChild?.textContent).toBe("—");
  });

  it("D13 sorts by cell name and keeps the choice in the address", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openEnergy({ onUrlUpdate });
    const table = await energyTable();
    await user.click(within(table).getByRole("button", { name: "Cell" }));
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toContain("sort=-cell");
  });
});
// Tests D13's list, review, send, its refusals, the disabled reason, a missing guardrail, the sort and the flag.

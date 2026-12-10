import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  holdReferenceMorning,
  renderPacks,
  resetPacks,
  testComplianceWords,
  WS,
} from "../mocks/compliance-test-kit";
import { PACK_IDS } from "../mocks/compliance-packs.fixtures";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };
const words = testComplianceWords();

beforeEach(() => {
  resetPacks();
  holdReferenceMorning();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  resetPacks();
});

const main = () =>
  screen.findByRole(
    "region",
    { name: /^Week 46 · availability and call drops/ },
    WAIT,
  );

describe("G3 Compliance packs", () => {
  it("G3 selects a pack through the URL", async () => {
    renderPacks(WS, `?pack=${PACK_IDS.week45}`);
    const nav = await screen.findByRole("navigation", { name: "Packs" }, WAIT);
    const current = within(nav).getAllByRole("link", { current: "page" });
    expect(current[0]).toHaveTextContent("Week 45");
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
  });

  it("G3 says when a pack no longer exists", async () => {
    renderPacks(WS, "?pack=019a8e50-0000-7000-8000-000000000000");
    expect(
      await screen.findByText("That pack no longer exists", {}, WAIT),
    ).toBeVisible();
  });

  it("G3 shows each KPI against its threshold", async () => {
    renderPacks(WS);
    const card = within(
      await screen.findByRole("region", { name: "Regulator KPIs" }, WAIT),
    );
    const table = card.getByRole("table", {
      name: "Regulator KPIs against their thresholds",
    });
    expect(within(table).getByText("≥ 99.0%")).toBeVisible();
    expect(within(table).getByText("98.4%")).toBeVisible();
    expect(
      within(table).getAllByText(
        "No result: Too few days of data in the period",
      ).length,
    ).toBeGreaterThan(0);
    expect(within(table).queryByText(/^0(\.0)?%$/)).toBeNull();
  });

  it("G3 marks a KPI below its threshold", async () => {
    renderPacks(WS);
    const card = within(
      await screen.findByRole("region", { name: "Regulator KPIs" }, WAIT),
    );
    const row = card.getAllByRole("row")[1] as HTMLElement;
    expect(within(row).getByText("Below the threshold")).toBeVisible();
    expect(
      within(row).getByText("0.6 points below the threshold"),
    ).toBeTruthy();
  });

  it("G3 pages through the cells", async () => {
    const user = userEvent.setup();
    renderPacks(WS);
    const card = within(
      await screen.findByRole(
        "region",
        { name: "Cells pulling the average down" },
        WAIT,
      ),
    );
    await card.findByText("Showing 10 of 37 cells", {}, WAIT);
    expect(card.getAllByText("NR_0388_1").length).toBeGreaterThan(0);
    await user.click(card.getByRole("button", { name: "Show more cells" }));
    await card.findByText("Showing 20 of 37 cells", {}, WAIT);
  });

  it("G3 shows its empty and error states", async () => {
    resetPacks({ scenario: "empty" });
    renderPacks(WS);
    expect(await screen.findByText(words.empty.title, {}, WAIT)).toBeVisible();
    cleanup();
    resetPacks({ scenario: "error" });
    renderPacks(WS);
    expect(await screen.findByText(words.errors.list, {}, WAIT)).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });

  it("G3 shows each pack state", async () => {
    const cases = [
      ["packDraft", "This pack is a draft."],
      ["packRejected", /rejected this pack/],
      ["packSent", /Sent on/],
      ["packExpired", "Nobody decided before this pack expired."],
      ["packGenerating", "CellScribe is building this pack."],
      ["packFailed", "This pack couldn't be built."],
    ] as const;
    for (const [variant, text] of cases) {
      resetPacks({ variants: { reports: variant } });
      renderPacks(WS, `?pack=${PACK_IDS.week46}`);
      await main();
      expect(await screen.findByText(text, {}, WAIT)).toBeVisible();
      cleanup();
    }
  });

  it("G3 blocks a note with a held-back figure", async () => {
    resetPacks({ variants: { reports: "packFigureHeld" } });
    renderPacks(WS);
    await main();
    expect(await screen.findByText(/Held back: 97.1%/, {}, WAIT)).toBeVisible();
    const approve = screen.getByRole("button", { name: /Approve and send/ });
    expect(approve).toHaveAttribute("aria-disabled", "true");
    expect(approve).toHaveAccessibleDescription(words.note.heldReason);
  });

  it("G3 is hidden with its flag off", async () => {
    resetPacks({ release: "mvp" });
    renderPacks(WS);
    expect(await screen.findByText(/Page not found/i, {}, WAIT)).toBeVisible();
  });
});
// Tests of G3 Compliance packs (G3 §13): the list, KPIs, cells, pack states, held figures and the flag.

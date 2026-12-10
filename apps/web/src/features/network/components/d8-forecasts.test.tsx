import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { FORECAST_SOUTH_CLUSTER_ID } from "../mocks/forecast-groups.fixtures";
import {
  forecastRows,
  holdReferenceMorning,
  openForecasts,
  tableFrame,
  trendCard,
  WAIT,
} from "../mocks/forecast-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const rows = forecastRows;

describe("D8 · Capacity forecast", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D8 lists cells by weeks until congestion", async () => {
    openForecasts();
    const frame = await tableFrame();
    const [table] = await within(frame).findAllByRole("table", {}, WAIT);
    const heads = within(table as HTMLElement).getAllByRole("columnheader");
    expect(heads.map((head) => head.textContent)).toEqual([
      "Cell",
      "Weeks to congestion",
      "Trend",
      "Now vs limit",
      "Next hour",
    ]);
    const [first] = rows(frame);
    expect(first).toHaveTextContent("NR_0291_3");
    expect(first).toHaveTextContent("4 weeks");
    expect(first).toHaveTextContent("around 15 Dec 2026");
    expect(first).toHaveTextContent("38 Mbps vs 30 Mbps");
    const weeks = rows(frame).flatMap((row) => {
      const match = /(\d+) weeks?/.exec(row.textContent ?? "");
      return match ? [Number(match[1])] : [];
    });
    expect(weeks).toEqual([...weeks].sort((a, b) => a - b));
    expect(within(frame).getByText("Showing 50 of 60 cells")).toBeVisible();
  });

  it("D8 filters by group through the address", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openForecasts({ onUrlUpdate });
    const frame = await tableFrame();
    await within(frame).findAllByRole("table", {}, WAIT);
    await user.click(within(frame).getByRole("combobox", { name: "Group" }));
    await user.click(
      await screen.findByRole("option", { name: "South cluster" }),
    );
    const last = onUrlUpdate.mock.lastCall?.[0] as { queryString: string };
    expect(last.queryString).toBe(`?group=${FORECAST_SOUTH_CLUSTER_ID}`);
    await within(frame).findByText(
      "Cells by weeks until congestion, South cluster",
      {},
      WAIT,
    );
  });

  it("D8 shows the trend behind the chosen cell", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openForecasts({ onUrlUpdate });
    const card = await trendCard("NR_0291_3");
    expect(card).toHaveTextContent("4 weeks");
    expect(card).toHaveTextContent(
      "until Downlink throughput reaches its limit of 30 Mbps, around 15 Dec 2026.",
    );
    const frame = await tableFrame();
    const second = within(rows(frame)[1] as HTMLElement).getByRole("button");
    const name = (second.getAttribute("aria-label") ?? "").replace(
      "Show the trend for ",
      "",
    );
    await user.click(second);
    expect(second).toHaveAttribute("aria-pressed", "true");
    const last = onUrlUpdate.mock.lastCall?.[0] as { queryString: string };
    expect(last.queryString).toMatch(/^\?cell=\d+$/);
    await trendCard(name);
    const lines = screen.getAllByRole("status").map((each) => each.textContent);
    expect(lines).toContain(`Showing ${name}`);
  });

  it("D8 shows the trend as a table", async () => {
    openForecasts({ search: "?view=table" });
    const card = await trendCard("NR_0291_3");
    const table = await within(card).findByRole("table", {}, WAIT);
    expect(within(table).getByText("Week of")).toBeVisible();
    expect(within(table).getAllByRole("row")).toHaveLength(1 + 8 + 4);
    expect(within(card).getByRole("button", { name: "Table" })).toBeVisible();
  });

  it("D8 never shows a missing projection as zero", async () => {
    openForecasts({ search: `?group=${FORECAST_SOUTH_CLUSTER_ID}` });
    const frame = await tableFrame();
    await within(frame).findByText("Showing 30 of 30 cells", {}, WAIT);
    const tail = rows(frame).slice(-5);
    expect(tail[0]).toHaveTextContent("Not heading for its limit");
    expect(tail[2]).toHaveTextContent("Not enough data");
    expect(tail[2]).toHaveTextContent("Too little history to project a trend");
    expect(tail[3]).toHaveTextContent("No data since 11 Nov 2026");
    for (const row of tail) {
      expect(row.textContent).not.toMatch(/\b0 weeks\b|\b0 Mbps\b/);
      expect(
        row.querySelector("[data-forecast-dash], [tabindex]"),
      ).not.toBeNull();
    }
  });

  it("D8 shows next-hour risk only with hourly data", async () => {
    openForecasts();
    const frame = await tableFrame();
    await within(frame).findAllByRole("table", {}, WAIT);
    const [first] = rows(frame);
    expect(first).toHaveTextContent("Congested");
    expect(first).toHaveTextContent("now busy");
    expect(first?.querySelector("svg")).not.toBeNull();
    setMockControls({ variants: { network: "forecastsDailyOnly" } });
    await screen.findByText("Next-hour risk", {}, WAIT);
    expect(screen.getByText(/appears once hourly data flows/)).toBeVisible();
    expect(within(frame).queryByText("Congested")).toBeNull();
    expect(
      within(frame).getAllByText("Needs hourly data").length,
    ).toBeGreaterThan(0);
  });
});
// Unit tests of D8 (D8 §13, criteria 2 to 7): order and units, the group in the address, the chosen cell, the table view, dashes, risk.

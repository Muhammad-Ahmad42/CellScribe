import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { openCell, WAIT } from "../mocks/cell-page-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/cells/4182",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const findTable = (name: string | RegExp) =>
  screen.findByRole("table", { name }, WAIT);

describe("D5 · Cell page parts", () => {
  it("D5 lists past issues with engineers' verdicts", async () => {
    const { user } = openCell({ search: "?tab=issues" });
    const table = await findTable("Issues on NR_0412_2, newest first");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(51);
    expect(rows[1]).toHaveTextContent("17 Nov 2026");
    expect(rows[1]).toHaveTextContent("Accepted by Muhammad Aziz");
    expect(rows[1]).toHaveTextContent("High · 82%");
    expect(table).toHaveTextContent(
      "Changed to Missing neighbour relation by Sara Qasim",
    );
    expect(table).toHaveTextContent("No verdict yet");
    const link = within(rows[1] as HTMLElement).getByRole("link", {
      name: "17 Nov 2026",
    });
    expect(link.getAttribute("href")).toContain(
      "/issues/019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
    );
    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(
      await screen.findByText("12 more loaded", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("D5 shows neighbours and handover findings", async () => {
    openCell({ search: "?tab=neighbours" });
    const table = await findTable("Neighbours of NR_0412_2 on 17 Nov 2026");
    expect(table).toHaveTextContent("NR_0413_3");
    expect(table).toHaveTextContent("71.2% vs 97.8%");
    expect(within(table).getAllByText("Within normal").length).toBeGreaterThan(
      0,
    );
    expect(within(table).getByText("No data")).toBeInTheDocument();
    const findings = screen.getByRole("region", { name: "Findings" });
    expect(findings).toHaveTextContent("Failing handover pair");
    expect(findings).toHaveTextContent("Neighbour outage");
    expect(findings).toHaveTextContent("Overshooting");
  });

  it("D5 offers sites and cells when the neighbour list is empty", async () => {
    openCell({ search: "?tab=neighbours", controls: { scenario: "empty" } });
    expect(
      await screen.findByText("No neighbour list for NR_0412_2", {}, WAIT),
    ).toBeInTheDocument();
    const open = screen.getByRole("link", { name: "Open sites and cells" });
    expect(open.getAttribute("href")).toContain("/settings/sites");
  });

  it("D5 lines up changes and alarms with the KPI", async () => {
    openCell({ search: "?tab=changes" });
    const table = await findTable("What changed on NR_0412_2, newest first");
    expect(table).toHaveTextContent("X2 link down");
    expect(table).toHaveTextContent("Still raised");
    expect(table).toHaveTextContent("Cleared 17 Nov 2026 · 00:05");
    expect(screen.getByText("Times in Asia/Riyadh")).toBeInTheDocument();
    const chart = await screen.findByRole(
      "img",
      { name: /changes and alarms marked/ },
      WAIT,
    );
    expect(
      chart.querySelectorAll("line.stroke-series-2").length,
    ).toBeGreaterThan(0);
    const change = within(table).getByRole("link", {
      name: "Antenna tilt change on site 0412",
    });
    expect(change.getAttribute("href")).toContain("/changes/");
  });

  it("D5 shows a registered change as text without changes", async () => {
    openCell({ search: "?tab=changes", preset: "field_engineer" });
    const table = await findTable("What changed on NR_0412_2, newest first");
    expect(
      within(table).queryByRole("link", {
        name: "Antenna tilt change on site 0412",
      }),
    ).toBeNull();
    expect(table).toHaveTextContent("Antenna tilt change on site 0412");
  });

  it("D5 opens the capacity forecast for the cell", async () => {
    openCell({ search: "?tab=capacity" });
    expect(await screen.findByText("4 weeks", {}, WAIT)).toBeInTheDocument();
    expect(
      screen.getByText(
        "until Downlink throughput reaches its limit of 30 Mbps, around 15 Dec 2026.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Congested")).toBeInTheDocument();
    expect(screen.getByText("now Busy")).toBeInTheDocument();
    const open = screen.getByRole("link", {
      name: "Open the capacity forecast",
    });
    expect(open.getAttribute("href")).toContain("/forecasts?cell=4182");
  });

  it("D5 shows its states", async () => {
    openCell({ search: "?tab=issues", controls: { scenario: "empty" } });
    expect(
      await screen.findByText("No issues on this cell", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /^CellScribe has not flagged NR_0412_2 since its data started on 4 Sep/,
      ),
    ).toBeInTheDocument();
  });

  it("D5 keeps working when one part fails", async () => {
    openCell({ search: "?tab=neighbours", variant: "cellNeighboursFails" });
    expect(
      await screen.findByText("Couldn't load the neighbours", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "NR_0412_2" }),
    ).toBeInTheDocument();
  });

  it("D5 shows the stale and partial marks", async () => {
    openCell({ controls: { scenario: "stale" } });
    expect(
      await screen.findByText("Stale data.", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Last file 16 Nov 2026 · 06:12, usual time 06:00 \(Asia\/Riyadh\)/,
      ),
    ).toBeInTheDocument();
  });

  it("D5 shows the partial strip in the KPI card", async () => {
    openCell({ search: "?tab=kpis", controls: { scenario: "partial" } });
    expect(
      await screen.findByText(
        "Some days have no data for PSCell change success.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "11 of 14 days loaded; the line breaks where data is missing.",
      ),
    ).toBeInTheDocument();
  });

  it("D5 shows the page error with its reference", async () => {
    openCell({ controls: { scenario: "error" } });
    expect(
      await screen.findByText("Couldn't load this cell", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText(/Nothing was lost/)).toBeInTheDocument();
  });

  it("D5 shows page not found for an unknown cell", async () => {
    openCell({ cellId: "999" });
    expect(
      await screen.findByRole("heading", { name: "Page not found" }, WAIT),
    ).toBeInTheDocument();
  });

  it("D5 shows access denied for a cell not assigned", async () => {
    openCell({ cellId: "4187", preset: "field_engineer" });
    expect(
      await screen.findByRole(
        "heading",
        { name: "You can't open this page" },
        WAIT,
      ),
    ).toBeInTheDocument();
  });
});
// Tests D5's issue history, neighbours, what changed, capacity and its states, as its acceptance criteria name them.

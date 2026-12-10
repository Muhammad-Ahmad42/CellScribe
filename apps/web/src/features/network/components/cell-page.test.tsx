import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { accessFor, routeAccess } from "@/lib/navigation";
import { buildMe } from "@/lib/session/mocks/build-me";

import { openCell, WAIT, WS } from "../mocks/cell-page-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/cells/4182",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const tablist = () =>
  screen.findByRole("tablist", { name: "Cell sections" }, WAIT);
const tabNames = async () =>
  within(await tablist())
    .getAllByRole("tab")
    .map((tab) => tab.textContent);

describe("D5 · Cell page", () => {
  it("D5 is not found with the flag off", () => {
    const scope = { workspaceId: WS };
    const mvp = buildMe({
      preset: "engineer",
      workspaceId: WS,
      release: "mvp",
    });
    const v1 = buildMe({ preset: "engineer", workspaceId: WS, release: "v1" });
    const entry = navEntry("network.cell");
    expect(routeAccess(entry, accessFor(mvp, scope))).toBe("missing");
    expect(routeAccess(entry, accessFor(v1, scope))).toBe("allowed");
  });

  it("D5 shows the cell's site, band, sector and group", async () => {
    openCell();
    expect(
      await screen.findByRole("heading", { level: 1, name: "NR_0412_2" }, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Site 0412 · sector 2 · n78 · NR · North region, North cluster",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Critical").length).toBe(2);
    const about = await screen.findByRole(
      "region",
      { name: "About this cell" },
      WAIT,
    );
    expect(about).toHaveTextContent("24.7136, 46.6753");
    expect(about).toHaveTextContent("120°");
    expect(about).toHaveTextContent("North cluster");
    const day = screen.getByRole("region", { name: "Issues on 17 Nov 2026" });
    expect(day).toHaveTextContent("PSCell change success");
    expect(day).toHaveTextContent("51.5% vs 74.5%");
  });

  it("D5 shows a missing azimuth or coordinate as a dash with its reason", async () => {
    openCell({ cellId: "4181" });
    const about = await screen.findByRole(
      "region",
      { name: "About this cell" },
      WAIT,
    );
    expect(about).toHaveTextContent("No azimuth on record");
    expect(about).toHaveTextContent("No value: No azimuth on record");
  });

  it("D5 opens the tab in the address and hides tabs the role cannot see", async () => {
    openCell({ search: "?tab=neighbours" });
    expect(await tabNames()).toEqual([
      "Overview",
      "KPIs and baseline",
      "Issues and causes",
      "Neighbours and handover",
      "What changed",
      "Capacity",
    ]);
    expect(
      screen.getByRole("tab", { name: "Neighbours and handover" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  it("D5 falls back to Overview for a tab the field engineer cannot see", async () => {
    openCell({ search: "?tab=kpis", preset: "field_engineer" });
    expect(await tabNames()).toEqual([
      "Overview",
      "Neighbours and handover",
      "What changed",
    ]);
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByRole("region", { name: /^Issues on/ })).toBeNull();
  });

  it("D5 shows the KPI as a table and by hour", async () => {
    openCell({ search: "?tab=kpis&view=table" });
    const table = await screen.findByRole(
      "table",
      { name: "PSCell change success on NR_0412_2 by day" },
      WAIT,
    );
    expect(within(table).getAllByRole("row")).toHaveLength(15);
    expect(table).toHaveTextContent("71.8 to 77.2%");
    expect(table).toHaveTextContent("21 of 24 hours");
    expect(
      await screen.findByRole("table", { name: /by hour, 17 Nov 2026/ }, WAIT),
    ).toBeInTheDocument();
  });

  it("D5 draws the day's hours against each hour's usual value", async () => {
    openCell({ search: "?tab=kpis&view=hour" });
    expect(
      await screen.findByRole("group", { name: "Day" }, WAIT),
    ).toBeInTheDocument();
    const chart = await screen.findByRole(
      "img",
      { name: /00:00 to 23:00/ },
      WAIT,
    );
    expect(chart).toBeInTheDocument();
    expect(screen.getAllByText("Usual for this hour").length).toBeGreaterThan(
      0,
    );
  });

  it("D5 disables By hour with its reason on daily data", async () => {
    openCell({ search: "?tab=kpis", variant: "cellDailyOnly" });
    const byHour = await screen.findByRole("button", { name: "By hour" }, WAIT);
    expect(byHour).toHaveAttribute("aria-disabled", "true");
    expect(byHour).toHaveAccessibleDescription("Needs hourly data");
  });

  it("D5 draws no band when the normal is not learned", async () => {
    openCell({ search: "?tab=kpis", variant: "cellNoBaseline" });
    expect(
      await screen.findByText("No normal yet", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The files for NR_0412_2 cover 9 of the 28 days needed to learn its normal, so CellScribe draws no band.",
      ),
    ).toBeInTheDocument();
    const chart = await screen.findByRole(
      "img",
      { name: /PSCell change success on NR_0412_2/ },
      WAIT,
    );
    expect(chart.getAttribute("aria-label")).not.toContain("normal");
    expect(screen.queryByText(/Normal for this cell, learned from/)).toBeNull();
  });

  it("D5 names the window the normal is learned from", async () => {
    openCell({ search: "?tab=kpis" });
    expect(
      await screen.findByText(
        "Normal for this cell, learned from 28 days",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("vs 74.5% normal for this cell (range 71.8 to 77.2%)"),
    ).toBeInTheDocument();
  });
});
// Tests D5's header and Overview, its tabs by capability and address, and its KPI card's views, as its acceptance criteria name them.

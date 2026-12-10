import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { HEALTH_NORTH_ID } from "../mocks/network-health-groups.fixtures";
import {
  holdReferenceMorning,
  lastQuery,
  openHealth,
  rowImage,
  WAIT,
  WS,
} from "../mocks/network-health-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));

vi.mock("maplibre-gl", async () =>
  (await import("@/components/data-viz/map-double")).maplibreDouble(),
);

describe("D6 · Network health", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D6 draws the group heatmap as D1 does", async () => {
    openHealth();
    expect(
      await screen.findByRole("heading", { name: "Groups by day" }, WAIT),
    ).toBeVisible();
    for (const name of [
      "North",
      "South",
      "Central",
      "Coastal",
      "Industrial",
      "Airport",
    ]) {
      expect(await rowImage(name)).toBeVisible();
    }
    const north = await rowImage("North");
    const sentence = north.getAttribute("aria-label") ?? "";
    expect(sentence).toContain("far below normal on 16 and 17 Nov");
    expect(sentence).toContain("critical on 16 and 17 Nov");
    expect(sentence).toContain("normal on the other 9 days");
    expect(north.children).toHaveLength(14);
    expect(screen.getByText("4 Nov")).toBeVisible();
    expect(screen.getByText("17 Nov")).toBeVisible();
    for (const word of ["Normal", "Far below normal", "Critical day"]) {
      expect(screen.getByText(word)).toBeVisible();
    }
    expect(
      screen.getByText(
        "Each cell against its own normal, to 17 Nov 2026. Days in Asia/Riyadh.",
      ),
    ).toBeVisible();
  });

  it("D6 never shows a missing day as normal", async () => {
    setMockControls({ variants: { network: "networkHealthNoBaseline" } });
    openHealth();
    const coastal = await rowImage("Coastal");
    expect(coastal.getAttribute("aria-label")).toContain(
      "No normal yet: 9 of 28 days on 4, 5, 6, 7 and 8 Nov",
    );
    const [first] = Array.from(coastal.children);
    expect(first?.getAttribute("title")).toBe(
      "4 Nov · No normal yet: 9 of 28 days",
    );
    expect(first?.className).toContain("shadow-(--shadow-pill-outline)");
    expect(first?.className).not.toContain("bg-heatmap");
    const south = await rowImage("South");
    expect(south.getAttribute("aria-label")).toContain("No data on 8 Nov");
    expect(screen.getByText("No data")).toBeVisible();
  });

  it("D6 shows the heatmap as a table", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openHealth({ onUrlUpdate });
    await rowImage("North");
    await user.click(screen.getByRole("button", { name: "Table" }));
    expect(lastQuery(onUrlUpdate)).toBe("?view=table");
    const table = await screen.findByRole(
      "table",
      { name: "Groups by day, to 17 Nov 2026" },
      WAIT,
    );
    const heads = within(table).getAllByRole("columnheader");
    expect(heads[0]).toHaveTextContent("Group");
    expect(heads).toHaveLength(15);
    expect(heads[1]).toHaveTextContent("4 Nov");
    const north = within(table).getByRole("rowheader", { name: "North" });
    const cells = within(north.closest("tr") as HTMLElement).getAllByRole(
      "cell",
    );
    expect(cells[13]).toHaveTextContent("Far below normal, critical day");
    expect(cells[13]).toHaveTextContent("20 of 140 cells below normal");
    expect(screen.queryByRole("img", { name: /^North:/ })).toBeNull();
  });

  it("D6 picks a group and shows its cells", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openHealth({ onUrlUpdate });
    await user.click(
      await screen.findByRole(
        "button",
        { name: "Show the cells in North" },
        WAIT,
      ),
    );
    expect(lastQuery(onUrlUpdate)).toBe(`?group=${HEALTH_NORTH_ID}`);
    expect(
      await screen.findByRole("heading", { name: "North: cells by day" }, WAIT),
    ).toBeVisible();
    const link = await screen.findByRole(
      "link",
      { name: "Open NR_0412_2" },
      WAIT,
    );
    expect(link).toHaveAttribute("href", `/w/${WS}/cells/4182`);
    expect(screen.getByText("Showing 50 of 60 cells")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Show more" }));
    await screen.findByText("Showing 60 of 60 cells", {}, WAIT);
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain(
      "10 more loaded",
    );
    await user.click(screen.getByRole("button", { name: "Show all groups" }));
    await waitFor(() => expect(lastQuery(onUrlUpdate)).toBe(""));
  });

  it("D6 shows the map with its list of sites", async () => {
    const { user } = openHealth({ search: "?view=map" });
    expect(
      await screen.findByText("56 sites · worst first", {}, WAIT),
    ).toBeVisible();
    const rows = await screen.findAllByRole(
      "button",
      { name: /^\d{4}/ },
      WAIT,
    );
    expect(rows).toHaveLength(50);
    expect(rows[0]).toHaveTextContent("0412");
    expect(rows[0]).toHaveAccessibleDescription("Show the cells of site 0412");
    expect(screen.getByText("3 sites have no coordinates,")).toBeVisible();
    expect(screen.getAllByText("No coordinates").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Show more" }));
    await screen.findByText("Showing 56 of 56 sites", {}, WAIT);
    const group = screen.getByRole("group", {
      name: "Map of 56 sites in every group",
    });
    expect(group).toBeVisible();
    expect(screen.getByRole("button", { name: "Fit to sites" })).toBeVisible();
  });

  it("D6 opens a cell and previews its issue", async () => {
    const onUrlUpdate = vi.fn();
    const { user } = openHealth({ search: "?view=map", onUrlUpdate });
    await user.click(
      await screen.findByRole("button", { name: /^0412/ }, WAIT),
    );
    const open = screen.getByRole("link", { name: "Open NR_0412_2" });
    expect(open).toHaveAttribute("href", `/w/${WS}/cells/4182`);
    await user.click(
      screen.getByRole("button", { name: "Preview issue on NR_0412_2" }),
    );
    expect(lastQuery(onUrlUpdate)).toMatch(/^\?view=map&issue=019a8c3e-/);
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain(
      "0412: 3 cells, critical",
    );
  });
});
// Unit tests of D6 (D6 §13, criteria 2 to 7): the group heatmap, missing days, the table, a group's cells, the map's list, the preview.

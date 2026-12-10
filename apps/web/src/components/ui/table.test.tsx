import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Table } from "./table";
import { TableCell } from "./table-cell";
import { TableHeadCell } from "./table-head-cell";
import { TableRow } from "./table-row";

function renderTable(props: Partial<Parameters<typeof Table>[0]> = {}) {
  return render(
    <Table
      aria-label="Top issues"
      head={
        <>
          <TableHeadCell>{"Cell"}</TableHeadCell>
          <TableHeadCell numeric>{"Now vs normal"}</TableHeadCell>
        </>
      }
      {...props}
    >
      <TableRow>
        <TableCell>{"NR_0412_2"}</TableCell>
        <TableCell numeric>{"51.5%"}</TableCell>
      </TableRow>
    </Table>,
  );
}

function measured(scrollWidth: number) {
  const measures: (() => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(measure: () => void) {
        measures.push(measure);
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(
    scrollWidth,
  );
  return () => measures.forEach((measure) => measure());
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Table (Tables board)", () => {
  it("puts the head in a header row and the rows in the body", () => {
    renderTable();
    const table = screen.getByRole("table", { name: "Top issues" });
    const [headRow, bodyRow] = within(table).getAllByRole("row");
    expect(within(headRow!).getAllByRole("columnheader")).toHaveLength(2);
    expect(within(bodyRow!).getByRole("cell", { name: "51.5%" })).toBeVisible();
  });

  it("sits in a panel frame that scrolls sideways", () => {
    const { container } = renderTable({ className: "mt-4" });
    const frame = container.firstElementChild!;
    expect(frame.className).toContain("bg-panel");
    expect(frame.className).toContain("rounded-lg");
    expect(frame.className).toContain("overflow-x-auto");
    expect(frame.className).toContain("p-0");
    expect(frame.className).toContain("mt-4");
  });

  it("lets the keyboard reach its scrolling frame, named like the table", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Top issues" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region.className).toContain("focus-visible:focus-ring");
    expect(region).toContainElement(screen.getByRole("table"));
  });

  it("draws the scrolling frame's focus ring inside its edges, where nothing clips it", () => {
    renderTable();
    expect(screen.getByRole("region").className).toContain(
      "focus-visible:-outline-offset-(--focus-ring-width)",
    );
  });

  it.each([
    ["frame", 680, true],
    ["frame", 400, false],
    ["inner", 680, true],
    ["inner", 400, false],
  ] as const)(
    "is a tab stop and a region only while it overflows: %s, %i wide in 400",
    (scroller, wide, overflows) => {
      const resize = measured(wide);
      const { container } = renderTable({ scroller });
      act(resize);
      const stops = container.querySelectorAll("[tabindex]");
      expect(stops).toHaveLength(overflows ? 1 : 0);
      expect(screen.queryAllByRole("region")).toHaveLength(overflows ? 1 : 0);
    },
  );

  it("names its scrolling frame after the caption", () => {
    renderTable({ "aria-label": undefined, caption: "Issues on 17 Nov" });
    const region = screen.getByRole("region", { name: "Issues on 17 Nov" });
    expect(region).toHaveAttribute("tabindex", "0");
  });

  it("clips like the export, with no scrolling region, when it does not scroll", () => {
    const { container } = renderTable({ scroll: false });
    const frame = container.firstElementChild!;
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(frame).not.toHaveAttribute("tabindex");
    expect(frame.className).not.toContain("overflow-x-auto");
    expect(frame.className).toContain("overflow-hidden");
    expect(frame.className).toContain("bg-panel");
  });

  it("drops the frame inside a card", () => {
    const { container } = renderTable({ framed: false });
    const frame = container.firstElementChild!;
    expect(frame.className).not.toContain("bg-panel");
    expect(frame.className).toContain("overflow-x-auto");
  });

  it("marks compact rows and the sticky head for its cells", () => {
    renderTable({ density: "compact", stickyHead: true });
    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("data-density", "compact");
    expect(table).toHaveAttribute("data-sticky", "true");
  });

  it("is comfortable and not sticky by default", () => {
    renderTable();
    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("data-density", "comfortable");
    expect(table).not.toHaveAttribute("data-sticky");
  });

  it("names itself with a caption for screen readers", () => {
    renderTable({ "aria-label": undefined, caption: "Issues on 17 Nov" });
    expect(
      screen.getByRole("table", { name: "Issues on 17 Nov" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Issues on 17 Nov").className).toBe("sr-only");
  });

  it("takes a minimum width and a fixed layout from the tokens", () => {
    renderTable({ minWidth: "issues-table", fixed: true });
    const table = screen.getByRole("table");
    expect(table.className).toContain("min-w-issues-table");
    expect(table.className).toContain("table-fixed");
    expect(table.className).toContain("text-body");
  });
});
// Unit tests of the Table: its head and body, the frame, compact and sticky marks, the caption and the widths.

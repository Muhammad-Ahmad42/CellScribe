import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { TableCell } from "./table-cell";

function renderCell(cell: ReactNode) {
  return render(
    <table>
      <tbody>
        <tr>{cell}</tr>
      </tbody>
    </table>,
  );
}

describe("TableCell (Tables board)", () => {
  it("is a 48-high cell with its divider, 32 high in a compact table", () => {
    renderCell(<TableCell>{"PSCell change success"}</TableCell>);
    const cell = screen.getByRole("cell");
    expect(cell.className).toContain("h-table-row");
    expect(cell.className).toContain("border-b");
    expect(cell.className).toContain("group-last/row:border-b-0");
    expect(cell.className).toContain(
      "group-data-[density=compact]/table:h-table-row-compact",
    );
  });

  it("puts figures at the end in tabular numerals", () => {
    renderCell(<TableCell numeric>{"18,400"}</TableCell>);
    const cell = screen.getByRole("cell");
    expect(cell.className).toContain("text-end");
    expect(cell.className).toContain("tabular-nums");
  });

  it("can head its row", () => {
    renderCell(
      <TableCell header className="font-medium">
        {"North"}
      </TableCell>,
    );
    const header = screen.getByRole("rowheader", { name: "North" });
    expect(header).toHaveAttribute("scope", "row");
    expect(header.className).toContain("text-start");
    expect(header.className).toContain("font-medium");
    expect(header.className).not.toContain("font-normal");
  });
});
// Unit tests of the TableCell: its height and divider, the compact form, figures and the row header.

import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { TableRow } from "./table-row";

function renderRow(row: ReactNode) {
  return render(
    <table>
      <tbody>{row}</tbody>
    </table>,
  );
}

describe("TableRow (Tables board)", () => {
  it("fills on hover and takes the primary tint when selected", () => {
    renderRow(
      <TableRow selected>
        <td>{"NR_0412_2"}</td>
      </TableRow>,
    );
    const row = screen.getByRole("row");
    expect(row).toHaveAttribute("aria-selected", "true");
    expect(row.className).toContain("hover:bg-table-row-hover");
    expect(row.className).toContain("aria-selected:bg-primary-soft");
  });

  it("says when a selectable row is not selected", () => {
    renderRow(
      <TableRow selected={false}>
        <td>{"NR_0291_3"}</td>
      </TableRow>,
    );
    expect(screen.getByRole("row")).toHaveAttribute("aria-selected", "false");
  });

  it("leaves selection out of a row that cannot be selected", () => {
    renderRow(
      <TableRow>
        <td>{"06:41"}</td>
      </TableRow>,
    );
    expect(screen.getByRole("row")).not.toHaveAttribute("aria-selected");
  });

  it("passes a pinned demo state and keyboard props to the row", () => {
    renderRow(
      <TableRow data-demo="hover" tabIndex={0}>
        <td>{"NR_0107_2"}</td>
      </TableRow>,
    );
    const row = screen.getByRole("row");
    expect(row).toHaveAttribute("data-demo", "hover");
    expect(row).toHaveAttribute("tabindex", "0");
  });
});
// Unit tests of the TableRow: hover, selected and unselected rows, and the props it passes on.

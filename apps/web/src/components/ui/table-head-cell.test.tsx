import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { TableHeadCell } from "./table-head-cell";

function renderHead(cell: ReactNode) {
  return render(
    <table>
      <thead>
        <tr>{cell}</tr>
      </thead>
    </table>,
  );
}

describe("TableHeadCell (Tables board)", () => {
  it("is a plain column header when it cannot sort", () => {
    renderHead(<TableHeadCell>{"14 days"}</TableHeadCell>);
    const header = screen.getByRole("columnheader", { name: "14 days" });
    expect(header).toHaveAttribute("scope", "col");
    expect(header).not.toHaveAttribute("aria-sort");
    expect(screen.queryByRole("button")).toBeNull();
    expect(header.className).toContain("bg-table-head");
    expect(header.className).toContain("text-label");
  });

  it("sorts with its button and keeps the header unmarked until sorted", async () => {
    const onSort = vi.fn();
    renderHead(<TableHeadCell onSort={onSort}>{"Cell"}</TableHeadCell>);
    const button = screen.getByRole("button", { name: "Cell" });
    expect(button).toHaveAttribute("type", "button");
    expect(screen.getByRole("columnheader")).not.toHaveAttribute("aria-sort");
    await userEvent.click(button);
    expect(onSort).toHaveBeenCalledOnce();
  });

  it("names the sorted column and draws its arrow in the text colour", () => {
    const { container } = renderHead(
      <TableHeadCell numeric sort="descending" onSort={() => {}}>
        {"Impact"}
      </TableHeadCell>,
    );
    const header = screen.getByRole("columnheader", { name: "Impact" });
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(header.className).toContain("text-end");
    expect(screen.getByRole("button").className).toContain("text-text");
    const arrow = container.querySelector("svg");
    expect(arrow?.getAttribute("class")).toContain("size-icon-sm");
    expect(arrow?.getAttribute("class")).not.toContain("rotate-180");
  });

  it("turns the arrow up when sorted ascending", () => {
    const { container } = renderHead(
      <TableHeadCell sort="ascending" onSort={() => {}}>
        {"Cell"}
      </TableHeadCell>,
    );
    expect(screen.getByRole("columnheader")).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    expect(container.querySelector("svg")?.getAttribute("class")).toContain(
      "rotate-180",
    );
  });

  it("carries the compact and sticky forms for its table", () => {
    renderHead(<TableHeadCell>{"Sent"}</TableHeadCell>);
    const header = screen.getByRole("columnheader");
    expect(header.className).toContain(
      "group-data-[density=compact]/table:py-table-head-compact",
    );
    expect(header.className).toContain("group-data-[sticky]/table:sticky");
  });
});
// Unit tests of the TableHeadCell: plain and sortable headers, aria-sort, the arrow, and the compact and sticky forms.

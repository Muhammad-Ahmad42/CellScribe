import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TableSelectCell } from "./table-select-cell";

describe("TableSelectCell (Tables board)", () => {
  it("selects a row with the browser's own checkbox, tinted with the primary colour", async () => {
    const onChange = vi.fn();
    render(
      <table>
        <tbody>
          <tr>
            <TableSelectCell
              label="Select NR_0412_2"
              checked={false}
              onChange={onChange}
            />
          </tr>
        </tbody>
      </table>,
    );
    const box = screen.getByRole("checkbox", { name: "Select NR_0412_2" });
    expect(box.className).toContain("accent-primary");
    expect(box.className).toContain("size-check-box");
    expect(box.className).toContain("focus-visible:focus-ring");
    expect(box.className).toContain("m-[revert]");
    expect(box.className).toContain("align-baseline");
    await userEvent.click(box);
    expect(onChange).toHaveBeenCalledOnce();
    const cell = screen.getByRole("cell");
    expect(cell.className).toContain("w-table-select");
    expect(cell.className).toContain("pe-0");
  });

  it("selects every row from the head", () => {
    render(
      <table>
        <thead>
          <tr>
            <TableSelectCell header label="Select all issues" defaultChecked />
          </tr>
        </thead>
      </table>,
    );
    const header = screen.getByRole("columnheader");
    expect(header.className).toContain("w-table-select");
    expect(
      screen.getByRole("checkbox", { name: "Select all issues" }),
    ).toBeChecked();
  });

  it("stays disabled when selection is not allowed", () => {
    render(
      <table>
        <tbody>
          <tr>
            <TableSelectCell label="Select NR_0533_1" disabled />
          </tr>
        </tbody>
      </table>,
    );
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });
});
// Unit tests of the TableSelectCell: the tinted checkbox in a row and in the head, and its disabled form.

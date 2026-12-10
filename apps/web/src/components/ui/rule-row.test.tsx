import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RuleRow } from "./rule-row";

describe("RuleRow", () => {
  it("shows the item and its approver", () => {
    render(<RuleRow item="Reports" approver="Manager" />);
    expect(screen.getByText("Reports")).toBeInTheDocument();
    expect(screen.getByText("Manager").className).toContain("text-text-muted");
  });
});
// Unit tests of the RuleRow: item and approver.

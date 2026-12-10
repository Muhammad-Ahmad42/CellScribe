import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SourceLink } from "./source-link";

describe("SourceLink", () => {
  it("is a button that raises its click", async () => {
    const onClick = vi.fn();
    render(<SourceLink onClick={onClick}>{"kpi.csv · row 4"}</SourceLink>);
    await userEvent.click(
      screen.getByRole("button", { name: "kpi.csv · row 4" }),
    );
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("has a medium and a small size", () => {
    render(
      <>
        <SourceLink>{"m"}</SourceLink>
        <SourceLink size="sm">{"s"}</SourceLink>
      </>,
    );
    expect(screen.getByText("m").className).toContain("h-source-link ");
    expect(screen.getByText("s").className).toContain("h-source-link-sm");
  });
});
// Unit tests of the SourceLink: its button role and two sizes.

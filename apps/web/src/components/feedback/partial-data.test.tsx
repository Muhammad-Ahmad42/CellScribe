import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PartialData } from "./partial-data";

describe("PartialData (05 §11)", () => {
  it("names what is missing in warning with an icon, and what it limits", () => {
    const { container } = render(
      <PartialData
        label="Alarm data"
        status="Missing"
        limits="3 of 4 files loaded; the ranking may change"
      />,
    );
    expect(screen.getByText("Alarm data")).toBeInTheDocument();
    expect(screen.getByText("Missing").className).toContain("text-warning");
    expect(container.querySelector("svg")?.getAttribute("class")).toContain(
      "size-icon-sm",
    );
    expect(screen.getByText(/ranking may change/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("raises its action", async () => {
    const onAction = vi.fn();
    render(
      <PartialData
        label="Alarm data"
        status="Missing"
        actionLabel="Open data health"
        onAction={onAction}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Open data health" }),
    );
    expect(onAction).toHaveBeenCalledOnce();
  });
});
// Unit tests of the partial data strip: the warning item, the limits line and the action.

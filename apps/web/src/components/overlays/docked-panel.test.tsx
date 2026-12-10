import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { DockedPanel } from "./docked-panel";
import { renderOverlay } from "./overlay-test-kit";

function Uploads({ onClose = vi.fn(), open = true }) {
  const [expanded, setExpanded] = useState(open);
  return (
    <DockedPanel
      title="Uploads"
      summary="2 of 4 files loaded"
      expanded={expanded}
      onExpandedChange={setExpanded}
      expandLabel="Show files"
      collapseLabel="Hide files"
      closeLabel="Close uploads"
      onClose={onClose}
      footer={<span>Up to 50 MB a file</span>}
    >
      <ul aria-label="Files being uploaded">
        <li>KPI_NR_17Nov.xlsx</li>
      </ul>
    </DockedPanel>
  );
}

describe("DockedPanel (O11, P104)", () => {
  it("O11 expanded: a region named by its heading, with body and foot, never modal", async () => {
    renderOverlay(<Uploads />);
    const panel = screen.getByRole("region", { name: "Uploads" });
    expect(panel).not.toHaveAttribute("aria-modal");
    expect(panel.className).toContain("glass");
    await waitFor(() =>
      expect(
        screen.getByRole("list", { name: "Files being uploaded" }),
      ).toBeVisible(),
    );
    expect(screen.getByText("Up to 50 MB a file")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide files" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("O11 collapsed: the head alone, and the toggle shows the files again", async () => {
    const user = userEvent.setup();
    renderOverlay(<Uploads open={false} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByText("Up to 50 MB a file")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show files" }));
    await waitFor(() =>
      expect(
        screen.getByRole("list", { name: "Files being uploaded" }),
      ).toBeVisible(),
    );
  });

  it("O11: Escape inside collapses it and keeps focus on the toggle", async () => {
    const user = userEvent.setup();
    renderOverlay(<Uploads />);
    await user.click(screen.getByText("KPI_NR_17Nov.xlsx"));
    screen.getByRole("button", { name: "Close uploads" }).focus();
    await user.keyboard("{Escape}");
    const toggle = screen.getByRole("button", { name: "Show files" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });

  it("O11: Close hands the choice back", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderOverlay(<Uploads onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Close uploads" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

const extraClass = "extra-x";

describe("DockedPanel props", () => {
  it("passes attributes and a class to the panel and keeps its own classes", () => {
    renderOverlay(
      <DockedPanel
        title="Uploads"
        expanded
        onExpandedChange={vi.fn()}
        expandLabel="Show"
        collapseLabel="Hide"
        data-testid="root"
        data-demo="hover"
        className={extraClass}
      >
        Body
      </DockedPanel>,
    );
    const root = screen.getByTestId("root");
    expect(root).toHaveAttribute("data-demo", "hover");
    expect(root).toHaveClass(extraClass, "glass", "flex-col");
  });
});

// Unit tests of the DockedPanel (O11): its region, the expanded and collapsed forms, Escape and Close.

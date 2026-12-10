import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

import { Drawer } from "./drawer";
import { renderOverlay } from "./overlay-test-kit";

describe("Drawer (Dialogs board)", () => {
  it("opens a named glass panel at the inline end with its body and foot", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Drawer
        trigger={<Button>Preview issue</Button>}
        title="NR_0412_2"
        description="PSCell change success · 17 Nov"
        closeLabel="Close the preview"
        footer={<Button size="sm">Assign</Button>}
      >
        <p>51.5%</p>
      </Drawer>,
    );
    await user.click(screen.getByRole("button", { name: "Preview issue" }));
    const drawer = await screen.findByRole("dialog", { name: "NR_0412_2" });
    expect(drawer).toHaveAccessibleDescription(
      "PSCell change success · 17 Nov",
    );
    expect(drawer.className).toContain("end-0");
    expect(drawer.className).toContain("max-w-drawer");
    expect(drawer.className).toContain("rounded-s-lg");
    expect(screen.getByText("51.5%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assign" })).toBeInTheDocument();
  });

  it("closes from its close button", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Drawer defaultOpen title="NR_0412_2" closeLabel="Close the preview">
        <p>51.5%</p>
      </Drawer>,
    );
    await user.click(
      await screen.findByRole("button", { name: "Close the preview" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("takes the dialog title size when an opener asks for it (O10)", async () => {
    renderOverlay(
      <Drawer
        defaultOpen
        heading="dialog"
        title="Create a report"
        closeLabel="Close"
      >
        <p>Form</p>
      </Drawer>,
    );
    const title = await screen.findByRole("heading", {
      name: "Create a report",
    });
    expect(title.className).toContain("text-dialog-title");
  });
});
// Unit tests of the Drawer: its name, place and width, its foot, closing, and the dialog-size heading.

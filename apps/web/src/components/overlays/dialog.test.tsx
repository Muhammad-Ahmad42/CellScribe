import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";

import { Dialog } from "./dialog";
import { renderOverlay } from "./overlay-test-kit";

function open(extra: Partial<Parameters<typeof Dialog>[0]> = {}) {
  return renderOverlay(
    <Dialog
      trigger={<Button>Re-run day</Button>}
      title="Re-run 17 Nov?"
      description="The analysis runs again on the same 4 files."
      closeLabel="Close"
      actions={<Button kind="primary">Re-run day</Button>}
      {...extra}
    >
      <p>Body text</p>
    </Dialog>,
  );
}

describe("Dialog (Dialogs board)", () => {
  it("opens from its trigger as a named, described glass dialog", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Re-run day" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Re-run 17 Nov?",
    });
    expect(dialog).toHaveAccessibleDescription(
      "The analysis runs again on the same 4 files.",
    );
    expect(dialog.className).toContain("glass");
    expect(dialog.className).toContain("max-w-dialog-form");
    expect(screen.getByText("Body text")).toBeInTheDocument();
  });

  it("closes on its close button and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    open();
    const trigger = screen.getByRole("button", { name: "Re-run day" });
    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("closes on Escape and reports the change to a controlling opener", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    open({ open: true, onOpenChange });
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("takes the confirmation width and the alert role when asked", async () => {
    open({ defaultOpen: true, alert: true, size: "confirm" });
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog.className).toContain("max-w-dialog");
    expect(dialog.className).not.toContain("max-w-dialog-form");
  });

  it("marks its layer so the glass top bar can drop its blur (P56)", async () => {
    open({ defaultOpen: true });
    const dialog = await screen.findByRole("dialog");
    expect(dialog.closest("[data-glass-overlay='modal']")).not.toBeNull();
  });
});
// Unit tests of the Dialog: opening, naming, closing with focus return, the widths and the alert form.

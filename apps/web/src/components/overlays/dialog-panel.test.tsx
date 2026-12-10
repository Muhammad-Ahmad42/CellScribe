import { render, screen } from "@testing-library/react";
import { Dialog as RadixDialog } from "radix-ui";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

import { DialogPanel } from "./dialog-panel";

describe("DialogPanel (Dialogs board)", () => {
  it("draws a named, described glass dialog outside Radix when detached", () => {
    render(
      <DialogPanel
        detached
        title="Reject this note?"
        description="NR_0412_2 · PSCell change success · 17 Nov"
        closeLabel="Close"
        actions={<Button kind="danger">Reject note</Button>}
      >
        <p>Reason</p>
      </DialogPanel>,
    );
    const dialog = screen.getByRole("dialog", { name: "Reject this note?" });
    expect(dialog).toHaveAccessibleDescription(
      "NR_0412_2 · PSCell change success · 17 Nov",
    );
    expect(dialog.className).toContain("glass");
    expect(dialog.className).toContain("rounded-lg");
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.getByText("Reason")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reject note" }).parentElement
        ?.className,
    ).toContain("justify-end");
  });

  it("takes the alert role and the alert head spacing", () => {
    render(
      <DialogPanel
        detached
        alert
        title="Revoke the key?"
        description="This can't be undone."
      />,
    );
    const dialog = screen.getByRole("alertdialog", { name: "Revoke the key?" });
    const title = screen.getByRole("heading", { name: "Revoke the key?" });
    expect(title.parentElement?.className).toContain("gap-stack-tight");
    expect(dialog.querySelector("button")).toBeNull();
  });

  it("lays out as a bar with its actions on the same line", () => {
    render(
      <DialogPanel
        detached
        alert
        layout="bar"
        title="Your session ends in 2:00"
        description="Unsaved edits are kept."
        actions={<Button kind="primary">Stay signed in</Button>}
      />,
    );
    const bar = screen.getByRole("alertdialog");
    expect(bar.className).toContain("flex-row");
    expect(bar.className).toContain("items-center");
    const line = screen.getByText("Unsaved edits are kept.");
    expect(line.className).toContain("text-meta");
  });

  it("leaves the role and names to Radix when bound", () => {
    render(
      <RadixDialog.Root open>
        <DialogPanel title="Re-run 17 Nov?" className="max-w-dialog">
          <p>Body</p>
        </DialogPanel>
      </RadixDialog.Root>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    const title = screen.getByRole("heading", { name: "Re-run 17 Nov?" });
    expect(title.id).not.toBe("");
  });
});
// Unit tests of the DialogPanel: the detached dialog's name and description, the alert and bar forms, and the bound form.

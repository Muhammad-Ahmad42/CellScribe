import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";

import { ConfirmDialog, type TypedConfirmation } from "./confirm-dialog";
import { renderOverlay } from "./overlay-test-kit";

const typed: TypedConfirmation = {
  value: "Ticketing sync",
  label: "Type Ticketing sync to confirm",
  reason: "Type Ticketing sync to confirm.",
  mismatch: "That doesn't match. Type Ticketing sync to confirm.",
};

function show(onConfirm = vi.fn(), long = false) {
  renderOverlay(
    <ConfirmDialog
      trigger={<Button>Revoke</Button>}
      title='Revoke the key "Ticketing sync"?'
      body="Ticket updates stop at once. This can't be undone."
      keepLabel="Cancel"
      confirmLabel="Revoke key"
      typed={long ? typed : undefined}
      onConfirm={onConfirm}
    />,
  );
  return onConfirm;
}

describe("ConfirmDialog (O13, Dialogs board)", () => {
  it("O13 short form: an alert dialog with focus on the choice that loses nothing", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Revoke" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: 'Revoke the key "Ticketing sync"?',
    });
    expect(dialog).toHaveAccessibleDescription(
      "Ticket updates stop at once. This can't be undone.",
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("O13 short form: confirms, hands the choice back and closes", async () => {
    const user = userEvent.setup();
    const onConfirm = show();
    await user.click(screen.getByRole("button", { name: "Revoke" }));
    await user.click(await screen.findByRole("button", { name: "Revoke key" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("O13 long form: the danger button sleeps with its reason until the name is typed", async () => {
    const user = userEvent.setup();
    const onConfirm = show(vi.fn(), true);
    await user.click(screen.getByRole("button", { name: "Revoke" }));
    const field = await screen.findByLabelText(
      "Type Ticketing sync to confirm",
    );
    expect(field).toHaveFocus();
    const danger = screen.getByRole("button", { name: "Revoke key" });
    expect(danger).toHaveAttribute("aria-disabled", "true");
    expect(danger).toHaveAccessibleDescription(
      "Type Ticketing sync to confirm.",
    );
    await user.type(field, "Ticketing sy");
    await user.click(danger);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByText("That doesn't match. Type Ticketing sync to confirm."),
    ).toBeInTheDocument();
    expect(field).toHaveValue("Ticketing sy");
  });

  it("O13 long form: matches ignoring case and outer spaces, and Enter confirms", async () => {
    const user = userEvent.setup();
    const onConfirm = show(vi.fn(), true);
    await user.click(screen.getByRole("button", { name: "Revoke" }));
    const field = await screen.findByLabelText(
      "Type Ticketing sync to confirm",
    );
    await user.type(field, "  ticketing SYNC {Enter}");
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("O13: a press on the scrim keeps the dialog open", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Revoke" }));
    await screen.findByRole("alertdialog");
    const scrim = document.querySelector(
      "[data-glass-overlay='modal'] > [aria-hidden='true']",
    );
    expect(scrim?.className).toContain("bg-scrim");
    await user.click(scrim as Element);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });
});
// Unit tests of the ConfirmDialog (O13): first focus, confirm and close, the sleeping danger button, matching and the scrim.

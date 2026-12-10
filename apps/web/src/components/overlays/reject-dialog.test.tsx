import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { approvalReasonsFixtures } from "@/lib/approvals/mocks/approval-reasons.fixtures";

import { renderOverlay } from "./overlay-test-kit";
import { RejectHarness as Harness } from "./reject-test-kit";

const noteReasons =
  approvalReasonsFixtures.v1.data.find((entry) => entry.subject_type === "note")
    ?.reasons ?? [];

function RejectHarness(props: Omit<Parameters<typeof Harness>[0], "reasons">) {
  return <Harness reasons={noteReasons} {...props} />;
}

const LONG = "x".repeat(501);

describe("RejectDialog (O7)", () => {
  it("O7 holds one reason at a time", async () => {
    const user = userEvent.setup();
    renderOverlay(<RejectHarness />);
    const dialog = await screen.findByRole("dialog", {
      name: "Reject the note",
    });
    expect(dialog).toHaveAccessibleDescription(
      "The reason goes to the cell's history and helps CellScribe learn.",
    );
    const radios = screen.getAllByRole("radio");
    expect(radios.map((radio) => radio.textContent)).toEqual([
      "A figure is wrong",
      "The cause is wrong",
      "Not enough evidence",
      "Not a real issue",
      "Other",
    ]);
    expect(
      radios.every((radio) => radio.getAttribute("aria-checked") === "false"),
    ).toBe(true);
    expect(radios[0]).toHaveFocus();
    await user.click(screen.getByRole("radio", { name: "The cause is wrong" }));
    await user.click(
      screen.getByRole("radio", { name: "Not enough evidence" }),
    );
    expect(
      screen.getByRole("radio", { name: "The cause is wrong" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: "Not enough evidence" }),
    ).toBeChecked();
  });

  it("O7 checks the reason and the note", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderOverlay(<RejectHarness onSubmit={onSubmit} />);
    await user.click(
      await screen.findByRole("button", { name: "Reject note" }),
    );
    expect(await screen.findByText("Choose a reason.")).toBeVisible();
    expect(screen.getAllByRole("radio")[0]).toHaveFocus();
    await user.click(screen.getByRole("radio", { name: "Other" }));
    await waitFor(() =>
      expect(screen.queryByText("Choose a reason.")).toBeNull(),
    );
    await user.click(screen.getByRole("button", { name: "Reject note" }));
    expect(
      await screen.findByText("Say why you're rejecting it."),
    ).toBeVisible();
    const note = screen.getByRole("textbox", {
      name: "What should it say instead?",
    });
    expect(note).toHaveFocus();
    await user.click(note);
    await user.paste(LONG);
    await user.click(screen.getByRole("button", { name: "Reject note" }));
    expect(
      await screen.findByText("Keep it under 500 characters."),
    ).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
    await user.clear(note);
    await user.type(note, "Ring was healthy");
    await user.click(screen.getByRole("button", { name: "Reject note" }));
    await waitFor(() =>
      expect(onSubmit.mock.calls[0]?.[0]).toEqual({
        reasonCode: "other",
        note: "Ring was healthy",
      }),
    );
  });

  it("O7 restores a draft on opening and reports each change to it", async () => {
    const user = userEvent.setup();
    const onDraftChange = vi.fn();
    const draft = { reasonCode: "cause_wrong", note: "Checked overnight" };
    renderOverlay(
      <RejectHarness draft={draft} onDraftChange={onDraftChange} />,
    );
    expect(
      await screen.findByRole("radio", { name: "The cause is wrong" }),
    ).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "The cause is wrong" }),
    ).toHaveFocus();
    expect(screen.getByRole("textbox")).toHaveValue("Checked overnight");
    await user.type(screen.getByRole("textbox"), "!");
    expect(onDraftChange).toHaveBeenLastCalledWith({
      reasonCode: "cause_wrong",
      note: "Checked overnight!",
    });
  });

  it("O7 closes on Cancel", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderOverlay(<RejectHarness onClose={onClose} />);
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("O7 closes on Escape, never on the scrim", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onClose = vi.fn();
    renderOverlay(<RejectHarness onClose={onClose} />);
    await screen.findByRole("dialog");
    const scrim = document.querySelector("[data-glass-overlay=modal] > *");
    expect(scrim).not.toBeNull();
    if (scrim) await user.click(scrim);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("O7 shows the sending form and holds Escape while it sends", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderOverlay(
      <RejectHarness status={{ kind: "sending" }} onClose={onClose} />,
    );
    const submit = await screen.findByRole("button", { name: "Reject note" });
    expect(submit).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Rejecting the note");
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("O7 opened before its reasons arrive puts the first focus on the first chip when they do", async () => {
    const { rerender } = renderOverlay(<RejectHarness loading />);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog).toHaveFocus());
    expect(screen.getByRole("textbox")).not.toHaveFocus();
    rerender(<RejectHarness />);
    await waitFor(() => expect(screen.getAllByRole("radio")[0]).toHaveFocus());
    expect(screen.getAllByRole("radio")[0]).not.toBeChecked();
  });

  it("O7 does not take the focus back from someone already typing", async () => {
    const user = userEvent.setup();
    const { rerender } = renderOverlay(<RejectHarness loading />);
    await screen.findByRole("dialog");
    await user.type(screen.getByRole("textbox"), "Already");
    rerender(<RejectHarness />);
    await screen.findByRole("radio", { name: "Other" });
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(screen.getByRole("textbox")).toHaveValue("Already");
  });

  it("O7 shows four chip skeletons while the reasons load", async () => {
    renderOverlay(<RejectHarness loading />);
    const submit = await screen.findByRole("button", { name: "Reject note" });
    expect(submit).toHaveAttribute("aria-disabled", "true");
    expect(submit).toHaveAccessibleDescription("Loading the reasons");
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });
});
// Unit tests of O7's dialog: one reason at a time, the checks, the draft, closing, sending and the loading reasons.

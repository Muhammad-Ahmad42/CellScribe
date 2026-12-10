import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderOverlay } from "@/components/overlays/overlay-test-kit";

import { ActionButton } from "./action-button";

describe("ActionButton (Buttons board, 06 §8)", () => {
  it("acts as a plain Button when allowed", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderOverlay(
      <ActionButton allowed kind="primary" onClick={onClick}>
        Approve
      </ActionButton>,
    );
    const button = screen.getByRole("button", { name: "Approve" });
    expect(button).not.toHaveAttribute("aria-disabled");
    await user.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("stays focusable but does nothing when not allowed", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderOverlay(
      <ActionButton
        allowed={false}
        reason="Reviewers approve replies"
        onClick={onClick}
      >
        Approve
      </ActionButton>,
    );
    const button = screen.getByRole("button", { name: "Approve" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("explains itself on keyboard focus", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <ActionButton allowed={false} reason="Reviewers approve replies">
        Approve
      </ActionButton>,
    );
    await user.tab();
    expect(screen.getByRole("button", { name: "Approve" })).toHaveFocus();
    const tip = await screen.findByRole("tooltip");
    expect(tip).toHaveTextContent("Reviewers approve replies");
  });

  it("is described by its reason at all times, with no focus and no hover", () => {
    renderOverlay(
      <ActionButton allowed={false} reason="Reviewers approve replies">
        Approve
      </ActionButton>,
    );
    expect(
      screen.getByRole("button", { name: "Approve" }),
    ).toHaveAccessibleDescription("Reviewers approve replies");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("stays described once while its tooltip shows, and after it closes", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <ActionButton allowed={false} reason="Reviewers approve replies">
        Approve
      </ActionButton>,
    );
    await user.tab();
    await screen.findByRole("tooltip");
    const button = screen.getByRole("button", { name: "Approve" });
    expect(button).toHaveAccessibleDescription("Reviewers approve replies");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    expect(button).toHaveAccessibleDescription("Reviewers approve replies");
  });

  it("keeps the caller's own description before the reason", () => {
    renderOverlay(
      <>
        <span id="hint">External reply</span>
        <ActionButton
          allowed={false}
          reason="Reviewers approve replies"
          aria-describedby="hint"
        >
          Approve
        </ActionButton>
      </>,
    );
    expect(
      screen.getByRole("button", { name: "Approve" }),
    ).toHaveAccessibleDescription("External reply Reviewers approve replies");
  });

  it("keeps showing its reason through the scroll that the focus causes", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <ActionButton allowed={false} reason="Reviewers approve replies">
        Approve
      </ActionButton>,
    );
    await user.tab();
    await screen.findByRole("tooltip");
    fireEvent.scroll(document);
    await new Promise((done) => setTimeout(done, 50));
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    await user.tab();
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  });

  it("describes nothing when it is allowed", () => {
    renderOverlay(
      <ActionButton allowed reason="Reviewers approve replies">
        Approve
      </ActionButton>,
    );
    expect(
      screen.getByRole("button", { name: "Approve" }),
    ).not.toHaveAccessibleDescription();
  });

  it("explains itself on hover", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <ActionButton allowed={false} reason="Reviewers approve replies">
        Approve
      </ActionButton>,
    );
    await user.hover(screen.getByRole("button", { name: "Approve" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Reviewers approve replies",
    );
  });

  it("shows the disabled form with no tooltip when no reason is given", () => {
    renderOverlay(<ActionButton allowed={false}>Approve</ActionButton>);
    const button = screen.getByRole("button", { name: "Approve" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button.className).toContain(
      "aria-disabled:bg-control-fill-disabled",
    );
  });
});
// Unit tests of ActionButton: allowed acts; not allowed holds back the click, stays focusable, always described, its tooltip kept.

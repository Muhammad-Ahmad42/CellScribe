import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderOverlay } from "./overlay-test-kit";
import { Toast } from "./toast";
import { ToastRegion } from "./toast-region";

function region(children: React.ReactNode) {
  return renderOverlay(
    <ToastRegion label="Notification" regionLabel="Notifications ({hotkey})">
      {children}
    </ToastRegion>,
  );
}

describe("Toast (Dialogs board)", () => {
  it("shows a status toast in the inverse look with its check icon", async () => {
    region(<Toast message="Reply sent · Optimisation team" />);
    const message = await screen.findByText("Reply sent · Optimisation team");
    const toast = message.closest("[role]");
    expect(toast).toHaveAttribute("role", "status");
    expect(toast?.querySelector("svg")).not.toBeNull();
    expect(toast?.className).toContain("bg-inverse");
    expect(toast?.className).toContain("min-h-bar");
    expect(toast?.className).toContain("rounded-bar");
  });

  it("raises a failure as an alert with its underlined inverse action", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    region(
      <Toast
        tone="alert"
        message="Couldn't send the report"
        action={{ label: "Retry", altText: "Retry sending", onSelect }}
      />,
    );
    const toast = await screen.findByRole("alert");
    expect(toast).toHaveTextContent("Couldn't send the report");
    const retry = screen.getByRole("button", { name: "Retry" });
    expect(retry.className).toContain("text-on-inverse");
    expect(retry.className).toContain("underline");
    await user.click(retry);
    expect(onSelect).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("stacks in a labelled corner region above the phone's bottom bar", () => {
    region(null);
    const list = screen.getByRole("region", { name: /Notifications/ });
    const viewport = list.firstElementChild;
    expect(document.querySelector("ol, li")).toBeNull();
    expect(viewport?.className).toContain("bottom-bottombar");
    expect(viewport?.className).toContain("tablet:bottom-0");
  });
});
// Unit tests of the Toast and its region: status and alert tones, the inverse look, the action and the corner list.

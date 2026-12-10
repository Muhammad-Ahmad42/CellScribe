import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ToastBar } from "./toast-bar";

describe("ToastBar (Dialogs board)", () => {
  it("draws a status toast outside Radix when detached", () => {
    render(
      <ToastBar
        detached
        message="Reply sent · Optimisation team"
        action={{ label: "View thread", altText: "View the thread" }}
      />,
    );
    const toast = screen.getByRole("status");
    expect(toast.tagName).toBe("DIV");
    expect(toast).toHaveTextContent("Reply sent · Optimisation team");
    expect(toast.className).toContain("bg-inverse");
    expect(toast.className).toContain("min-h-bar");
    expect(toast.querySelector("svg")).not.toBeNull();
    const view = screen.getByRole("button", { name: "View thread" });
    expect(view.className).toContain("underline");
    expect(view.className).toContain("text-on-inverse");
  });

  it("raises a failure as an alert and takes a caller's width", () => {
    render(
      <ToastBar
        detached
        alert
        message="Couldn't send the report"
        className="flex-1"
      />,
    );
    const toast = screen.getByRole("alert");
    expect(toast.className).toContain("flex-1");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
// Unit tests of the ToastBar: the detached status and alert toasts, the inverse look and the underlined action.

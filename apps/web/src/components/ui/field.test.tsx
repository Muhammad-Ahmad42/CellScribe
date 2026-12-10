import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Field } from "./field";
import { Input } from "./input";

describe("Field (Inputs board)", () => {
  it("labels the control and describes it with the help", () => {
    render(
      <Field label="Workspace name" help="Shown in the top bar.">
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText("Workspace name");
    expect(input).toHaveAccessibleDescription("Shown in the top bar.");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("shows an error with an icon and marks the control invalid", () => {
    const { container } = render(
      <Field label="Invite" help="Help" error="Enter a full address">
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText("Invite");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a full address");
    expect(container.querySelector("svg")).not.toBeNull();
    expect(screen.queryByText("Help")).toBeNull();
  });

  it("puts an action at the end of the label row, after the label in the tab order", () => {
    render(
      <Field label="Password" labelEnd={<button type="button">Forgot?</button>}>
        {(control) => <Input {...control} />}
      </Field>,
    );
    const link = screen.getByRole("button", { name: "Forgot?" });
    const label = screen.getByText("Password");
    expect(link.parentElement).toBe(label.parentElement);
    expect(link.parentElement).toHaveClass("justify-between");
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });
});
// Unit tests of the field: its roles, states and events.

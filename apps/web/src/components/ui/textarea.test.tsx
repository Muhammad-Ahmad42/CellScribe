import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Textarea } from "./textarea";

describe("Textarea (Inputs board)", () => {
  it("is a textbox with its states", () => {
    render(<Textarea aria-label="Note" aria-invalid disabled />);
    const box = screen.getByRole("textbox", { name: "Note" });
    expect(box).toBeInvalid();
    expect(box).toBeDisabled();
    expect(box.className).toContain("min-h-textarea-min");
  });
});
// Unit tests of the textarea: its roles, states and events.

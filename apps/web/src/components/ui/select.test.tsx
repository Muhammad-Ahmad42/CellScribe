import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { Select } from "./select";

const options = [
  { value: "n", label: "North cluster" },
  { value: "s", label: "South cluster" },
];

beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.releasePointerCapture = () => {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe("Select (Inputs board)", () => {
  it("shows the chosen label on a combobox trigger", () => {
    render(<Select aria-describedby="x" options={options} value="n" />);
    expect(screen.getByRole("combobox")).toHaveTextContent("North cluster");
  });

  it("opens a list of options and raises the choice", async () => {
    const onValueChange = vi.fn();
    render(
      <Select options={options} value="n" onValueChange={onValueChange} />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      await screen.findByRole("option", { name: "South cluster" }),
    );
    expect(onValueChange).toHaveBeenCalledWith("s");
  });

  it("reaches every option of a long list by keyboard, the last one too", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const cells = Array.from({ length: 40 }, (_, index) => ({
      value: `c${index + 1}`,
      label: `Cluster ${index + 1}`,
    }));
    render(<Select options={cells} value="c1" onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await screen.findAllByRole("option")).toHaveLength(40);
    const last = screen.getByRole("option", { name: "Cluster 40" });
    await user.keyboard("{End}");
    await waitFor(() => expect(last).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("c40");
  });

  it("can be disabled", () => {
    render(<Select options={options} disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });
});
// Unit tests of the select: its roles, states and events.

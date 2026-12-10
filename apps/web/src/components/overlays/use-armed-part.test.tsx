import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentType, createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { type Chunk, createChunk } from "@/lib/chunks";
import { ToastProvider, useToasts } from "@/lib/toasts";

import { useArmedPart } from "./use-armed-part";

type PartProps = { name: string };
type Load = () => Promise<ComponentType<PartProps>>;

const Part = ({ name }: PartProps) => <p>{name}</p>;

function Slot({ chunk }: { chunk: Chunk<PartProps> }) {
  const { armed, arm, view } = useArmedPart(chunk, "Couldn't open the menu.");
  if (!armed || !view) return <button onClick={() => arm(true)}>Open</button>;
  return createElement(view, { name: "the menu" });
}

function Toasts() {
  return useToasts().map((toast) => <p key={toast.id}>{toast.message}</p>);
}

function renderSlot(load: Load) {
  render(
    <ToastProvider>
      <Slot chunk={createChunk(load)} />
      <Toasts />
    </ToastProvider>,
  );
}

describe("useArmedPart (B69)", () => {
  it("asks for nothing until the first press, then shows the part", async () => {
    const load = vi.fn<Load>().mockResolvedValue(Part);
    renderSlot(load);
    expect(load).not.toHaveBeenCalled();
    await userEvent.setup().click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByText("the menu")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("keeps the trigger and says so in a toast when the code fails, and asks again on the next press", async () => {
    const user = userEvent.setup();
    const load = vi.fn<Load>().mockRejectedValueOnce(new Error("down"));
    load.mockResolvedValue(Part);
    renderSlot(load);
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(
      await screen.findByText("Couldn't open the menu."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByText("the menu")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
// Unit tests of a part opened from a plain trigger: no load before the press, a toast and a second try after a failed load.

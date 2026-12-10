import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentType, createElement, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { type Chunk, createChunk } from "@/lib/chunks";
import { ToastProvider, useToasts } from "@/lib/toasts";

import { useOpenedPart } from "./use-opened-part";

type PartProps = { name: string };
type Load = () => Promise<ComponentType<PartProps>>;

const Part = ({ name }: PartProps) => <p>{name}</p>;

function Opener({ chunk }: { chunk: Chunk<PartProps> }) {
  const [open, setOpen] = useState(false);
  const view = useOpenedPart(chunk, {
    open,
    failed: "Couldn't open the form.",
    onFailed: () => setOpen(false),
  });
  return (
    <>
      <button onClick={() => setOpen(true)}>Reject</button>
      <p>{open ? "open" : "closed"}</p>
      {open && view ? createElement(view, { name: "the dialog" }) : null}
    </>
  );
}

function Toasts() {
  return useToasts().map((toast) => <p key={toast.id}>{toast.message}</p>);
}

function renderOpener(load: Load) {
  render(
    <ToastProvider>
      <Opener chunk={createChunk(load)} />
      <Toasts />
    </ToastProvider>,
  );
}

describe("useOpenedPart (B69)", () => {
  it("loads the part as it opens", async () => {
    const load = vi.fn<Load>().mockResolvedValue(Part);
    renderOpener(load);
    expect(load).not.toHaveBeenCalled();
    await userEvent.setup().click(screen.getByRole("button"));
    expect(await screen.findByText("the dialog")).toBeInTheDocument();
  });

  it("says so in a toast and closes when the code fails, then asks again on the next opening", async () => {
    const user = userEvent.setup();
    const load = vi.fn<Load>().mockRejectedValueOnce(new Error("down"));
    load.mockResolvedValue(Part);
    renderOpener(load);
    await user.click(screen.getByRole("button"));
    expect(
      await screen.findByText("Couldn't open the form."),
    ).toBeInTheDocument();
    expect(screen.getByText("closed")).toBeInTheDocument();
    await user.click(screen.getByRole("button"));
    expect(await screen.findByText("the dialog")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
// Unit tests of a part opened from the page: loaded as it opens, a toast and a close after a failed load, a second try next time.

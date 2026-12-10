import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentType, createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { type Chunk, createChunk, useChunk } from ".";

type PartProps = { name: string };
type Load = () => Promise<ComponentType<PartProps>>;

const Part = ({ name }: PartProps) => <p>{name}</p>;
const down = new Error("the chunk did not load");

type ProbeProps = { chunk: Chunk<PartProps>; on?: boolean };

function Probe({ chunk, on = true }: ProbeProps) {
  const { view, error, retry } = useChunk(chunk, on);
  if (error) return <button onClick={retry}>{error.cause}</button>;
  return view ? createElement(view, { name: "the part" }) : <p>waiting</p>;
}

describe("useChunk", () => {
  it("waits for the part, then shows it, and shows it at once the next time", async () => {
    const load = vi.fn<Load>().mockResolvedValue(Part);
    const chunk = createChunk(load);
    const first = render(<Probe chunk={chunk} />);
    expect(screen.getByText("waiting")).toBeInTheDocument();
    expect(await screen.findByText("the part")).toBeInTheDocument();
    first.unmount();
    render(<Probe chunk={chunk} />);
    expect(screen.getByText("the part")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("gives an error for a part that failed, and Retry asks for it again", async () => {
    const load = vi.fn<Load>().mockRejectedValueOnce(down);
    load.mockResolvedValue(Part);
    render(<Probe chunk={createChunk(load)} />);
    const retry = await screen.findByRole("button", { name: "network" });
    await userEvent.setup().click(retry);
    expect(await screen.findByText("the part")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("asks for nothing while the part is not enabled", async () => {
    const load = vi.fn<Load>().mockResolvedValue(Part);
    render(<Probe chunk={createChunk(load)} on={false} />);
    await Promise.resolve();
    expect(load).not.toHaveBeenCalled();
    expect(screen.getByText("waiting")).toBeInTheDocument();
  });
});
// Unit tests of a part's chunk: its wait, its arrival, one load kept for good, a failure with a retry, and no load while off.

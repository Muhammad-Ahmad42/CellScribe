import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Dropzone } from "./dropzone";

function at(
  name: "dragOver" | "drop",
  target: Element,
  x: number,
  y: number,
  files: File[] = [],
) {
  const event = createEvent[name](target, { dataTransfer: { files } });
  Object.defineProperty(event, "clientX", { value: x });
  Object.defineProperty(event, "clientY", { value: y });
  fireEvent(target, event);
}

describe("Dropzone (Inputs board)", () => {
  it("raises the files chosen through the button's file input", async () => {
    const onFiles = vi.fn();
    const { container } = render(
      <Dropzone buttonLabel="Choose files" onFiles={onFiles}>
        {"Drop a file here"}
      </Dropzone>,
    );
    const file = new File(["x"], "kpi.csv", { type: "text/csv" });
    const input = container.querySelector("input") as HTMLInputElement;
    await userEvent.upload(input, file);
    expect(onFiles).toHaveBeenCalledWith([file]);
  });

  it("opens the chooser from the keyboard and takes dropped files", () => {
    const onFiles = vi.fn();
    const { container } = render(
      <Dropzone buttonLabel="Choose files" onFiles={onFiles} />,
    );
    const input = container.querySelector("input") as HTMLInputElement;
    const click = vi.spyOn(input, "click");
    fireEvent.click(screen.getByRole("button", { name: "Choose files" }));
    expect(click).toHaveBeenCalled();
    const file = new File(["x"], "a.csv");
    at("drop", container.firstElementChild as Element, 5, 6, [file]);
    expect(onFiles).toHaveBeenCalledWith([file], { x: 5, y: 6 });
  });

  it("raises the aim while dragging over and clears it on leave and drop", () => {
    const onAim = vi.fn();
    const onFiles = vi.fn();
    render(
      <Dropzone
        buttonLabel="Choose files"
        onAim={onAim}
        onFiles={onFiles}
        data-testid="zone"
      />,
    );
    const zone = screen.getByTestId("zone");
    at("dragOver", zone, 12, 7);
    expect(onAim).toHaveBeenLastCalledWith({ x: 12, y: 7 });
    fireEvent.dragLeave(zone);
    expect(onAim).toHaveBeenLastCalledWith(null);
    const file = new File(["x"], "a.csv");
    at("drop", zone, 30, 20, [file]);
    expect(onAim).toHaveBeenLastCalledWith(null);
    expect(onFiles).toHaveBeenCalledWith([file], { x: 30, y: 20 });
  });

  it("shows the drag-over state while files are over it and clears it on leave or drop", () => {
    const onFiles = vi.fn();
    render(
      <Dropzone
        buttonLabel="Choose files"
        onFiles={onFiles}
        data-testid="zone"
      />,
    );
    const zone = screen.getByTestId("zone");
    expect(zone.className).not.toContain("bg-primary-soft");
    fireEvent.dragOver(zone);
    expect(zone.className).toContain("border-primary");
    expect(zone.className).toContain("bg-primary-soft");
    fireEvent.dragLeave(zone);
    expect(zone.className).not.toContain("bg-primary-soft");
    fireEvent.dragOver(zone);
    fireEvent.drop(zone, {
      dataTransfer: { files: [new File(["x"], "a.csv")] },
    });
    expect(zone.className).not.toContain("bg-primary-soft");
  });

  it("can be pinned active, and spreads props and a class onto its root", () => {
    render(
      <Dropzone
        buttonLabel="Choose files"
        onFiles={vi.fn()}
        active
        data-demo="drag"
        className="mt-4"
      />,
    );
    const zone = screen.getByRole("button").closest("[data-demo]")!;
    expect(zone).toHaveAttribute("data-demo", "drag");
    expect(zone.className).toContain("bg-primary-soft");
    expect(zone.className).toContain("mt-4");
  });
});
// Unit tests of the dropzone: its roles, states and events.

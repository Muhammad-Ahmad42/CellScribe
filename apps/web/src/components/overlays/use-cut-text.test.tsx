import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Tooltip } from "./tooltip";
import { useCutText } from "./use-cut-text";

const NAME = "North region, Jeddah, Makkah and the western coast";

function Name() {
  const { text, tip } = useCutText();
  return (
    <Tooltip content={NAME} {...tip}>
      <button type="button">
        <span ref={text}>{NAME}</span>
      </button>
    </Tooltip>
  );
}

function drawnAt(scroll: number, client: number) {
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(scroll);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(client);
}

afterEach(() => vi.restoreAllMocks());

describe("useCutText (C1 §12, B58)", () => {
  it("opens the full name on keyboard focus while the name is cut", async () => {
    drawnAt(300, 120);
    render(<Name />);
    await userEvent.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(NAME);
  });

  it("opens it on hover while the name is cut", async () => {
    drawnAt(300, 120);
    render(<Name />);
    await userEvent.hover(screen.getByRole("button"));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(NAME);
  });

  it("closes on Escape", async () => {
    drawnAt(300, 120);
    render(<Name />);
    await userEvent.tab();
    await screen.findByRole("tooltip");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  });

  it("opens nothing for a focus the person did not move", async () => {
    drawnAt(300, 120);
    render(<Name />);
    const button = screen.getByRole("button");
    const matches = button.matches.bind(button);
    vi.spyOn(button, "matches").mockImplementation((selector) =>
      selector.includes(":focus-visible") ? false : matches(selector),
    );
    act(() => button.focus());
    expect(button).toHaveFocus();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("opens nothing while the name fits", async () => {
    drawnAt(120, 120);
    render(<Name />);
    await userEvent.tab();
    await userEvent.hover(screen.getByRole("button"));
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
// Unit tests of the cut text's tooltip: on focus and hover while cut, closed by Escape, none by code's focus or while the name fits.

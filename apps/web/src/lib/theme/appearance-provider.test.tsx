import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppearanceProvider } from "./appearance-provider";
import { useAppearance } from "./use-appearance";

function Switch() {
  const { mode, setMode } = useAppearance();
  return (
    <button type="button" onClick={() => setMode("light")}>
      {mode}
    </button>
  );
}

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
    }),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("AppearanceProvider", () => {
  it("keeps the document's first nonce when the layout renders again with a new one", async () => {
    const appended: Node[] = [];
    const append = document.head.appendChild.bind(document.head);
    vi.spyOn(document.head, "appendChild").mockImplementation((node) => {
      appended.push(node);
      return append(node);
    });
    const view = render(
      <AppearanceProvider nonce="first">
        <Switch />
      </AppearanceProvider>,
    );
    view.rerender(
      <AppearanceProvider nonce="second">
        <Switch />
      </AppearanceProvider>,
    );
    await act(async () => userEvent.click(screen.getByRole("button")));
    const styles = appended.filter(
      (node): node is HTMLStyleElement => node instanceof HTMLStyleElement,
    );
    expect(styles.length).toBeGreaterThan(0);
    for (const style of styles)
      expect(style.getAttribute("nonce")).toBe("first");
  });

  it("stores the chosen appearance under its own key", async () => {
    render(
      <AppearanceProvider>
        <Switch />
      </AppearanceProvider>,
    );
    await act(async () => userEvent.click(screen.getByRole("button")));
    expect(window.localStorage.getItem("cellscribe-appearance")).toBe("light");
  });
});
// Unit tests of the appearance provider: the nonce stays the document's first, and the choice is stored under its key.

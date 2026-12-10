import { readFileSync } from "node:fs";
import { join } from "node:path";

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { AppearanceProvider } from "@/lib/theme/appearance-provider";

import { DevToolbar } from "./dev-toolbar";
import { toolbarView } from "./toolbar-state";

export const toolbarWords: unknown = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/dev.json"), "utf8"),
);

export function resetToolbarWorld() {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }));
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => undefined;
  Element.prototype.scrollIntoView = () => undefined;
  window.sessionStorage.clear();
  setMockControls(DEFAULT_CONTROLS);
  toolbarView.setState(toolbarView.getInitialState());
}

const PAGE_HEADING = "Page";

export function renderToolbar() {
  return render(
    <AppearanceProvider>
      <main>
        <h1>{PAGE_HEADING}</h1>
      </main>
      <DevToolbar words={toolbarWords} />
    </AppearanceProvider>,
  );
}

export const toggleButton = () =>
  screen.getByRole("button", { name: "Development toolbar" });

export async function openToolbar() {
  renderToolbar();
  await userEvent.click(toggleButton());
  return screen.getByRole("region", { name: "Development toolbar" });
}

export async function pick(scope: HTMLElement, label: string, option: string) {
  await userEvent.click(within(scope).getByLabelText(label));
  await userEvent.click(await screen.findByRole("option", { name: option }));
}
// Test helper for the toolbar: its words, a jsdom stubbed for next-themes and Radix Select, rendering, opening and picking a choice.

import { screen } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import { CreateWorkspaceScreen } from "../components/create-workspace-screen";
import { ORGANISATION_ID, setupWords as words } from "./setup-test-kit";

export type User = ReturnType<typeof userEvent.setup>;

export const workspaceScreen = (fromWorkspaces = false) => (
  <CreateWorkspaceScreen
    organisationId={ORGANISATION_ID}
    page="Create workspace"
    words={words.workspace}
    common={words.common}
    access={words.access}
    fromWorkspaces={fromWorkspaces}
  />
);

export const field = (label: string) => screen.findByLabelText(label);
export const create = () =>
  screen.getByRole("button", { name: "Create the workspace" });

export async function chooseZone(user: User) {
  await user.click(screen.getByRole("combobox", { name: "Time zone" }));
  await user.click(
    await screen.findByRole("option", { name: /^Asia\/Riyadh/ }),
  );
}

export async function fillAll(user: User) {
  await user.type(await field("Workspace name"), "North region");
  const operator = screen.getByLabelText("Operator name");
  if (operator instanceof HTMLInputElement && !operator.value) {
    await user.type(operator, "Sample Telecom");
  }
  await user.type(screen.getByLabelText("Region"), "North");
  await user.type(screen.getByLabelText("Mailbox address"), "kpi-reports");
  await chooseZone(user);
}

export const browserIn = (timeZone: string) =>
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    timeZone,
  } as Intl.ResolvedDateTimeFormatOptions);

export function polyfillSelect() {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.releasePointerCapture = () => {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
// Test kit for B3: its screen, its fields, choosing the zone, filling every field, the browser's zone and the Select's jsdom gaps.

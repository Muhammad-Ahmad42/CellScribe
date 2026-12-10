import { readFileSync } from "node:fs";
import { join } from "node:path";

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import {
  holdReferenceMorning,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";

import { DevicesPage } from "../components/devices-page";
import { devicesWords } from "../lib/devices-words";
import { resetMockDevices } from "./devices-mock-state";

export { WS };

export const WAIT = { timeout: 4000 };
export const TABLE = { name: "Enrolled devices" };

export function testDevicesWords() {
  const file = join(process.cwd(), "messages", "en", "field", "devices.json");
  return devicesWords({ devices: JSON.parse(readFileSync(file, "utf8")) });
}

export function openDevices() {
  return renderInPage(
    <NuqsTestingAdapter>
      <DevicesPage
        workspaceId={WS}
        words={testDevicesWords()}
        access={testAccessWords()}
      />
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}

export function withDevicesControls() {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "workspace_admin" });
    resetMockDevices();
    holdReferenceMorning();
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
}

export const devicesTable = async () =>
  within(await screen.findByRole("table", TABLE, WAIT));

export async function issueFor(owner: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Issue a code" }));
  await user.click(await screen.findByRole("combobox", { name: "Owner" }));
  await user.click(await screen.findByRole("option", { name: owner }));
  await user.click(screen.getByRole("button", { name: "Issue code" }));
  return user;
}
// Test kit for J16: its words from the message file, the page in the frame's providers, a workspace admin, mocks reset, the code flow.

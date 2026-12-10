import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { EnergyPage } from "../components/energy-page";
import { energyWords } from "../lib/energy-words";

export const WS = NORTH.id;
export const WAIT = { timeout: 4000 };

export const testEnergyWords = () =>
  energyWords({
    "energy-savings": readMessages("changes/energy-savings"),
  });

export type EnergyOpening = {
  search?: string;
  variant?: string;
  controls?: Partial<MockControls>;
  onUrlUpdate?: OnUrlUpdateFunction;
};

export function setEnergyControls(opening: EnergyOpening = {}) {
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: WS,
    rolePreset: "engineer",
    release: "v2",
    variants: opening.variant ? { changes: opening.variant } : {},
    ...opening.controls,
  });
}

export function openEnergy(opening: EnergyOpening = {}) {
  setEnergyControls(opening);
  renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={opening.search ?? ""}
      onUrlUpdate={opening.onUrlUpdate}
    >
      <EnergyPage
        workspaceId={WS}
        words={testEnergyWords()}
        access={testAccessWords()}
      />
      <Toaster label="Notifications" regionLabel="Notifications" />
    </NuqsTestingAdapter>,
  );
  return { user: userEvent.setup() };
}

export const energyTable = () =>
  screen.findByRole("table", { name: "Energy-saving candidates" }, WAIT);

export async function energyRow(cell: string): Promise<HTMLElement> {
  const rows = within(await energyTable()).getAllByRole("row");
  const found = rows.find((row) => row.textContent?.includes(cell));
  if (!found) throw new Error(`No row for ${cell}`);
  return found;
}
// Test kit for D13: its words from the message file, the V2 mock controls, and the page in a workspace's providers with an address.

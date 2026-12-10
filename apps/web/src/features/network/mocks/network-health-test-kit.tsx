import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import {
  readMessages,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";

import { NetworkHealthPage } from "../components/network-health-page";
import {
  type NetworkHealthWords,
  networkHealthWords,
} from "../lib/network-health-words";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export const WAIT = { timeout: 4000 };

export const testHealthWords = (): NetworkHealthWords =>
  networkHealthWords({
    network: { "network-health": readMessages("network/network-health") },
  });

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function openHealth(opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <NetworkHealthPage
        workspaceId={WS}
        words={testHealthWords()}
        access={testAccessWords()}
        renderFilters={({ leading }) => <div>{leading}</div>}
      />
    </NuqsTestingAdapter>,
  );
  return { user: userEvent.setup() };
}

export const rowImage = (name: string) =>
  screen.findByRole("img", { name: new RegExp(`^${name}:`) }, WAIT);

export const lastQuery = (onUrlUpdate: { mock: { lastCall?: unknown[] } }) =>
  (onUrlUpdate.mock.lastCall?.[0] as { queryString: string }).queryString;
// Test kit for D6: its words from the message file, and the page rendered in a frame with an address and the filters' slot as the controls.

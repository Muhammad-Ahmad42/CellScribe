import { screen, within } from "@testing-library/react";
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

import { ChangesPage } from "../components/changes-page";
import { type ChangesWords, changesWords } from "../lib/changes-words";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export const WAIT = { timeout: 4000 };

export const testChangesWords = (): ChangesWords =>
  changesWords({ list: readMessages("changes/list") });

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function openChanges(opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <ChangesPage
        workspaceId={WS}
        words={testChangesWords()}
        access={testAccessWords()}
      />
    </NuqsTestingAdapter>,
  );
  return { user: userEvent.setup() };
}

export async function changeRows(): Promise<HTMLElement[]> {
  const table = await screen.findByRole(
    "table",
    { name: "Registered changes" },
    WAIT,
  );
  return within(table).getAllByRole("row").slice(1);
}

export async function rowOf(summary: string): Promise<HTMLElement> {
  const rows = await changeRows();
  const found = rows.find((row) => row.textContent?.includes(summary));
  if (!found) throw new Error(`No row for ${summary}`);
  return found;
}

export const registerButton = () =>
  screen.findByRole("button", { name: "Register a change" }, WAIT);
// Test kit for D9: its words from the message file, the page rendered in a frame with an address, and its rows by summary.

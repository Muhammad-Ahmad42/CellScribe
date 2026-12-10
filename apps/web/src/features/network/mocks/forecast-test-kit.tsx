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

import { ForecastsPage } from "../components/forecasts-page";
import { type ForecastWords, forecastWords } from "../lib/forecast-words";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export const WAIT = { timeout: 4000 };

export const testForecastWords = (): ForecastWords =>
  forecastWords({ forecasts: readMessages("network/forecasts") });

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function openForecasts(opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <ForecastsPage
        workspaceId={WS}
        words={testForecastWords()}
        access={testAccessWords()}
      />
    </NuqsTestingAdapter>,
  );
  return { user: userEvent.setup() };
}

export const tableFrame = () =>
  screen.findByRole(
    "region",
    { name: "Cells by weeks until congestion" },
    WAIT,
  );

export async function trendCard(cell: string): Promise<HTMLElement> {
  const cards = await screen.findAllByRole(
    "complementary",
    { name: cell },
    WAIT,
  );
  return cards.at(-1) as HTMLElement;
}

export function forecastRows(frame: HTMLElement): HTMLElement[] {
  const [table] = within(frame).getAllByRole("table");
  return within(table as HTMLElement)
    .getAllByRole("row")
    .slice(1);
}
// Test kit for D8: its words from the message file, and the page rendered in a frame with an address.

import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import type { ReactElement } from "react";

import { Toaster } from "@/components/feedback/toaster";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";

import {
  type ReportListWords,
  reportListWords,
} from "../lib/report-list-words";
import { newReportWordsOf } from "../lib/report-list-words";
import { reportListPage } from "./report-list.fixtures";
import type { Report } from "../schemas/report-schema";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export const testListWords = (): ReportListWords =>
  reportListWords(readMessages("reports"));

export const testNewReportWords = () =>
  newReportWordsOf(readMessages("reports"));

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function renderWithUrl(ui: ReactElement, opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  return renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      {ui}
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}

export function listPageOf(
  data: readonly Report[],
  more: { next_cursor?: string | null } = {},
) {
  return { ...reportListPage([...data], more.next_cursor ?? null) };
}
// Test kit for G1: its words from the message file, a page rendered with an address, and a page of reports.

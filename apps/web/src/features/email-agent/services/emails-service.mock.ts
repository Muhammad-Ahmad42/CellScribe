import { onMockControlsChanged, runMock } from "@/lib/mock";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { now } from "@/lib/clock";
import { zonedDay } from "@/lib/format";

import { emailOf } from "../mocks/emails-detail";
import { mockEmails } from "../mocks/emails-mock-state";
import { EMAILS_SOURCE as SOURCE, failEmails } from "../mocks/emails-problems";
import { summaryOf } from "../mocks/emails-summary";
import type { EmailListItem } from "../schemas/emails-schema";
import type { EmailFilters, EmailsService } from "./emails-service";

export { resetMockEmails } from "../mocks/emails-mock-state";

const PAGE_SIZE = 50;

function matches(item: EmailListItem, filters: EmailFilters): boolean {
  const { type, state, day } = filters;
  if (type && item.email_type !== type) return false;
  if (state && item.state !== state) return false;
  return !day || zonedDay(item.received_at, NORTH.time_zone) === day;
}

function page(workspaceId: string, filters: EmailFilters) {
  const rows = mockEmails(workspaceId).filter((item) => matches(item, filters));
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  const next_cursor = to < rows.length ? String(to) : null;
  return { data: rows.slice(from, to), next_cursor };
}

function one(workspaceId: string, emailId: string) {
  const found = mockEmails(workspaceId).find(({ id }) => id === emailId);
  return found ? emailOf(found) : failEmails("notFound");
}

export const emailsService: EmailsService = {
  listEmails: (workspaceId, filters) =>
    runMock(SOURCE, () => page(workspaceId, filters), {
      empty: { data: [], next_cursor: null },
    }),
  getEmail: (workspaceId, emailId) =>
    runMock(SOURCE, () => one(workspaceId, emailId)),
  getSummary: (workspaceId, day) =>
    runMock(
      SOURCE,
      () => {
        const rows = mockEmails(workspaceId);
        const shown = day ?? zonedDay(now(), NORTH.time_zone);
        return summaryOf(rows, shown, NORTH.time_zone, true);
      },
      {
        empty: summaryOf(
          [],
          zonedDay(now(), NORTH.time_zone),
          NORTH.time_zone,
          false,
        ),
      },
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock emails service: North's emails with F2's filters and paging, one email by ID, and a day's summary, under the scenario.

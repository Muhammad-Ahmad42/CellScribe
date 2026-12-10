import { now } from "@/lib/clock";
import { zonedDay } from "@/lib/format";
import { scenarioFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { SentReply, SentReplyPage } from "../schemas/sent-reply-schema";
import type { RepliesExport, SentFilters } from "../services/replies-service";
import { sentRepliesFixtures as fixtures } from "./sent-replies.fixtures";
import { failExportByVariant, failSent, SENT_SOURCE } from "./sent-problems";
import { sentRepliesCsv } from "./sent-replies-csv";

const PAGE_SIZE = 50;

function visible(workspaceId: string): readonly SentReply[] {
  const member = mockMember(workspaceId) ?? failSent("notFound");
  if (workspaceId !== NORTH.id) failSent("notFound");
  if (!member.can("replies.read")) failSent("forbidden");
  const external = member.flagOn("external_sends");
  const careAgent = !member.can("agent_runs.read");
  return fixtures.list.filter(({ kind }) => {
    if (kind === "external_reply" && !external) return false;
    return !careAgent || kind === "complaint_reply";
  });
}

function matching(workspaceId: string, filters: SentFilters) {
  const { release, kind, day } = filters;
  return visible(workspaceId).filter((reply) => {
    if (release === "on_its_own" && reply.release !== "on_its_own")
      return false;
    if (release === "after_approval" && reply.release === "on_its_own")
      return false;
    if (kind?.length && !kind.includes(reply.kind)) return false;
    return !day || zonedDay(reply.sent_at, NORTH.time_zone) === day;
  });
}

export function sentPage(
  workspaceId: string,
  filters: SentFilters,
): SentReplyPage {
  const rows = matching(workspaceId, filters);
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  const stale =
    scenarioFor(SENT_SOURCE) === "stale" ? fixtures.listStale : null;
  return {
    data: rows.slice(from, to),
    next_cursor: to < rows.length ? String(to) : null,
    stale,
  };
}

export function sentExport(
  workspaceId: string,
  filters: SentFilters,
): RepliesExport {
  failExportByVariant();
  const rows = matching(workspaceId, filters);
  const day = zonedDay(now(), NORTH.time_zone);
  const blob = new Blob([sentRepliesCsv(rows)], { type: "text/csv" });
  return { name: `sent-replies-${day}.csv`, blob, rows: rows.length };
}
// Mock only: North's sent replies as the person may read them, with F6's filters and paging, and the CSV of everything they match.

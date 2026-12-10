import { appError } from "@/lib/errors";
import { formatShortDay } from "@/lib/format";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type { ReportCreate } from "../schemas/new-report-schema";
import type { ReportCreated } from "../schemas/report-created-schema";
import type { Report } from "../schemas/report-schema";
import { newReportFixtures } from "./new-report.fixtures";
import { recipientListsFixtures } from "./recipient-lists.fixtures";
import { reportsFixtures } from "./reports.fixtures";

const NOW = "2026-11-18T05:40:00Z";
const idempotency = createMockIdempotency<ReportCreated>();
const kept: Report[] = [];
let counter = 0;

export const createdReportsKept = (): readonly Report[] => kept;

export function resetCreatedReports() {
  kept.length = 0;
  counter = 0;
  idempotency.reset();
}

function titleOf({ from, to }: ReportCreate["period"]) {
  const first = formatShortDay(from).split(" ");
  const last = formatShortDay(to);
  if (from === to) return `On-demand report · ${last}`;
  const [day = "", month = ""] = first;
  const same = last.endsWith(month);
  return `On-demand report · ${same ? day : formatShortDay(from)} to ${last}`;
}

function nextDue(schedule: NonNullable<ReportCreate["schedule"]>) {
  const [hour = "7", minute = "0"] = schedule.at_local.split(":");
  const utc = String((Number(hour) + 21) % 24).padStart(2, "0");
  const day = { daily: "19", weekly: "22", monthly: "01" }[schedule.cadence];
  const month = schedule.cadence === "monthly" ? "12" : "11";
  return `2026-${month}-${day}T${utc}:${minute}:00Z`;
}

function approvalFor(held: boolean): Report["approval"] {
  if (!held) return null;
  return {
    id: "019a8c43-9d44-7e55-8f66-b077c813d904",
    status: "pending",
    decision: null,
    requested_at: NOW,
    waiting_for_you: false,
    decided_by: null,
    decided_at: null,
    reason_label: null,
    allowed_actions: [],
  };
}

function build(body: ReportCreate, held: boolean): ReportCreated {
  counter += 1;
  const list = recipientListsFixtures.northRegion.data.find(
    ({ id }) => id === body.recipient_list_id,
  );
  const { latestDaily } = reportsFixtures;
  const report: Report = {
    ...latestDaily,
    id: `019a9300-${String(counter).padStart(4, "0")}-7a00-8b00-0c0d0e0f1a2b`,
    title: titleOf(body.period),
    kind: "on_demand",
    period: body.period,
    scope: { kind: "all" },
    created_at: NOW,
    built_at: null,
    status: "generating",
    sent_at: null,
    failed_at: null,
    health_score: null,
    health_reason: "not_built",
    recipient_list: list ? { name: list.name } : null,
    approval: approvalFor(held && list !== undefined),
    next_due_at: body.schedule ? nextDue(body.schedule) : null,
    counts: { ...latestDaily.counts, issues: 0, critical: 0, major: 0 },
  };
  kept.unshift(report);
  const { schedule } = body;
  return {
    report,
    schedule: schedule
      ? {
          id: `019a9210-${String(counter).padStart(4, "0")}-7071-9283-a4b5c6d7e8f9`,
          next_due_at: nextDue(schedule),
        }
      : null,
    job: { id: String(1900 + counter) },
  };
}

export function refusalFor(variant: string | null, body: ReportCreate) {
  if (variant === "unknownCells") return newReportFixtures.unknownCells;
  if (variant === "noAnalysedDay") return newReportFixtures.noAnalysedDay;
  const usable = recipientListsFixtures.northRegion.data.some(
    ({ id }) => id === body.recipient_list_id,
  );
  const needsList = body.recipient_list_id !== null && !usable;
  if (variant === "listNotUsable" || needsList) {
    return newReportFixtures.listNotUsable;
  }
  if (body.schedule && body.cells.kind === "list") {
    return appError("validation", {
      status: 422,
      title: "The request is not valid",
      fields: { cells: ["Schedules cover all cells or chosen groups."] },
      codes: { cells: ["schedule_cells_not_allowed"] },
    });
  }
  return null;
}

export function createMock(
  key: string,
  body: ReportCreate,
  variant: string | null,
) {
  return idempotency.run(key, body, () => {
    const refusal = refusalFor(variant, body);
    if (refusal) throw structuredClone(refusal);
    return build(body, variant === "createdHeld");
  });
}
// The mock side of POST /reports (O10 §6): one answer per Idempotency-Key, the report kept for G1's list, or a 422.

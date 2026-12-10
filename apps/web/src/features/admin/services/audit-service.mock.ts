import { now } from "@/lib/clock";
import { zonedDay } from "@/lib/format";
import { runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { auditChainFixtures } from "../mocks/audit-chain.fixtures";
import { auditCsvOf } from "../mocks/audit-csv";
import { auditDetailOf, removedText } from "../mocks/audit-detail.fixtures";
import {
  addExportEvent,
  mockChain,
  startMockCheck,
  subscribeAuditMock,
} from "../mocks/audit-mock-state";
import { failAudit } from "../mocks/audit-problems";
import { auditPageOf, auditRowsFor } from "../mocks/audit-read";
import type { AuditService } from "./audit-service";

const SOURCE = "admin";
const EXPORT_LIMIT = 10000;
const variant = () => variantFor(SOURCE);

const EXPORT_FAILURES = {
  auditExportTimeout: "timeout",
  auditExportTooLarge: "exportTooLarge",
  auditExportRateLimited: "rateLimited",
} as const;

function readList(cursor: string | undefined) {
  const chosen = variant();
  if (chosen === "auditListFails") failAudit("timeout");
  if (chosen === "auditListRateLimited") failAudit("rateLimited");
  if (chosen === "auditMoreFails" && cursor) failAudit("timeout");
}

function readEvent(workspaceId: string, seq: number) {
  if (variant() === "auditEventFails") failAudit("timeout");
  const found = auditRowsFor(workspaceId, {}).find((row) => row.seq === seq);
  if (!found) return failAudit("notFound");
  const detail = auditDetailOf(found);
  if (variant() === "auditTextRemoved" && detail.text) {
    detail.text = removedText("2026-08-10T06:00:00Z");
  }
  return detail;
}

function exportFor(
  workspaceId: string,
  filters: Parameters<AuditService["exportCsv"]>[1],
) {
  const chosen = variant();
  const failure =
    chosen && chosen in EXPORT_FAILURES
      ? EXPORT_FAILURES[chosen as keyof typeof EXPORT_FAILURES]
      : null;
  if (failure) failAudit(failure);
  const rows = auditRowsFor(workspaceId, filters);
  if (rows.length > EXPORT_LIMIT) failAudit("exportTooLarge");
  const body = auditCsvOf(rows, NORTH.time_zone);
  addExportEvent(workspaceId);
  const day = zonedDay(now(), NORTH.time_zone);
  const blob = new Blob([body], { type: "text/csv" });
  return { name: `audit-log-${day}.csv`, blob };
}

export const auditService: AuditService = {
  list: (workspaceId, filters) =>
    runMock(
      SOURCE,
      () => {
        readList(filters.cursor);
        return auditPageOf(workspaceId, filters);
      },
      { empty: { data: [], total: 0, next_cursor: null, actor_label: null } },
    ),
  get: (workspaceId, seq) => runMock(SOURCE, () => readEvent(workspaceId, seq)),
  chain: (workspaceId) =>
    runMock(SOURCE, () => mockChain(workspaceId), {
      empty: auditChainFixtures.empty,
    }),
  verify: (workspaceId) => runMock(SOURCE, () => startMockCheck(workspaceId)),
  exportCsv: (workspaceId, filters) =>
    runMock(SOURCE, () => exportFor(workspaceId, filters)),
  subscribe: subscribeAuditMock,
};
// The mock audit service: North's events filtered and paged, one event, the chain and its check, and the CSV, under the admin scenario.

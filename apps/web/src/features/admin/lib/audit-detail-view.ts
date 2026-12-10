import { formatCount, formatInstantDayWithYear } from "@/lib/format";

import type { AuditDetailRow } from "../schemas/audit-schema";
import { clockWithSeconds } from "./audit-view";

export function whenOf(at: string, zone: string): string {
  const day = formatInstantDayWithYear(at, zone);
  return `${day} · ${clockWithSeconds(at, zone)} ${zone}`;
}

export function utcOf(at: string): string {
  const instant = Date.parse(at);
  return Number.isNaN(instant) ? at : new Date(instant).toISOString();
}

export function detailValueOf(row: AuditDetailRow, zone: string): string {
  if (row.format === "time" && !Number.isNaN(Date.parse(row.value))) {
    return whenOf(row.value, zone);
  }
  if (row.format === "number" && /^-?\d+(\.\d+)?$/.test(row.value)) {
    return formatCount(Number(row.value));
  }
  return row.value;
}

export const MONO_FORMATS: readonly AuditDetailRow["format"][] = [
  "code",
  "hash",
];
// The event drawer's values (J14 §4.3): when in the zone with its name, the UTC instant, and detail rows set by format, as plain text.

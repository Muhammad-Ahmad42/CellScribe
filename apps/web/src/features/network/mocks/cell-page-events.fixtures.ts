import type { CellEvent } from "../lib/cell-page-types";
import { ISSUE_NR04122 } from "./cell-page-cells.fixtures";
import { dayBefore, seeded } from "./cell-page-seed";

const OSS_ALARMS = "OSS alarm feed";
const OSS_CM = "OSS configuration log";

const first: CellEvent[] = [
  {
    id: "kpi-drop-17nov",
    at: "2026-11-17T03:00:00Z",
    kind: "kpi_drop",
    title: "PSCell change success fell to 51.5%",
    detail: "Normal 74.5% (range 71.8 to 77.2%)",
    source: "CellScribe analysis",
    cleared_at: null,
    ref: { kind: "issue", id: ISSUE_NR04122 },
  },
  {
    id: "alarm-88213",
    at: "2026-11-16T23:10:00Z",
    kind: "alarm",
    title: "X2 link down",
    detail: "Major alarm on the transport port",
    source: OSS_ALARMS,
    cleared_at: null,
    ref: null,
  },
  {
    id: "alarm-88102",
    at: "2026-11-16T19:42:00Z",
    kind: "alarm",
    title: "Transport latency high",
    detail: "Minor alarm on ring R-12",
    source: OSS_ALARMS,
    cleared_at: "2026-11-16T21:05:00Z",
    ref: null,
  },
];

const OLDER = [
  ["parameter_change", "Handover offset changed from 2 to 3 dB", OSS_CM],
  ["alarm", "Cell degraded", OSS_ALARMS],
  ["registered_change", "Antenna tilt change on site 0412", "Change register"],
  ["software_upgrade", "Baseband software upgraded", OSS_CM],
  ["hardware_change", "Radio unit replaced", OSS_CM],
] as const;

const REGISTERED = "019a7f10-2b3c-7d4e-8f5a-6b7c8d9e0f1a";

function older(index: number, random: () => number): CellEvent {
  const [kind, title, source] = OLDER[index % OLDER.length] ?? OLDER[0];
  const hour = String(Math.floor(random() * 24)).padStart(2, "0");
  const at = `${dayBefore("2026-11-08", index)}T${hour}:20:00Z`;
  return {
    id: `event-${index}`,
    at,
    kind,
    title,
    detail: null,
    source,
    cleared_at: kind === "alarm" ? at.replace(":20:", ":55:") : null,
    ref:
      kind === "registered_change" ? { kind: "change", id: REGISTERED } : null,
  };
}

const random = seeded(88213);

export const eventsNr04122: CellEvent[] = [
  ...first,
  ...Array.from({ length: 82 }, (_, index) => older(index, random)),
];
// D5's events (D5 §6): 17 Nov's KPI drop and 16 Nov's alarms, then older changes, alarms and registered changes on a fixed seed.

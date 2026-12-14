import type { Visit } from "../schemas/visits-schema";

type VisitCell = Visit["cells"][number];
type VisitChange = NonNullable<Visit["change"]>;
type Place = readonly [number, number];

const PLACES: Readonly<Record<string, Place>> = {
  "0174": [24.6997, 46.6623],
  "0227": [24.7104, 46.6751],
  "0233": [24.7188, 46.6812],
  "0388": [24.6921, 46.6544],
  "0412": [24.7012, 46.662],
  "0415": [24.6911, 46.7102],
};

const NO_PLACE: Place = [24.7, 46.66];
const placeOf = (code: string): Place => PLACES[code] ?? NO_PLACE;

export const STANDARD_TESTS: Visit["tests"] = [
  "download",
  "upload",
  "latency",
  "web",
];

export function siteOf(code: string): Visit["site"] {
  const [lat, lon] = placeOf(code);
  return { code, lat, lon };
}

export function visitCellOf(cell: {
  id: number;
  name: string;
  site: string;
}): VisitCell {
  const [, code = "0000", sector = "1"] = cell.name.split("_");
  const number = Number(sector);
  const [lat, lon] = placeOf(code);
  return {
    id: cell.id,
    name: cell.name,
    sector: number,
    band: "n78",
    pci: code === "0412" ? 224 + number : Number(code.slice(-2)) * 10 + number,
    azimuth_deg: (number - 1) * 120,
    lat,
    lon,
    open_issue:
      cell.name === "NR_0412_2"
        ? {
            severity: "critical",
            kpi_name: "PSCell change success",
            day: "2026-11-17",
            severity_reason: "Second day below normal on a busy cell",
          }
        : null,
  };
}

export function complaintOf(reason: string): NonNullable<Visit["complaint"]> {
  return {
    place: reason.replace(/^Complaint · /, "") || "Not given",
    time_of_day: "evenings",
    from_day: "2026-11-15",
    to_day: "2026-11-17",
    received_at: "2026-11-17T13:45:00Z",
    summary: "Slow mobile data in the evenings",
  };
}

export function pointsOf(n: number, code: string, total: number) {
  const [lat, lon] = placeOf(code);
  return Array.from({ length: total }, (_, index) => ({
    id: `019a9a60-1a2b-7c3d-8e4f-5a6b7c8d${String(n).padStart(2, "0")}${String(index + 1).padStart(2, "0")}`,
    number: index + 1,
    label: `Point ${index + 1}`,
    lat: Number((lat + index * 0.0009).toFixed(4)),
    lon: Number((lon + index * 0.0011).toFixed(4)),
    radius_m: 50,
  }));
}

export function routeOf(code: string): NonNullable<Visit["route"]> {
  const [lat, lon] = placeOf(code);
  const at = (step: number) => ({
    lat: Number((lat + step * 0.01).toFixed(4)),
    lon: Number((lon + step * 0.012).toFixed(4)),
  });
  return { length_m: 2400, path: [at(0), at(1), at(2)] };
}

type ChangeBase = Pick<VisitChange, "id" | "summary" | "ticket_ref">;

export function changeDetailOf(
  base: ChangeBase,
  phase: VisitChange["phase"],
): VisitChange {
  return {
    ...base,
    status: "done",
    planned_at: null,
    done_at: "2026-11-18T04:00:00Z",
    after_window_end: "2026-11-21T04:00:00Z",
    window_days: 3,
    phase,
    baseline: {
      recorded_at: "2026-11-17T12:10:00Z",
      ended_at: "2026-11-17T12:52:00Z",
      by_name: "Hamza Qureshi",
      point_count: 4,
      phone: { model: "Pixel 8", os: "Android 14" },
      server: "North region speed test",
    },
    verdict:
      phase === "validation"
        ? {
            state: "waiting_for_window",
            decided_at: null,
            target: null,
            guards: null,
            field_joined: false,
            field_result: null,
          }
        : null,
  };
}

export function plannedChangeOf(base: ChangeBase, dueAt: string): VisitChange {
  return {
    ...base,
    status: "planned",
    planned_at: dueAt,
    done_at: null,
    after_window_end: null,
    window_days: 3,
    phase: "baseline",
    baseline: null,
    verdict: null,
  };
}
// Mock only: the phone's parts of a visit (K3 §6, K7 §6): site places, cells with the open issue, complaint, points, route and change.

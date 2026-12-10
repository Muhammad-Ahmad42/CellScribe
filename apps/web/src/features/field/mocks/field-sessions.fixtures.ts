import type {
  FieldSession,
  SessionPoint,
  SessionResult,
  SessionValidation,
} from "../schemas/field-session-schema";
import {
  HAMZA_REF,
  PHONE,
  PLAN,
  reading,
  resultOf,
  TESTS,
  uid,
  UNITS,
} from "./session-fixture-kit";
import { SESSION_IDS } from "./visits.fixtures";

export const AFTER_0174_ID = "019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e06";
export const CHANGE_ID = "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01";
export const VERIFICATION_ID = "019a8e20-1a2b-7c3d-8e4f-5a6b7c8d9e01";

const CELLS = [
  { id: 4741, name: "NR_0174_1", band: "n78", azimuth_deg: 30 },
  { id: 4742, name: "NR_0174_2", band: "n78", azimuth_deg: 150 },
  { id: 4743, name: "NR_0174_3", band: "n78", azimuth_deg: 270 },
];
const cellRef = (index: number) => ({
  id: CELLS[index]!.id,
  name: CELLS[index]!.name,
});

const PLACES = [
  { lat: 24.7012, lon: 46.662, accuracy: 6, minute: 14 },
  { lat: 24.7005, lon: 46.6638, accuracy: 8, minute: 21 },
  { lat: 24.6989, lon: 46.6641, accuracy: 5, minute: 29 },
  { lat: 24.6981, lon: 46.6612, accuracy: 11, minute: 38 },
];

type Round = {
  day: string;
  hour: number;
  prefix: string;
  radio: readonly (readonly [number, number, number, number, number])[];
  values: readonly (readonly [number, number, number, number | null])[];
};

const BEFORE: Round = {
  day: "2026-11-17",
  hour: 12,
  prefix: "019a9a80",
  radio: [
    [1, 311, -94, -11.5, 9],
    [0, 310, -99, -12.5, 6.5],
    [2, 312, -103, -13.5, 3],
    [1, 311, -91, -10.5, 12],
  ],
  values: [
    [96.4, 18.2, 34, 2.8],
    [74.8, 14.1, 41, 3.4],
    [58.3, 11.7, 47, 4.1],
    [102.5, 20.4, 31, null],
  ],
};

const AFTER: Round = {
  day: "2026-11-18",
  hour: 11,
  prefix: "019a9ab0",
  radio: [
    [1, 311, -92, -11, 10.5],
    [0, 310, -95, -11.5, 9],
    [2, 312, -98, -12, 7],
    [1, 311, -90, -10, 12.5],
  ],
  values: [
    [118.3, 21, 28, 2.1],
    [92.6, 17.3, 33, 2.6],
    [81.9, 15.4, 36, 3],
    [110.2, 21.6, 29, 2.3],
  ],
};

function pointsOf(round: Round): SessionPoint[] {
  return PLACES.map((place, index) => {
    const [cell, pci, rsrp, rsrq, sinr] = round.radio[index]!;
    return {
      id: uid(round.prefix, index + 1),
      number: index + 1,
      lat: place.lat,
      lon: place.lon,
      accuracy_m: place.accuracy,
      at: `${round.day}T${round.hour}:${String(place.minute).padStart(2, "0")}:00Z`,
      serving: reading(cellRef(cell), pci, rsrp, rsrq, sinr),
    };
  });
}

function resultsOf(round: Round, points: SessionPoint[]): SessionResult[] {
  return points.flatMap((point, index) =>
    TESTS.map((test, slot) => {
      const value = round.values[index]![slot]!;
      return resultOf({
        prefix: `${round.prefix.slice(0, 7)}9`,
        n: index * 4 + slot + 1,
        test,
        value,
        at: point.at.replace(/:00Z$/, ":30Z"),
        place: { lat: point.lat ?? 0, lon: point.lon ?? 0 },
        pointId: point.id,
        failed: value === null,
      });
    }),
  );
}

const SITE = { code: "0174", lat: 24.6997, lon: 46.6623, cells: CELLS };

const VISIT = (day: string) => ({
  id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e07",
  day,
  kind: "change" as const,
  reason: "Change validation",
  site: SITE,
});

const CHANGE = {
  id: CHANGE_ID,
  summary: "X2 link repaired on ring R-12",
  ticket_ref: "CR-2291",
};

function sessionOf(
  id: string,
  [from, to]: [string, string],
  round: Round,
  phase: "before" | "after",
  validation: SessionValidation,
): FieldSession {
  const points = pointsOf(round);
  const results = resultsOf(round, points);
  return {
    id,
    started_at: from,
    ended_at: to,
    test_plan: PLAN,
    where: "points",
    phase,
    visit: VISIT(from.slice(0, 10)),
    recorded_by: HAMZA_REF,
    device: PHONE,
    upload: {
      state: "complete",
      samples_received: 180,
      results_received: results.length,
      last_received_at: phase === "before" ? "2026-11-17T13:04:00Z" : to,
    },
    points,
    results,
    nr_reporting: "full",
    route: null,
    validation,
    allowed_actions: ["export"],
    withheld_actions: [],
  };
}

const beforeRef = {
  id: SESSION_IDS.baseline0174,
  at: "2026-11-17T12:10:00Z",
  by: HAMZA_REF,
};
const afterRef = {
  id: AFTER_0174_ID,
  at: "2026-11-18T11:05:00Z",
  by: HAMZA_REF,
};

export function validationRows(): SessionValidation["points"] {
  const beforeValues = BEFORE.values;
  return PLACES.flatMap((_, index) =>
    TESTS.map((test, slot) => {
      const before = beforeValues[index]![slot]!;
      const after = AFTER.values[index]![slot]!;
      const difference =
        before === null || after === null
          ? null
          : Math.round((after - before) * 10) / 10;
      return {
        point: `Point ${index + 1}`,
        test,
        before,
        after,
        difference,
        unit: UNITS[test],
      };
    }),
  );
}

export const sessionBaseline0174 = sessionOf(
  SESSION_IDS.baseline0174,
  ["2026-11-17T12:10:00Z", "2026-11-17T12:52:00Z"],
  BEFORE,
  "before",
  {
    change: CHANGE,
    phase: "before",
    verdict_state: "waiting_for_window",
    window_end: "2026-11-21T04:00:00Z",
    verification: null,
    other_session: null,
    points: [],
  },
);

export const sessionAfter0174 = sessionOf(
  AFTER_0174_ID,
  ["2026-11-18T11:05:00Z", "2026-11-18T11:48:00Z"],
  AFTER,
  "after",
  {
    change: CHANGE,
    phase: "after",
    verdict_state: "pass",
    window_end: "2026-11-21T04:00:00Z",
    verification: {
      id: VERIFICATION_ID,
      verdict: "pass",
      decided_at: "2026-11-21T04:05:00Z",
    },
    other_session: beforeRef,
    points: validationRows(),
  },
);

export { afterRef };
// K14's fixtures at site 0174: the baseline and the after session of change CR-2291, four points each, with K7 §6's first-point figures.

import {
  type components,
  changeVerdictStateValues,
  changeVerdictValues,
  fieldSessionAllowed_actionsValues,
  fieldSessionNr_reportingValues,
  fieldSessionWhereValues,
  ratValues,
  sessionResultTestValues,
  sessionResultUnitValues,
  sessionUploadValues,
  sessionValidationPhaseValues,
  visitKindValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type FieldSession = components["schemas"]["FieldSession"];
export type SessionPoint = components["schemas"]["SessionPoint"];
export type SessionResult = components["schemas"]["SessionResult"];
export type SessionReading = components["schemas"]["RadioReading"];
export type SessionValidation = components["schemas"]["SessionValidation"];
export type SessionTrack = components["schemas"]["SessionTrack"];
export type SessionSample = components["schemas"]["SessionSample"];
export type SessionSamplePage = components["schemas"]["SessionSamplePage"];
export type SessionTest = SessionResult["test"];
export type SessionWithheld = components["schemas"]["WithheldAction"];

const text = z.string().check(z.minLength(1));
const count = z.int().check(z.gte(0));
const instant = z.iso.datetime({ offset: true });
const person = z.object({ id: z.uuid(), name: text });
const degrees = (limit: number) =>
  z.nullable(z.number().check(z.gte(-limit), z.lte(limit)));

const withheld = z.object({
  action: text,
  code: z.enum(withheldActionCodeValues),
  reason: text,
  required_roles: z.array(text),
});

const reading = z.object({
  cell: z.nullable(z.object({ id: z.int().check(z.gte(1)), name: text })),
  rat: z.enum(ratValues),
  pci: z.nullable(z.int().check(z.gte(0), z.lte(1007))),
  band: z.nullable(text),
  rsrp_dbm: z.nullable(z.number()),
  rsrq_db: z.nullable(z.number()),
  sinr_db: z.nullable(z.number()),
});

const point = z.object({
  id: z.uuid(),
  number: z.int().check(z.gte(1)),
  lat: degrees(90),
  lon: degrees(180),
  accuracy_m: z.nullable(z.number().check(z.gte(0))),
  at: instant,
  serving: z.nullable(reading),
});

const result = z.object({
  id: z.uuid(),
  point_id: z.nullable(z.uuid()),
  test: z.enum(sessionResultTestValues),
  value: z.nullable(z.number().check(z.gte(0))),
  unit: z.enum(sessionResultUnitValues),
  jitter_ms: z.nullable(z.number().check(z.gte(0))),
  at: instant,
  lat: z.nullable(z.number()),
  lon: z.nullable(z.number()),
  failure: z.nullable(
    z.object({ code: z.enum(["did_not_finish", "no_connection"]), text }),
  ),
});

const fieldPoint = z.object({
  point: text,
  test: z.enum(sessionResultTestValues),
  before: z.nullable(z.number()),
  after: z.nullable(z.number()),
  difference: z.nullable(z.number()),
  unit: z.enum(sessionResultUnitValues),
});

const validation = z.object({
  change: z.object({
    id: z.uuid(),
    summary: text,
    ticket_ref: z.nullable(text),
  }),
  phase: z.enum(sessionValidationPhaseValues),
  verdict_state: z.enum(changeVerdictStateValues),
  window_end: z.nullable(instant),
  verification: z.nullable(
    z.object({
      id: z.uuid(),
      verdict: z.enum(changeVerdictValues),
      decided_at: instant,
    }),
  ),
  other_session: z.nullable(
    z.object({ id: z.uuid(), at: instant, by: person }),
  ),
  points: z.array(fieldPoint),
});

const site = z.object({
  code: text,
  lat: degrees(90),
  lon: degrees(180),
  cells: z.array(
    z.object({
      id: z.int().check(z.gte(1)),
      name: text,
      band: z.nullable(text),
      azimuth_deg: z.nullable(z.int().check(z.gte(0), z.lte(359))),
    }),
  ),
});

export const fieldSessionSchema = z.object({
  id: z.uuid(),
  started_at: instant,
  ended_at: z.nullable(instant),
  test_plan: z.object({ id: z.uuid(), name: text }),
  where: z.enum(fieldSessionWhereValues),
  phase: z.nullable(z.enum(sessionValidationPhaseValues)),
  visit: z.object({
    id: z.uuid(),
    day: z.iso.date(),
    kind: z.enum(visitKindValues),
    reason: text,
    site,
  }),
  recorded_by: person,
  device: z.object({ model: text, os: text, app_version: text }),
  upload: z.object({
    state: z.enum(sessionUploadValues),
    samples_received: count,
    results_received: count,
    last_received_at: z.nullable(instant),
  }),
  points: z.array(point),
  results: z.array(result),
  nr_reporting: z.enum(fieldSessionNr_reportingValues),
  route: z.nullable(z.object({ distance_m: count, sample_count: count })),
  validation: z.nullable(validation),
  allowed_actions: z.array(z.enum(fieldSessionAllowed_actionsValues)),
  withheld_actions: z.array(withheld),
});

export const sessionTrackSchema = z.object({
  session_id: z.uuid(),
  distance_m: count,
  sample_count: count,
  line: z.object({
    type: z.literal("LineString"),
    coordinates: z.array(z.tuple([z.number(), z.number()])),
  }),
  times: z.array(instant),
});

export const sessionSamplePageSchema = z.object({
  data: z.array(
    z.object({
      at: instant,
      lat: degrees(90),
      lon: degrees(180),
      serving: reading,
    }),
  ),
  next_cursor: z.nullable(text),
  total: count,
});
// K14's shapes (K14 §6; contract Part C): one field session with its places, results and verdict, a route's line and its readings.

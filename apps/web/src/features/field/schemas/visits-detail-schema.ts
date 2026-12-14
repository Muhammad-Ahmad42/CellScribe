import {
  changeStatusValues,
  changeVerdictStateValues,
  fieldPointResultTestValues,
  fieldPointResultUnitValues,
  severityValues,
  verificationResultValues,
  visitChangeDetailPhaseValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));
const count = z.int().check(z.gte(0));
const instant = z.iso.datetime({ offset: true });
const person = z.object({ id: z.uuid(), name: text });
const day = z.iso.date();

export const degrees = (limit: number) =>
  z.nullable(z.number().check(z.gte(-limit), z.lte(limit)));

export const visitCell = z.object({
  id: z.int().check(z.gte(1)),
  name: text,
  sector: z.int().check(z.gte(1)),
  band: z.nullable(text),
  pci: z.nullable(z.int().check(z.gte(0), z.lte(1007))),
  azimuth_deg: z.nullable(z.int().check(z.gte(0), z.lte(359))),
  lat: degrees(90),
  lon: degrees(180),
  open_issue: z.nullable(
    z.object({
      severity: z.enum(severityValues),
      kpi_name: text,
      day,
      severity_reason: text,
    }),
  ),
});

export const complaint = z.object({
  place: text,
  time_of_day: z.nullable(text),
  from_day: day,
  to_day: day,
  received_at: instant,
  summary: text,
});

export const visitPoint = z.object({
  id: z.uuid(),
  number: z.int().check(z.gte(1)),
  label: text,
  lat: z.number().check(z.gte(-90), z.lte(90)),
  lon: z.number().check(z.gte(-180), z.lte(180)),
  radius_m: z.number().check(z.gt(0)),
});

export const route = z.object({
  length_m: count,
  path: z.array(z.object({ lat: z.number(), lon: z.number() })),
});

const baseline = z.object({
  recorded_at: instant,
  ended_at: instant,
  by_name: text,
  point_count: z.int().check(z.gte(1)),
  phone: z.object({ model: text, os: text }),
  server: z.nullable(text),
});

const sessionRef = z.object({ id: z.uuid(), at: instant, by: person });

const fieldResult = z.object({
  before_session: sessionRef,
  after_session: sessionRef,
  points: z.array(
    z.object({
      point: text,
      test: z.enum(fieldPointResultTestValues),
      before: z.nullable(z.number()),
      after: z.nullable(z.number()),
      difference: z.nullable(z.number()),
      unit: z.enum(fieldPointResultUnitValues),
    }),
  ),
});

const verdict = z.object({
  state: z.enum(changeVerdictStateValues),
  decided_at: z.nullable(instant),
  target: z.nullable(
    z.object({
      kpi_name: text,
      before: z.nullable(z.number()),
      after: z.nullable(z.number()),
      unit: text,
      result: z.enum(verificationResultValues),
    }),
  ),
  guards: z.nullable(z.object({ held: count, worse_beyond: count })),
  field_joined: z.boolean(),
  field_result: z.nullable(fieldResult),
});

export const changeDetail = z.object({
  id: z.uuid(),
  summary: text,
  ticket_ref: z.nullable(text),
  status: z.enum(changeStatusValues),
  planned_at: z.nullable(instant),
  done_at: z.nullable(instant),
  after_window_end: z.nullable(instant),
  window_days: z.int().check(z.gte(1), z.lte(30)),
  phase: z.enum(visitChangeDetailPhaseValues),
  baseline: z.nullable(baseline),
  verdict: z.nullable(verdict),
});
// The visit's phone parts for Zod: cells with open issues, complaint, points, route, and the change with baseline and verdict.

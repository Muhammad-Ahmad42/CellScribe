import type { LastVerdict, Validation, Verdict } from "../schemas/validation";
import {
  baseline0174,
  change0174,
  failVerdict,
  PIXEL_8,
  points0174,
  runSaved,
  runSynced,
  verdicts,
} from "./validation-parts.fixtures";

export type ValidationFixtureData = {
  validation: Validation;
  verdict: Verdict | null;
  lastRead: LastVerdict | null;
};

const visit0174 = "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e04";

const notRun: Validation = {
  visit_id: visit0174,
  site: "0174",
  phone: PIXEL_8,
  can_record: true,
  change: change0174,
  points: points0174({ before: true, after: false }),
  baseline: baseline0174,
  run: null,
};

const ran: Validation = {
  ...notRun,
  points: points0174({ before: true, after: true }),
  run: runSynced,
};

const lastRead: LastVerdict = {
  verdict: verdicts.waitingForWindow,
  read_at: "2026-11-18T11:52:00Z",
};

function fixture(
  validation: Validation,
  verdict: Verdict | null = null,
): ValidationFixtureData {
  return { validation, verdict, lastRead: verdict ? lastRead : null };
}

const farPoints = ran.points.map((point) =>
  point.number === 3 ? { ...point, distance_m: 31 } : point,
);

export const validationFixtures = {
  baselineOnly: fixture(notRun),
  waitingForSync: fixture({ ...ran, run: runSaved }),
  waitingForWindow: fixture(ran, verdicts.waitingForWindow),
  checking: fixture(ran, verdicts.checking),
  pass: fixture(ran, verdicts.pass),
  fail: fixture(ran, failVerdict),
  notEnoughData: fixture(ran, verdicts.notEnoughData),
  noBaseline: fixture({
    ...notRun,
    baseline: null,
    points: points0174({ before: false, after: false }),
  }),
  baselinePhase: fixture({
    ...notRun,
    change: {
      ...change0174,
      status: "planned",
      done_at: null,
      phase: "baseline",
    },
    baseline: null,
    points: points0174({ before: false, after: false }),
  }),
  recording: fixture({
    ...notRun,
    run: { ...runSaved, state: "recording", ended_at: null },
  }),
  afterWindow: fixture(
    {
      ...ran,
      run: { ...runSynced, started_at: "2026-11-21T05:10:00Z" },
    },
    verdicts.pass,
  ),
  anotherPhone: fixture(
    {
      ...ran,
      baseline: {
        ...baseline0174,
        phone: { model: "Galaxy A55", os: "Android 14" },
      },
    },
    verdicts.waitingForWindow,
  ),
  anotherServer: fixture(
    { ...ran, run: { ...runSynced, server: "Central speed test" } },
    verdicts.waitingForWindow,
  ),
  farFromPoint: fixture(
    { ...ran, points: farPoints },
    verdicts.waitingForWindow,
  ),
  notLinked: fixture({ ...notRun, change: null, points: [], baseline: null }),
  viewOnly: fixture({ ...ran, can_record: false }, verdicts.pass),
} satisfies Record<string, ValidationFixtureData>;

export type ValidationFixture = keyof typeof validationFixtures;
export const VALIDATION_FIXTURES = Object.keys(
  validationFixtures,
) as ValidationFixture[];
export const validationVisitId = visit0174;
// K7's fixtures for Site 0174 and CR-2291: one per verdict state, and the variants for the banners and the unlinked visit.

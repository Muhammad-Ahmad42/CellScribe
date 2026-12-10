import type {
  ChangeDetail,
  FieldResult,
  Verification,
} from "../lib/verification-types";
import {
  changeChecking,
  changeFailed,
  changeNotEnoughData,
  changePassed,
  changeRerun,
  changeWaiting,
} from "./change-detail.fixtures";
import { buildVerification, refOf } from "./verification-build";
import {
  failedKpis,
  notEnoughKpis,
  passedKpis,
} from "./verification-kpis.fixtures";

const id = (end: string) => `019a8e20-1a2b-7c3d-8e4f-5a6b7c8d9e${end}`;
const high = (pct: number) => ({ pct, word: "High", basis: null });

export const verificationPassed = buildVerification({
  id: id("01"),
  change: changePassed,
  verdict: "pass",
  decidedAt: "2026-11-21T04:05:00Z",
  kpis: passedKpis,
  confidence: high(94),
  seed: 1201,
});

const verificationFailed = buildVerification({
  id: id("02"),
  change: changeFailed,
  verdict: "fail",
  decidedAt: "2026-11-16T09:05:00Z",
  kpis: failedKpis,
  confidence: high(88),
  seed: 1202,
});

const notEnough = (verificationId: string, change: ChangeDetail, at: string) =>
  buildVerification({
    id: verificationId,
    change,
    verdict: "not_enough_data",
    decidedAt: at,
    kpis: notEnoughKpis,
    confidence: null,
    seed: 1203,
  });

const verificationEarlierChecking = notEnough(
  id("03"),
  changeChecking,
  "2026-11-17T06:05:00Z",
);
const verificationNotEnough = notEnough(
  id("04"),
  changeNotEnoughData,
  "2026-11-18T10:05:00Z",
);
const verificationRerunEarlier = {
  ...notEnough(id("06"), changeRerun, "2026-11-21T04:05:00Z"),
  latest: false,
  allowed_actions: [],
};
const verificationRerunLatest = buildVerification({
  id: id("05"),
  change: changeRerun,
  verdict: "pass",
  decidedAt: "2026-11-22T04:05:00Z",
  kpis: passedKpis,
  confidence: high(91),
  seed: 1205,
});

const SESSION = (sessionId: string, at: string) => ({
  id: `019a8e60-1a2b-7c3d-8e4f-5a6b7c8d9e${sessionId}`,
  at,
  by: { id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a82", name: "Omar Haddad" },
});

export const fieldResult: FieldResult = {
  before_session: SESSION("01", "2026-11-17T08:00:00Z"),
  after_session: SESSION("02", "2026-11-19T08:30:00Z"),
  points: [
    {
      point: "Site 0412 · sector 2",
      test: "download",
      before: 38.2,
      after: 61.7,
      difference: 23.5,
      unit: "Mbps",
    },
    {
      point: "Site 0412 · sector 2",
      test: "upload",
      before: 9.4,
      after: 14.1,
      difference: 4.7,
      unit: "Mbps",
    },
    {
      point: "Site 0412 · sector 2",
      test: "latency",
      before: 48,
      after: 31,
      difference: -17,
      unit: "ms",
    },
    {
      point: "Site 0413 · sector 1",
      test: "web",
      before: 2.9,
      after: 1.8,
      difference: -1.1,
      unit: "s",
    },
  ],
};

export const verificationPartial: Verification = buildVerification({
  id: id("01"),
  change: changePassed,
  verdict: "pass",
  decidedAt: "2026-11-21T04:05:00Z",
  kpis: passedKpis,
  confidence: high(94),
  seed: 1201,
  missingHours: [190, 191, 192, 193, 194, 195],
});

export const VERIFICATIONS: Readonly<Record<string, Verification>> = {
  [verificationPassed.id]: verificationPassed,
  [verificationFailed.id]: verificationFailed,
  [verificationEarlierChecking.id]: verificationEarlierChecking,
  [verificationNotEnough.id]: verificationNotEnough,
  [verificationRerunLatest.id]: verificationRerunLatest,
  [verificationRerunEarlier.id]: verificationRerunEarlier,
};

const withRefs = (change: ChangeDetail, list: Verification[]) => ({
  ...change,
  verifications: list.map(refOf),
});

export const CHANGES = {
  passed: withRefs(changePassed, [verificationPassed]),
  waiting: changeWaiting,
  checking: withRefs(changeChecking, [verificationEarlierChecking]),
  failed: withRefs(changeFailed, [verificationFailed]),
  notEnough: withRefs(changeNotEnoughData, [verificationNotEnough]),
  rerun: withRefs(changeRerun, [
    verificationRerunLatest,
    verificationRerunEarlier,
  ]),
} satisfies Record<string, ChangeDetail>;
// Mock only: D10's verifications by ID, each change with its verdicts newest first, Site 0412's field results, and six missing hours.

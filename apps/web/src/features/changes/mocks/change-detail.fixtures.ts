import type { ChangeDetail } from "../lib/verification-types";
import { DROPS, PSCELL, ringCells, THROUGHPUT } from "./verification-seed";

const id = (end: string) => `019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e${end}`;

export const CHANGE_IDS = {
  passed: id("01"),
  waiting: id("02"),
  checking: id("03"),
  failed: id("04"),
  notEnough: id("05"),
  rerun: id("06"),
} as const;

const AZIZ = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};
const MALIK = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a71",
  name: "Sara Malik",
};

const ring = ringCells(
  ["0412", "0413", "0414", "0415", "0416", "0417", "0418", "0419"],
  23,
  4180,
);

const done = (at: string, end: string) => ({
  status: "done" as const,
  planned_at: null,
  done_at: at,
  after_window_end: end,
});

const base = {
  window_days: 3,
  accepted: null,
  verifications: [],
  running: null,
};

export const changePassed: ChangeDetail = {
  ...base,
  ...done("2026-11-18T04:00:00Z", "2026-11-21T04:00:00Z"),
  id: CHANGE_IDS.passed,
  summary: "X2 link repaired on ring R-12",
  ticket_ref: "CR-2291",
  cell_count: ring.length,
  cells: ring,
  target_kpi: PSCELL,
  verdict_state: "pass",
  origin: "email",
  email_id: "019a8e05-3c4d-7e5f-8a6b-7c8d9e0f1a01",
  registered_by: null,
  registered_at: "2026-11-18T04:12:00Z",
  rollback: "Restore the earlier X2 route on ring R-12.",
};

export const changeWaiting: ChangeDetail = {
  ...base,
  ...done("2026-11-17T11:00:00Z", "2026-11-20T11:00:00Z"),
  id: CHANGE_IDS.waiting,
  summary: "Tilt +2° on NR_0291_3",
  ticket_ref: "CR-2304",
  cell_count: 1,
  cells: [{ id: 4293, name: "NR_0291_3" }],
  target_kpi: DROPS,
  verdict_state: "waiting_for_window",
  origin: "workspace",
  email_id: null,
  registered_by: AZIZ,
  registered_at: "2026-11-17T11:20:00Z",
  rollback: "Set the tilt back to its earlier value.",
};

export const changeChecking: ChangeDetail = {
  ...changeWaiting,
  ...done("2026-11-14T06:00:00Z", "2026-11-17T06:00:00Z"),
  id: CHANGE_IDS.checking,
  summary: "Neighbour list updated on site 0174",
  ticket_ref: null,
  cell_count: 3,
  cells: ringCells(["0174"], 3, 4520),
  target_kpi: PSCELL,
  verdict_state: "checking",
  registered_at: "2026-11-14T06:30:00Z",
  running: { job: { id: "3101" }, step: "Comparing the after window" },
};

export const changeFailed: ChangeDetail = {
  ...changePassed,
  ...done("2026-11-13T09:00:00Z", "2026-11-16T09:00:00Z"),
  id: CHANGE_IDS.failed,
  summary: "Handover offset lowered on site 0305",
  ticket_ref: "CR-2277",
  cell_count: 4,
  cells: ringCells(["0305", "0306"], 4, 4600),
  verdict_state: "fail",
  email_id: "019a8e05-3c4d-7e5f-8a6b-7c8d9e0f1a04",
  registered_at: "2026-11-13T09:10:00Z",
  rollback: "Set the offset back to its earlier value.",
};

export const changeNotEnoughData: ChangeDetail = {
  ...changeWaiting,
  ...done("2026-11-15T10:00:00Z", "2026-11-18T10:00:00Z"),
  id: CHANGE_IDS.notEnough,
  summary: "Power raised on NR_0388_1",
  ticket_ref: null,
  cells: [{ id: 4889, name: "NR_0388_1" }],
  target_kpi: THROUGHPUT,
  verdict_state: "not_enough_data",
  registered_by: MALIK,
  registered_at: "2026-11-15T10:05:00Z",
  rollback: null,
};

export const changeRerun: ChangeDetail = {
  ...changePassed,
  id: CHANGE_IDS.rerun,
  summary: "PCI clash fixed on site 0233",
  ticket_ref: "CR-2283",
  cell_count: 3,
  cells: ringCells(["0233"], 3, 4700),
  origin: "workspace",
  email_id: null,
  registered_by: MALIK,
};
// Mock only: D10's changes, D9's rows with every cell: passed (ring R-12, 23 cells), waiting, checking, failed, too little data, run twice.

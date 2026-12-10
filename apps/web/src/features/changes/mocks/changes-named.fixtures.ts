import type { ChangeRow } from "../schemas/changes-schema";
import { cellOf, ringR12 } from "./changes-cells.fixtures";
import { PSCELL_KPI } from "./changes-kpis.fixtures";

export const AZIZ = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};

export const HADDAD = {
  id: "019a6e8c-2f47-7b81-9d36-6a1e4c8b5f72",
  name: "Layla Haddad",
};

const ref = ({ id, name }: { id: number; name: string }) => ({ id, name });

export const X2_REPAIR_ID = "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01";

export const x2Repair: ChangeRow = {
  id: X2_REPAIR_ID,
  summary: "X2 link repaired on ring R-12",
  ticket_ref: "CR-2291",
  status: "done",
  planned_at: null,
  done_at: "2026-11-18T04:00:00Z",
  window_days: 3,
  after_window_end: "2026-11-21T04:00:00Z",
  cell_count: ringR12.length,
  cells: ringR12.slice(0, 10).map(ref),
  target_kpi: { ...PSCELL_KPI },
  verdict_state: "pass",
  accepted: { by: AZIZ, at: "2026-11-21T05:30:00Z" },
  origin: "email",
  email_id: "019a8e05-3c4d-7e5f-8a6b-7c8d9e0f1a01",
  registered_by: null,
  registered_at: "2026-11-18T04:12:00Z",
};

export const tiltChange: ChangeRow = {
  id: "019a8e10-2b3c-7d4e-9f5a-6b7c8d9e0f02",
  summary: "Tilt +2° on NR_0291_3",
  ticket_ref: "CR-2304",
  status: "done",
  planned_at: null,
  done_at: "2026-11-17T08:00:00Z",
  window_days: 3,
  after_window_end: "2026-11-20T08:00:00Z",
  cell_count: 1,
  cells: [ref(cellOf("NR_0291_3"))],
  target_kpi: null,
  verdict_state: "fail",
  accepted: null,
  origin: "workspace",
  email_id: null,
  registered_by: AZIZ,
  registered_at: "2026-11-17T08:20:00Z",
};

export const handoverOffset: ChangeRow = {
  id: "019a8e10-3c4d-7e5f-8a6b-7c8d9e0f1a03",
  summary: "Handover offset on NR_0614_3",
  ticket_ref: null,
  status: "done",
  planned_at: null,
  done_at: "2026-11-16T09:30:00Z",
  window_days: 3,
  after_window_end: "2026-11-19T09:30:00Z",
  cell_count: 1,
  cells: [ref(cellOf("NR_0614_3"))],
  target_kpi: null,
  verdict_state: "not_enough_data",
  accepted: null,
  origin: "workspace",
  email_id: null,
  registered_by: HADDAD,
  registered_at: "2026-11-16T10:02:00Z",
};

export const antennaSwap: ChangeRow = {
  id: "019a8e10-4d5e-7f6a-8b7c-8d9e0f1a2b04",
  summary: "Antenna swap on NR_0533_1",
  ticket_ref: "CR-2310",
  status: "done",
  planned_at: null,
  done_at: "2026-11-19T06:00:00Z",
  window_days: 3,
  after_window_end: "2026-11-22T06:00:00Z",
  cell_count: 1,
  cells: [ref(cellOf("NR_0533_1"))],
  target_kpi: null,
  verdict_state: "waiting_for_window",
  accepted: null,
  origin: "email",
  email_id: "019a8e05-4d5e-7f6a-8b7c-8d9e0f1a2b02",
  registered_by: null,
  registered_at: "2026-11-19T06:15:00Z",
};

export const namedChanges: readonly ChangeRow[] = [
  antennaSwap,
  x2Repair,
  tiltChange,
  handoverOffset,
];
// D9's four named changes (D9 §6), which D10 opens too: the R-12 repair from the email, a tilt, a handover offset and an antenna swap.

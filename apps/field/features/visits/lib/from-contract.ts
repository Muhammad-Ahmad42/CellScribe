import { z } from "zod";

import { visitSchema, type Visit } from "../schemas/visit";

const contractSchema = z.object({
  id: z.string(),
  due_at: z.string(),
  finished_at: z.string().nullable(),
  site: z.object({ code: z.string() }),
  cells: z.array(
    z.object({
      id: z.union([z.string(), z.number()]),
      name: z.string(),
      sector: z.number().int(),
      band: z.string(),
      pci: z.number().int(),
      azimuth_deg: z.number().nullable(),
      open_issue: z
        .object({
          severity: z.enum(["critical", "major", "minor"]),
          kpi_name: z.string(),
          day: z.string(),
          severity_reason: z.string(),
        })
        .nullable(),
    }),
  ),
  kind: z.enum(["issue", "complaint", "change", "site"]),
  reason: z.string(),
  complaint: z
    .looseObject({
      place: z.string(),
      summary: z.string(),
      from_day: z.string(),
      to_day: z.string(),
      received_at: z.string(),
    })
    .nullable(),
  change: z
    .looseObject({
      id: z.string(),
      summary: z.string(),
      ticket_ref: z.string().nullable(),
      done_at: z.string().nullable(),
      phase: z.enum(["baseline", "validation"]),
      baseline: z
        .looseObject({
          recorded_at: z.string(),
          by_name: z.string(),
          point_count: z.number().int(),
        })
        .nullable(),
    })
    .nullable(),
  test_plan: z.object({ id: z.string(), name: z.string() }),
  tests: z.array(z.enum(["download", "upload", "latency", "web"])),
  where: z.enum(["points", "route"]),
  points: z.array(
    z.object({ id: z.string(), number: z.number().int(), label: z.string() }),
  ),
  route: z.object({ length_m: z.number() }).nullable(),
  state: z.enum(["not_assigned", "assigned", "in_progress", "done"]),
  sessions: z.array(
    z.object({
      id: z.string(),
      started_at: z.string(),
      ended_at: z.string(),
      upload: z.string(),
    }),
  ),
  allowed_actions: z.array(z.string()),
});

type Contract = z.infer<typeof contractSchema>;

function planOf(visit: Contract): Visit["plan"] {
  return {
    id: visit.test_plan.id,
    name: visit.test_plan.name,
    tests: visit.tests,
    mode: visit.where,
    points: visit.points.map((point) => ({
      ...point,
      east: 0,
      north: 0,
      tested_at: null,
    })),
    route_length_m: visit.route?.length_m ?? null,
  };
}

function mapped(visit: Contract): Visit {
  const change = visit.change;
  return {
    id: visit.id,
    site: { code: visit.site.code },
    due_at: visit.due_at,
    kind: visit.kind,
    reason: visit.reason,
    state: visit.state === "not_assigned" ? "assigned" : visit.state,
    finished_at: visit.finished_at,
    cells: visit.cells.map((cell) => ({ ...cell, id: String(cell.id) })),
    complaint: visit.complaint,
    change: change && {
      id: change.id,
      summary: change.summary,
      ticket_ref: change.ticket_ref,
      done_at: change.done_at ?? visit.due_at,
      phase: change.phase,
      baseline: change.baseline,
    },
    plan: planOf(visit),
    sessions: visit.sessions.map((session) => ({
      id: session.id,
      started_at: session.started_at,
      ended_at: session.ended_at,
      plan_name: visit.test_plan.name,
      sync_state: session.upload === "complete" ? "synced" : "waiting",
    })),
    allowed_actions: visit.allowed_actions.filter(
      (action): action is "record" | "finish" =>
        action === "record" || action === "finish",
    ),
    map_tiles: "missing",
  };
}

export function toPhoneVisit(data: unknown): Visit | null {
  const phone = visitSchema.safeParse(data);
  if (phone.success) return phone.data;
  const contract = contractSchema.safeParse(data);
  if (!contract.success) return null;
  const visit = visitSchema.safeParse(mapped(contract.data));
  return visit.success ? visit.data : null;
}
// Reads a stored visit as the phone's Visit: kept as is once finished locally, or mapped from the contract's Visit the download brings.

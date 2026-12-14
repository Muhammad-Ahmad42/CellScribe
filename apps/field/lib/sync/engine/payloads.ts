import { z } from "zod";

const num = z.number().nullable().catch(null);

const readingSchema = z.object({
  rat: z.enum(["nr", "lte", "none"]).catch("none"),
  mode: z.enum(["sa", "nsa", "lte", "unknown"]).catch("unknown"),
  serving: z
    .object({
      pci: z.number().int(),
      band: z.string(),
      arfcn: num,
      tac: num,
      cell_id: num,
      rsrp: num,
      rsrq: num,
      sinr: num,
      csi_rsrp: num,
      csi_rsrq: num,
      csi_sinr: num,
      cqi: num,
      timing_advance: num,
    })
    .nullable()
    .catch(null),
  neighbours: z
    .array(
      z.object({
        rat: z.enum(["nr", "lte"]),
        pci: z.number().int(),
        band: z.string(),
        rsrp: num,
        rsrq: num,
      }),
    )
    .catch([]),
});

const resultSchema = z.object({
  id: z.string(),
  point_id: z.string().nullable(),
  kind: z.enum(["latency", "download", "upload", "web"]),
  ended_at: z.string(),
  value: z.number().nullable(),
  jitter_ms: z.number().nullable(),
  state: z.enum(["done", "stopped", "notRun"]),
  stop_reason: z.string().nullable(),
});

const RAT = { nr: "NR", lte: "LTE", none: null } as const;
const UNIT = { latency: "ms", download: "Mbps", upload: "Mbps", web: "s" };

function servingOf(serving: z.infer<typeof readingSchema>["serving"]) {
  if (!serving) return null;
  return {
    cell_identity: serving.cell_id === null ? null : String(serving.cell_id),
    pci: serving.pci,
    band: serving.band,
    arfcn: serving.arfcn,
    tac: serving.tac,
    rsrp_dbm: serving.rsrp,
    rsrq_db: serving.rsrq,
    sinr_db: serving.sinr,
    csi_rsrp_dbm: serving.csi_rsrp,
    csi_rsrq_db: serving.csi_rsrq,
    csi_sinr_db: serving.csi_sinr,
    cqi: serving.cqi,
    timing_advance: serving.timing_advance,
  };
}

export function samplePayload(row: {
  id: string;
  taken_at: string;
  data: unknown;
}) {
  const reading = readingSchema.parse(row.data ?? {});
  return {
    id: row.id,
    taken_at: row.taken_at,
    lat: null,
    lon: null,
    accuracy_m: null,
    speed_mps: null,
    point_id: null,
    rat: RAT[reading.rat],
    mode: reading.mode,
    serving: servingOf(reading.serving),
    neighbours: reading.neighbours.map((cell) => ({
      rat: RAT[cell.rat],
      pci: cell.pci,
      band: cell.band,
      arfcn: null,
      rsrp_dbm: cell.rsrp,
      rsrq_db: cell.rsrq,
    })),
  };
}

export function resultPayloads(rows: { data: unknown }[]) {
  const results = rows.flatMap((row) => {
    const parsed = resultSchema.safeParse(row.data);
    return parsed.success && parsed.data.state !== "notRun"
      ? [parsed.data]
      : [];
  });
  return results.map((result, index) => {
    const later = results
      .slice(index + 1)
      .find(
        (next) =>
          next.point_id === result.point_id && next.kind === result.kind,
      );
    return {
      id: result.id,
      point_id: result.point_id,
      cycle: 1,
      test: result.kind,
      started_at: result.ended_at,
      ended_at: result.ended_at,
      value: result.state === "done" ? result.value : null,
      unit: UNIT[result.kind],
      jitter_ms: result.jitter_ms,
      state: result.state,
      stop_reason: result.state === "done" ? null : result.stop_reason,
      server_id: null,
      lat: null,
      lon: null,
      replaced_by: later?.id ?? null,
    };
  });
}

export function markedPointPayload(row: {
  id: string;
  number: number;
  data: unknown;
}) {
  const point = z
    .object({ taken_at: z.string() })
    .catch({ taken_at: "" })
    .parse(row.data);
  return {
    id: row.id,
    kind: "marked" as const,
    number: row.number,
    label: "Marked point",
    taken_at: point.taken_at,
    lat: null,
    lon: null,
    accuracy_m: null,
    distance_m: null,
  };
}
// Maps the phone's rows to the contract's upload shapes: a radio sample, the results with their replacements, and a marked point.

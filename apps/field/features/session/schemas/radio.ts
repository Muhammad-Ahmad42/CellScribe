import { z } from "zod";

export const RATS = ["nr", "lte", "none"] as const;
export const MODES = ["sa", "nsa", "lte", "unknown"] as const;
export const MISSING_REASONS = [
  "notReported",
  "needsAndroid14",
  "needsAndroid11",
  "needsPhoneState",
  "noSignal",
] as const;

const value = z.number().nullable();

export const servingSchema = z.object({
  name: z.string().nullable(),
  pci: z.number().int(),
  band: z.string(),
  arfcn: value,
  tac: value,
  cell_id: value,
  rsrp: value,
  rsrq: value,
  sinr: value,
  csi_rsrp: value,
  csi_rsrq: value,
  csi_sinr: value,
  cqi: value,
  timing_advance: value,
});

export const neighbourSchema = z.object({
  rat: z.enum(["nr", "lte"]),
  pci: z.number().int(),
  band: z.string(),
  name: z.string().nullable(),
  rsrp: value,
  rsrq: value,
});

export const radioReadingSchema = z.object({
  taken_at: z.string(),
  rat: z.enum(RATS),
  mode: z.enum(MODES),
  serving: servingSchema.nullable(),
  neighbours: z.array(neighbourSchema),
  missing: z.record(z.string(), z.enum(MISSING_REASONS)),
});

export type RadioMode = (typeof MODES)[number];
export type MissingReason = (typeof MISSING_REASONS)[number];
export type ServingCell = z.infer<typeof servingSchema>;
export type ServingField = keyof ServingCell;
export type Neighbour = z.infer<typeof neighbourSchema>;
export type RadioReading = z.infer<typeof radioReadingSchema>;
// One radio reading from the phone: the serving cell, the neighbours, the 5G mode and why any value is missing (K4 §6).

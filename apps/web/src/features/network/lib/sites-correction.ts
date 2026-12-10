import type { SitesCorrectionValues } from "../schemas/sites-correction-schema";
import type { CellCorrection, CellRow } from "../schemas/sites-schema";

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

export function valuesOf(row: CellRow): SitesCorrectionValues {
  return {
    site_code: row.site?.code ?? "",
    latitude: text(row.site?.lat),
    longitude: text(row.site?.lon),
    band: row.band ?? "",
    pci: text(row.pci),
    identity: text(row.rat === "NR" ? row.nci : row.eci),
    arfcn: text(row.arfcn),
    azimuth_deg: text(row.azimuth_deg),
    sector: text(row.sector),
    region_id: row.region?.id ?? "",
    cluster_id: row.cluster?.id ?? "",
  };
}

const numberOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value.trim());

const NULLABLE_NUMBERS = ["pci", "arfcn", "azimuth_deg", "sector"] as const;

function changedNumbers(
  before: SitesCorrectionValues,
  after: SitesCorrectionValues,
  row: CellRow,
): CellCorrection {
  const change: CellCorrection = {};
  for (const key of NULLABLE_NUMBERS) {
    if (before[key] !== after[key]) change[key] = numberOrNull(after[key]);
  }
  if (before.identity !== after.identity) {
    const key = row.rat === "NR" ? "nci" : "eci";
    change[key] = numberOrNull(after.identity);
  }
  return change;
}

export function correctionOf(
  row: CellRow,
  after: SitesCorrectionValues,
): CellCorrection {
  const before = valuesOf(row);
  const change = changedNumbers(before, after, row);
  if (before.site_code !== after.site_code) {
    change.site_code = after.site_code.trim();
  }
  const latitude = numberOrNull(after.latitude);
  const longitude = numberOrNull(after.longitude);
  if (before.latitude !== after.latitude && latitude !== null) {
    change.latitude = latitude;
  }
  if (before.longitude !== after.longitude && longitude !== null) {
    change.longitude = longitude;
  }
  if (before.band !== after.band) change.band = after.band.trim() || null;
  if (before.region_id !== after.region_id) {
    change.region_id = after.region_id || null;
  }
  if (before.cluster_id !== after.cluster_id) {
    change.cluster_id = after.cluster_id || null;
  }
  return change;
}
// J9's correction body (J9 §6.2): a row's starting text, then only changed fields, blank as null, the identity as ECI or NCI.

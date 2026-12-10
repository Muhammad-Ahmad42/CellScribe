export const ACCEPTED_SITES_FILES =
  ".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const SITES_FILE_LIMIT_BYTES = 50 * 1024 * 1024;

export type SitesFileCheck = "ready" | "wrong_type" | "too_large";

export function checkSitesFile(file: File): SitesFileCheck {
  const name = file.name.toLowerCase();
  if (!name.endsWith(".csv") && !name.endsWith(".xlsx")) return "wrong_type";
  return file.size > SITES_FILE_LIMIT_BYTES ? "too_large" : "ready";
}
// J9's file check in the browser (J9-Q2 (a); contract: CSV or XLSX up to 50 MB): the type by its name, then the size.

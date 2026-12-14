export const SITE_FILE_MAX_BYTES = 50000000;

const EXTENSIONS = [".csv", ".xlsx"];
const MEDIA_TYPES = [
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
const BYTES_IN_MB = 1000 * 1000;

export const ACCEPTED_SITE_FILES = [...EXTENSIONS, ...MEDIA_TYPES].join(",");

export type SiteFileCheck = "ready" | "wrong_type" | "too_large";

export function checkSiteFile(
  file: Pick<File, "name" | "size">,
): SiteFileCheck {
  const lower = file.name.toLowerCase();
  const known = EXTENSIONS.some((extension) => lower.endsWith(extension));
  if (!known || file.size < 1) return "wrong_type";
  return file.size > SITE_FILE_MAX_BYTES ? "too_large" : "ready";
}

export function siteFileMegabytes(bytes: number): string {
  const size = (bytes / BYTES_IN_MB).toFixed(1);
  return size === "0.0" && bytes > 0 ? "< 0.1" : size;
}
// The browser's checks on a site file before it is sent (J7 §7, P78): CSV or XLSX by name, at most 50 MB, its size in MB.

export const LICENCE_ACCEPT = ".json,application/json";
export const LICENCE_MAX_BYTES = 1048576;

const BYTES_IN_MB = 1024 * 1024;

export type LicenceFileProblem = "tooLarge" | "wrongType";

export function checkLicenceFile(
  file: Pick<File, "name" | "type" | "size">,
): LicenceFileProblem | null {
  const json = file.type === "application/json" || /\.json$/i.test(file.name);
  if (!json || file.size < 1) return "wrongType";
  return file.size > LICENCE_MAX_BYTES ? "tooLarge" : null;
}

export function megabytes(bytes: number): string {
  const size = (bytes / BYTES_IN_MB).toFixed(1);
  return size === "0.0" && bytes > 0 ? "< 0.1" : size;
}
// J19's browser checks on the chosen file (J19 §6, J19-Q3): a .json file of at most 1 MB; the API's refusals are the real ones.

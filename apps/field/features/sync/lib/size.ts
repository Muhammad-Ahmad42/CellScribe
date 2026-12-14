export type SizeParts = { unit: "under" | "kb" | "mb" | "gb"; value: number };

export function sizeParts(bytes: number): SizeParts {
  if (bytes < 1_000) return { unit: "under", value: 1 };
  if (bytes < 1_000_000)
    return { unit: "kb", value: Math.round(bytes / 1_000) };
  if (bytes < 1_000_000_000) return { unit: "mb", value: bytes / 1_000_000 };
  return { unit: "gb", value: bytes / 1_000_000_000 };
}
// Splits a byte count into the unit K8 shows it in: under 1 KB, KB, MB or GB.

import type { AppError } from "@/lib/errors";
import type { WriteOutcome } from "@/lib/store";

export type SavedPart = "settings" | "kpis";

export interface PartResult {
  part: SavedPart;
  index: number | null;
  outcome: WriteOutcome<unknown>;
}

export type SaveBanner = "conflict" | "partial" | "saveFailed" | "forbidden";

export type SaveVerdict =
  | { kind: "saved" }
  | { kind: "fields"; fields: { path: string; message: string }[] }
  | { kind: "banner"; banner: SaveBanner; saved: SavedPart[] }
  | { kind: "toast"; seconds: number };

type Failed = { result: PartResult; error: AppError };

function failuresOf(results: readonly PartResult[]): Failed[] {
  return results.flatMap((result) =>
    result.outcome.ok ? [] : [{ result, error: result.outcome.error }],
  );
}

function fieldsOf({ result, error }: Failed) {
  const prefix = result.index === null ? "" : `kpis.${result.index}.`;
  return Object.entries(error.fields).flatMap(([field, messages]) => {
    const [message] = messages;
    return message ? [{ path: `${prefix}${field}`, message }] : [];
  });
}

function savedParts(results: readonly PartResult[]): SavedPart[] {
  const parts = results
    .filter(({ outcome }) => outcome.ok)
    .map(({ part }) => part);
  return [...new Set(parts)];
}

function failedParts(failures: readonly Failed[]): SavedPart[] {
  return [...new Set(failures.map(({ result }) => result.part))];
}

export function verdictOf(results: readonly PartResult[]): SaveVerdict {
  const failures = failuresOf(results);
  if (!failures.length) return { kind: "saved" };
  const has = (test: (error: AppError) => boolean) =>
    failures.some(({ error }) => test(error));
  const invalid = failures.filter(({ error }) => error.status === 422);
  const fields = invalid.flatMap(fieldsOf);
  if (fields.length) return { kind: "fields", fields };
  const fully = (part: SavedPart) => !failedParts(failures).includes(part);
  const saved = savedParts(results).filter(fully);
  if (has((error) => error.kind === "conflict"))
    return { kind: "banner", banner: "conflict", saved };
  if (has((error) => error.kind === "permission"))
    return { kind: "banner", banner: "forbidden", saved };
  const limited = failures.find(({ error }) => error.kind === "rate_limited");
  if (limited)
    return { kind: "toast", seconds: limited.error.retryAfter ?? 30 };
  if (saved.length) return { kind: "banner", banner: "partial", saved };
  return { kind: "banner", banner: "saveFailed", saved };
}
// J6's save verdict (J6 §7, §8): fields for a 422, the conflict or 403 banner, the 429 toast, the partial save, or the critical banner.

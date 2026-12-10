import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";

import type { RegisterValues } from "../schemas/changes-register-schema";
import type { ChangesWords } from "./changes-words";

const CELL_POINTER = /^cell_ids\.(\d+)$/;

export function unknownCellMessage(
  error: AppError,
  values: RegisterValues,
  words: ChangesWords,
): string | null {
  for (const [path, codes] of Object.entries(error.codes)) {
    const index = CELL_POINTER.exec(path)?.[1];
    if (index === undefined || !codes.includes("unknown_cells")) continue;
    const name = values.cells[Number(index)]?.name ?? "";
    return fillTemplate(words.problems.unknownCell, { name });
  }
  return null;
}

export function causeOf(error: AppError, words: ChangesWords): string {
  const { failed } = words;
  if (error.kind === "permission") return failed.forbidden;
  if (error.cause === "timeout") return failed.timeout;
  if (error.cause === "network") return failed.network;
  return failed.server;
}

export const rateLine = (error: AppError, words: ChangesWords) =>
  fillTemplate(words.failed.rateLimited, { seconds: error.retryAfter ?? 0 });
// A refused register, placed (D9 §7, §8): a 422 cell on Cells by its name, the banner's cause line, and the 429 toast's line.

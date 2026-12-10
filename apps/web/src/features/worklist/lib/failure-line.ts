import { causeLine } from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";

import type { StatesWords } from "./worklist-words";

export function failureLine(
  title: string,
  error: AppError,
  states: StatesWords,
): string {
  return `${title}. ${causeLine(error, states)}`;
}
// A failed write's toast line (06 §9): what failed, then the shared cause line or the wait after a 429.

import type { AppError } from "@/lib/errors";

import type { AgentSettingsWords } from "./agent-settings-words";
import { settingsFailureOf } from "./settings-failure";

export interface SenderToast {
  message: string;
  seconds?: number;
  denied: boolean;
}

export function senderToastOf(
  error: AppError,
  words: AgentSettingsWords["form"],
): SenderToast {
  const failure = settingsFailureOf(error, words);
  if (failure.to === "toast") return failure;
  const timeout = failure.to === "banner" && failure.banner === "timeout";
  return { message: timeout ? words.timeout : words.saveFailed, denied: false };
}
// A failed allowlist write as an alert toast (J10 §7, §8): 403 and 429 as for the forms, a time-out or the kept-input line otherwise.

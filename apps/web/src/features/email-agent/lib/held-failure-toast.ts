import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { HeldWrite } from "../store/quarantine-actions";
import type { QuarantineWords } from "./quarantine-words";

export interface HeldFailure {
  toast: ToastInput;
  reread: boolean;
  session: boolean;
}

const CONFLICT = 409;
const INFECTED = "/problems/quarantine-infected";
const NOT_SCANNED = "/problems/quarantine-not-scanned";

const FAILED = {
  release: "failedRelease",
  delete: "failedDelete",
  allow: "failedAllow",
} as const;

const FORBIDDEN = {
  release: "forbiddenRelease",
  delete: "forbiddenDelete",
  allow: "forbiddenAllow",
} as const;

const status = (message: string): ToastInput => ({ tone: "status", message });
const alert = (message: string): ToastInput => ({ tone: "alert", message });

export function heldFailure(
  words: QuarantineWords["toasts"],
  action: HeldWrite,
  error: AppError,
  retry: () => void,
): HeldFailure {
  const same = { reread: false, session: false };
  if (error.status === CONFLICT && error.type === INFECTED) {
    return { ...same, toast: alert(words.infected), reread: true };
  }
  if (error.status === CONFLICT && error.type === NOT_SCANNED) {
    return { ...same, toast: alert(words.notScanned), reread: true };
  }
  if (error.status === CONFLICT || error.kind === "not_found") {
    return { ...same, toast: status(words.handled), reread: true };
  }
  if (error.kind === "permission") {
    const toast = alert(words[FORBIDDEN[action]]);
    return { ...same, toast, session: true };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(words.rateLimited, { seconds });
    return { ...same, toast: { ...alert(message), retryAfter: seconds } };
  }
  const cause = words.causes[error.cause ?? "server"];
  const message = fillTemplate(words[FAILED[action]], { cause });
  const toast = { label: words.retry, onAct: retry };
  return { ...same, toast: { ...alert(message), action: toast } };
}
// The toast of a failed write (F7 §8): 409 and 404 as status with a fresh list, 403 with a session refresh, 429 waiting, else Retry.

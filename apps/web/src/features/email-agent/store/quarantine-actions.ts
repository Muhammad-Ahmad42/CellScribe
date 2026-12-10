import type { AppError } from "@/lib/errors";

import type { AllowlistEntry } from "../schemas/quarantine-schema";
import { quarantineService } from "../services";
import type { HeldListStore } from "./quarantine-store";

export type HeldWrite = "release" | "allow" | "delete";

export type HeldOutcome =
  { ok: true; entry: AllowlistEntry | null } | { ok: false; error: AppError };

export async function writeHeld(
  store: HeldListStore,
  workspaceId: string,
  emailId: string,
  action: HeldWrite,
): Promise<HeldOutcome> {
  let entry: AllowlistEntry | null = null;
  const outcome = await store
    .getState()
    .write(`${action}:${emailId}`, async (options) => {
      if (action === "release") {
        await quarantineService.release(workspaceId, emailId, options);
      } else if (action === "delete") {
        await quarantineService.remove(workspaceId, emailId, options);
      } else {
        entry = await quarantineService.allowSender(
          workspaceId,
          emailId,
          options,
        );
      }
      return null;
    });
  return outcome.ok ? { ok: true, entry } : { ok: false, error: outcome.error };
}
// F7's three writes (F7 §7): each with one Idempotency-Key per press, kept for a retry; the list is read again after it.

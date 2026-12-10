"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import { heldEmailSource } from "../store/held-email-store";

export function useHeldEmail(
  workspaceId: string,
  emailId: string | null,
): ReadView<QuarantinedEmail> {
  return useRead(
    heldEmailSource(workspaceId, emailId ?? "none"),
    emailId !== null,
  );
}
// F7's read of the selected held email, only while one is selected.

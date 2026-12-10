"use client";

import { useSessionScope } from "@/lib/session";
import * as z from "@/lib/zod";

const workspaceIdSchema = z.uuid();

export function useApprovalsWorkspace(): string | null {
  const scope = useSessionScope();
  if (!scope || !("workspaceId" in scope)) return null;
  const parsed = workspaceIdSchema.safeParse(scope.workspaceId);
  return parsed.success ? parsed.data : null;
}
// The workspace the approvals parts read, from the session scope only, and only when it is a well-formed ID.

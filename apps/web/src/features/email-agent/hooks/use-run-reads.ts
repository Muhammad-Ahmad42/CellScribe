"use client";

import { type ReadView, useRead } from "@/lib/reads";
import { useSessionScope } from "@/lib/session";
import { useScopedStore } from "@/lib/store";
import * as z from "@/lib/zod";

import type { Email } from "../schemas/email-schema";
import type { AuditEntryPage } from "../schemas/run-audit-schema";
import { agentRunSource } from "../store/agent-run-store";
import { emailSource } from "../store/email-store";
import { runAuditSource } from "../store/run-audit-store";

const idSchema = z.uuid();

export function useRunWorkspace(): string | null {
  const scope = useSessionScope();
  if (!scope || !("workspaceId" in scope)) return null;
  const parsed = idSchema.safeParse(scope.workspaceId);
  return parsed.success ? parsed.data : null;
}

export function useEmail(emailId: string): ReadView<Email> {
  const workspaceId = useRunWorkspace() ?? "none";
  return useRead(emailSource(workspaceId, emailId), workspaceId !== "none");
}

export function useAgentRun(emailId: string, runId: string) {
  const workspaceId = useRunWorkspace() ?? "none";
  const source = agentRunSource(workspaceId, emailId, runId);
  const store = useScopedStore(source.key, source.create);
  return { ...useRead(source), store, workspaceId };
}

export function useRunAudit(
  runId: string,
  enabled: boolean,
): ReadView<AuditEntryPage> {
  const workspaceId = useRunWorkspace() ?? "none";
  return useRead(runAuditSource(workspaceId, runId), enabled);
}
// F3's three reads (F3 §6): the email, its run and the run's audit entries, each in its own store, opened once per visit.

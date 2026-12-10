import type { NavId } from "@/config/navigation";
import { targetHref } from "@/lib/navigation";

import type { QueueJob } from "../schemas/job-schema";

type Kind = NonNullable<QueueJob["target"]>["kind"];

const PAGES: Readonly<Record<Kind, { nav: NavId; param: string }>> = {
  load: { nav: "analyses.dataHealth", param: "loadId" },
  run: { nav: "analyses.progress", param: "runId" },
  email: { nav: "emailAgent.emailRun", param: "emailId" },
  report: { nav: "reports.preview", param: "reportId" },
};

export interface JobLink {
  nav: NavId;
  href: string;
}

export function jobLink(
  target: QueueJob["target"],
  workspaceId: string,
): JobLink | null {
  if (!target) return null;
  const { nav, param } = PAGES[target.kind];
  const params = { workspaceId, [param]: target.id };
  const href = targetHref({ nav_id: nav, params }, workspaceId);
  return href ? { nav, href } : null;
}

export function fileLink(
  loadId: string | null,
  workspaceId: string,
): JobLink | null {
  return loadId ? jobLink({ kind: "load", id: loadId }, workspaceId) : null;
}
// Where a job's label leads (F4 §7): its target's kind and ID mapped to E4, E5, F3 or G2; a file's load leads to E4 (ADR 0010 · F4-Q3).

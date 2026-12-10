import { isZone } from "@/lib/format";
import * as z from "@/lib/zod";

import type { WorkspaceCreate } from "./organisation-schema";

export interface WorkspaceValues {
  name: string;
  operatorName: string;
  region: string;
  timeZone: string;
  mailboxLocalPart: string;
}

export type WorkspaceField = keyof WorkspaceValues;
export type WorkspaceProblem =
  "missing" | "length" | "pattern" | "taken" | "invalid";
export type WorkspaceProblems = Partial<
  Record<WorkspaceField, WorkspaceProblem>
>;

export const EMPTY_WORKSPACE: WorkspaceValues = {
  name: "",
  operatorName: "",
  region: "",
  timeZone: "",
  mailboxLocalPart: "",
};

export const MAILBOX_PATTERN = /^[a-z0-9][a-z0-9.-]{1,38}[a-z0-9]$/;

const FIELDS = Object.keys(EMPTY_WORKSPACE) as WorkspaceField[];

function lengthOf(text: string, max: number): WorkspaceProblem | undefined {
  const value = text.trim();
  if (!value) return "missing";
  return value.length < 2 || value.length > max ? "length" : undefined;
}

export function checkWorkspace(values: WorkspaceValues): WorkspaceProblems {
  const problems: WorkspaceProblems = {};
  const found: WorkspaceProblems = {
    name: lengthOf(values.name, 80),
    operatorName: lengthOf(values.operatorName, 120),
    region: lengthOf(values.region, 80),
    timeZone: isZone(values.timeZone) ? undefined : "missing",
    mailboxLocalPart: values.mailboxLocalPart.trim()
      ? MAILBOX_PATTERN.test(values.mailboxLocalPart.trim())
        ? undefined
        : "pattern"
      : "missing",
  };
  for (const field of FIELDS) {
    const problem = found[field];
    if (problem) problems[field] = problem;
  }
  return problems;
}

export const workspaceSchema = z
  .object({
    name: z.string(),
    operatorName: z.string(),
    region: z.string(),
    timeZone: z.string(),
    mailboxLocalPart: z.string(),
  })
  .check(
    z.superRefine((values, context) => {
      const problems = checkWorkspace(values);
      for (const field of FIELDS) {
        const problem = problems[field];
        if (!problem) continue;
        context.issues.push({
          code: "custom",
          message: problem,
          path: [field],
          input: values[field],
        });
      }
    }),
  );

export const workspaceDraftSchema = z.object({
  name: z.optional(z.string()),
  operatorName: z.optional(z.string()),
  region: z.optional(z.string()),
  timeZone: z.optional(z.string()),
  mailboxLocalPart: z.optional(z.string()),
});

export function toRequest(values: WorkspaceValues): WorkspaceCreate {
  return {
    name: values.name.trim(),
    operator_name: values.operatorName.trim(),
    region: values.region.trim(),
    time_zone: values.timeZone,
    mailbox_local_part: values.mailboxLocalPart.trim(),
  };
}

export const FIELD_OF_POINTER: Readonly<Record<string, WorkspaceField>> = {
  name: "name",
  operator_name: "operatorName",
  region: "region",
  time_zone: "timeZone",
  mailbox_local_part: "mailboxLocalPart",
};
// B3's field rules (B3 §6, P47, P52): lengths, a zone from the list, the mailbox pattern; the request body and where server fields land.

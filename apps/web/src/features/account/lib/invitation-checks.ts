import * as z from "@/lib/zod";

import { type RuleId, unmetRules } from "./password-checks";

export interface InvitationValues {
  name: string;
  password: string;
}

export type InvitationField = keyof InvitationValues;
export type InvitationProblems = Partial<
  Record<InvitationField, "missing" | "rules">
>;

export const INVITATION_RULES: readonly RuleId[] = ["length", "notEmail"];

export const EMPTY_INVITATION: InvitationValues = { name: "", password: "" };

export function checkInvitation(
  { name, password }: InvitationValues,
  email: string,
): InvitationProblems {
  const problems: InvitationProblems = {};
  if (!name.trim()) problems.name = "missing";
  if (!password) problems.password = "missing";
  else if (
    unmetRules(INVITATION_RULES, { password, confirm: "", email }).length
  ) {
    problems.password = "rules";
  }
  return problems;
}

export function invitationSchema(email: string) {
  return z.object({ name: z.string(), password: z.string() }).check(
    z.superRefine((values, context) => {
      const problems = checkInvitation(values, email);
      for (const field of ["name", "password"] as const) {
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
}
// A2's field checks (A2 §8 Validation): a name, and a password that meets the two rules checked as you type; as a lib/zod schema.

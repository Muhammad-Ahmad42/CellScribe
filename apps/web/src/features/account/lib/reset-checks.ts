import * as z from "@/lib/zod";

import { type RuleId, unmetRules } from "./password-checks";

export interface ResetValues {
  password: string;
  confirm: string;
}

export type ResetField = keyof ResetValues;
export type ResetProblem = "missing" | "rules" | "mismatch";
export type ResetProblems = Partial<Record<ResetField, ResetProblem>>;

export const RESET_RULES: readonly RuleId[] = ["length", "notEmail", "match"];

export const EMPTY_RESET: ResetValues = { password: "", confirm: "" };

export function checkReset(
  { password, confirm }: ResetValues,
  email: string,
): ResetProblems {
  const problems: ResetProblems = {};
  const unmet = unmetRules(RESET_RULES, { password, confirm, email });
  if (!password) problems.password = "missing";
  else if (unmet.some((id) => id !== "match")) problems.password = "rules";
  if (!confirm) problems.confirm = "missing";
  else if (confirm !== password) problems.confirm = "mismatch";
  return problems;
}

export function resetSchema(email: string) {
  return z.object({ password: z.string(), confirm: z.string() }).check(
    z.superRefine((values, context) => {
      const problems = checkReset(values, email);
      for (const field of ["password", "confirm"] as const) {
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
// A5's field checks (A5 §8 Validation): both passwords present, the rules met and the two entries equal; as a lib/zod schema.

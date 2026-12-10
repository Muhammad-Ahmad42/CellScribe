import * as z from "@/lib/zod";

export type ForgotProblem = "missing" | "malformed";

export interface ForgotValues {
  email: string;
}

export const EMPTY_FORGOT: ForgotValues = { email: "" };

const FULL_ADDRESS = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function checkForgot({ email }: ForgotValues): ForgotProblem | null {
  const address = email.trim();
  if (!address) return "missing";
  return FULL_ADDRESS.test(address) ? null : "malformed";
}

export const forgotSchema = z.object({ email: z.string() }).check(
  z.superRefine((values, context) => {
    const problem = checkForgot(values);
    if (!problem) return;
    context.issues.push({
      code: "custom",
      message: problem,
      path: ["email"],
      input: values.email,
    });
  }),
);
// A4's field check (A4 §8 Validation): the work email is present and a full address; as a lib/zod schema.

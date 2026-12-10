import * as z from "@/lib/zod";

export interface SignInValues {
  email: string;
  password: string;
}

export type SignInField = keyof SignInValues;
export type FieldProblem = "missing" | "malformed";
export type FieldProblems = Partial<Record<SignInField, FieldProblem>>;

export const EMPTY_SIGN_IN: SignInValues = { email: "", password: "" };

const FIELDS: readonly SignInField[] = ["email", "password"];
const FULL_ADDRESS = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function checkSignIn({ email, password }: SignInValues): FieldProblems {
  const address = email.trim();
  const problems: FieldProblems = {};
  if (!address) problems.email = "missing";
  else if (!FULL_ADDRESS.test(address)) problems.email = "malformed";
  if (!password) problems.password = "missing";
  return problems;
}

export const signInSchema = z
  .object({ email: z.string(), password: z.string() })
  .check(
    z.superRefine((values, context) => {
      const problems = checkSignIn(values);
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
// A1's field checks (A1 §8 Validation): the work email is present and a full address, the password is present; as a lib/zod schema.

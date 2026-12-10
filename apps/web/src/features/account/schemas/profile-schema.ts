import type { components } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ProfileUser = components["schemas"]["MeUser"];
export type ProfileUpdate = components["schemas"]["MeUpdate"];

export const NAME_MIN = 2;
export const NAME_MAX = 80;

export type ProfileProblem = "nameMissing" | "nameLength";

export interface ProfileValues {
  name: string;
}

export const profileUserSchema = z.object({
  id: z.uuid(),
  display_name: z.string().check(z.minLength(1)),
  email: z.email(),
  locale: z.string().check(z.minLength(2)),
});

export function nameProblem(name: string): ProfileProblem | null {
  const text = name.trim();
  if (!text) return "nameMissing";
  if (text.length < NAME_MIN || text.length > NAME_MAX) return "nameLength";
  return null;
}

export const profileValuesSchema = z.object({ name: z.string() }).check(
  z.superRefine((values, context) => {
    const problem = nameProblem(values.name);
    if (!problem) return;
    context.issues.push({
      code: "custom",
      message: problem,
      path: ["name"],
      input: values.name,
    });
  }),
);

export const profileDraftSchema = z.object({ name: z.string() });

export const toUpdate = (values: ProfileValues): ProfileUpdate => ({
  display_name: values.name.trim(),
});
// J1's types and field rules (J1 §6): the person as /v1/me answers, the name 2 to 80 characters after trimming, the PATCH body.

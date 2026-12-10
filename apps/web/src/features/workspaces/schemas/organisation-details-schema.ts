import { isCountryCode } from "@/lib/format";
import * as z from "@/lib/zod";

export const NAME_MIN = 2;
export const NAME_MAX = 120;

export interface OrganisationDetailsValues {
  name: string;
  kind: string;
  country: string;
}

export type OrganisationField = keyof OrganisationDetailsValues;
export type OrganisationProblem =
  "nameMissing" | "nameShort" | "nameLong" | "typeMissing" | "countryMissing";
export type OrganisationProblems = Partial<
  Record<OrganisationField, OrganisationProblem>
>;

export const EMPTY_DETAILS: OrganisationDetailsValues = {
  name: "",
  kind: "",
  country: "",
};

const FIELDS: readonly OrganisationField[] = ["name", "kind", "country"];

function nameProblem(name: string): OrganisationProblem | undefined {
  const text = name.trim();
  if (!text) return "nameMissing";
  if (text.length < NAME_MIN) return "nameShort";
  if (text.length > NAME_MAX) return "nameLong";
  return undefined;
}

export function checkOrganisationDetails(
  values: OrganisationDetailsValues,
): OrganisationProblems {
  const problems: OrganisationProblems = {};
  const name = nameProblem(values.name);
  if (name) problems.name = name;
  if (values.kind !== "operator" && values.kind !== "msp") {
    problems.kind = "typeMissing";
  }
  if (!isCountryCode(values.country)) problems.country = "countryMissing";
  return problems;
}

export const organisationDetailsSchema = z
  .object({ name: z.string(), kind: z.string(), country: z.string() })
  .check(
    z.superRefine((values, context) => {
      const problems = checkOrganisationDetails(values);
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

export const organisationDraftSchema = z.object({
  name: z.optional(z.string()),
  kind: z.optional(z.string()),
  country: z.optional(z.string()),
});
// B2's field rules (B2 §6, P52): the name 2 to 120 characters after trimming, a type, a country from the list; as a lib/zod schema.

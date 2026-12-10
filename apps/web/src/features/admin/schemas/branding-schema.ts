import {
  brandingAllowed_actionsValues,
  brandingLogoMedia_typeValues,
  type components,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Branding = components["schemas"]["Branding"];
export type BrandingLogo = components["schemas"]["BrandingLogo"];
export type BrandingUpdate = components["schemas"]["BrandingUpdate"];

export const NAME_MIN = 2;
export const NAME_MAX = 120;

export type NameProblem = "nameMissing" | "nameLength";

export interface BrandingValues {
  name: string;
}

const text = () => z.string().check(z.minLength(1));

export const LOGO_PATH =
  /^\/v1\/workspaces\/[^/]+\/branding\/logo(\?version=[0-9]+)?$/;

const logoSchema = z.object({
  file_name: text(),
  media_type: z.enum(brandingLogoMedia_typeValues),
  width_px: z.number(),
  height_px: z.number(),
  size_bytes: z.number(),
  uploaded_at: text(),
  uploaded_by: z.object({ id: text(), name: z.string() }),
});

export const brandingSchema = z.object({
  display_name: text(),
  logo_url: z.nullable(z.string().check(z.regex(LOGO_PATH))),
  logo: z.nullable(logoSchema),
  version: z.number(),
  allowed_actions: z.array(z.enum(brandingAllowed_actionsValues)),
  withheld_actions: z.array(
    z.object({
      action: z.string(),
      code: z.enum(withheldActionCodeValues),
      reason: z.string(),
      required_roles: z.array(z.string()),
    }),
  ),
});

export function nameProblem(name: string): NameProblem | null {
  const trimmed = name.trim();
  if (!trimmed) return "nameMissing";
  if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) {
    return "nameLength";
  }
  return null;
}

export const brandingValuesSchema = z.object({ name: z.string() }).check(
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

export const brandingDraftSchema = z.object({ name: z.string() });

export const toBrandingUpdate = (values: BrandingValues): BrandingUpdate => ({
  display_name: values.name.trim(),
});
// J20's types and rules (J20 §6): the branding as the API answers it, the name 2 to 120 characters after trimming, the PATCH body.

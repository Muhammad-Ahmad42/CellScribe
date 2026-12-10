import * as z from "@/lib/zod";

export const SITE_RULES = {
  siteCode: "siteCode",
  latitude: "latitude",
  longitude: "longitude",
  azimuth: "azimuth",
  whole: "whole",
} as const;

export type SiteRule = keyof typeof SITE_RULES;

const WHOLE = /^-?\d+$/;
const DECIMAL = /^-?\d+(\.\d+)?$/;

const blankOr = (test: (value: string) => boolean, rule: SiteRule) =>
  z.string().check(
    z.refine((value) => value.trim() === "" || test(value.trim()), {
      message: rule,
    }),
  );

const between =
  (low: number, high: number, pattern: RegExp) => (value: string) =>
    pattern.test(value) && Number(value) >= low && Number(value) <= high;

const isWhole = (value: string) => WHOLE.test(value);

export const sitesCorrectionSchema = z.object({
  site_code: z
    .string()
    .check(
      z.refine((value) => value.trim().length > 0, { message: "siteCode" }),
    ),
  latitude: blankOr(between(-90, 90, DECIMAL), "latitude"),
  longitude: blankOr(between(-180, 180, DECIMAL), "longitude"),
  band: z.string(),
  pci: blankOr(isWhole, "whole"),
  identity: blankOr(isWhole, "whole"),
  arfcn: blankOr(isWhole, "whole"),
  azimuth_deg: blankOr(between(0, 359, WHOLE), "azimuth"),
  sector: blankOr(isWhole, "whole"),
  region_id: z.string(),
  cluster_id: z.string(),
});

export type SitesCorrectionValues = z.infer<typeof sitesCorrectionSchema>;
// J9's row editor in React Hook Form (J9 §6.2, §8): each field as typed text, checked with the spec's messages; blank clears a field.

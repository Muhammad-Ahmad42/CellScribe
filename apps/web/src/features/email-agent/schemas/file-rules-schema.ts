import {
  attachmentMediaTypeValues,
  attachmentSizeValues,
  type components,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { withheldSchema } from "./agent-settings-schema";

export type FileRules = components["schemas"]["FileRules"];
export type FileRule = components["schemas"]["FileRule"];
export type FileRulesUpdate = components["schemas"]["FileRulesUpdate"];
export type AttachmentSize = components["schemas"]["AttachmentSize"];

const text = () => z.string().check(z.minLength(1));
const count = () => z.number().check(z.gte(0));

export const fileRulesSchema = z.object({
  rules: z.array(
    z.object({
      media_type: z.enum(attachmentMediaTypeValues),
      label: text(),
      extension: text(),
      allowed: z.boolean(),
      max_bytes: z.literal(attachmentSizeValues),
    }),
  ),
  archive_limits: z.object({
    max_depth: count(),
    max_files: count(),
    max_ratio: count(),
  }),
  version: z.number(),
  allowed_actions: z.array(z.literal("edit")),
  withheld_actions: z.array(withheldSchema),
});

export interface FileRuleValues {
  rules: { mediaType: string; allowed: boolean; size: string }[];
}

export const fileRulesFormSchema = z.object({
  rules: z.array(
    z.object({ mediaType: z.string(), allowed: z.boolean(), size: z.string() }),
  ),
});

export const SIZE_OPTIONS: readonly AttachmentSize[] = attachmentSizeValues;

const sizeOf = (value: string): AttachmentSize =>
  SIZE_OPTIONS.find((size) => String(size) === value) ?? 25000000;

export function fileRuleValuesOf(saved: FileRules): FileRuleValues {
  return {
    rules: saved.rules.map((rule) => ({
      mediaType: rule.media_type,
      allowed: rule.allowed,
      size: String(rule.max_bytes),
    })),
  };
}

export function fileRulesUpdateOf(
  saved: FileRules,
  values: FileRuleValues,
): FileRulesUpdate {
  return {
    rules: saved.rules.map((rule, index) => {
      const row = values.rules[index];
      return {
        media_type: rule.media_type,
        allowed: row?.allowed ?? rule.allowed,
        max_bytes: row ? sizeOf(row.size) : rule.max_bytes,
      };
    }),
  };
}

export const megabytes = (bytes: number) => Math.round(bytes / 1000000);
// J10's attachment rules (J10 §6): the types, sizes in decimal MB and fixed archive limits, the form's rows, and the whole PUT.

import {
  agentAutonomyValues,
  type components,
  emailTypeValues,
  releaseRuleRuleValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { isHostName } from "../lib/domain-rules";

export type AgentSettings = components["schemas"]["AgentSettings"];
export type AgentSettingsUpdate = components["schemas"]["AgentSettingsUpdate"];
export type ReleaseRule = components["schemas"]["ReleaseRule"];
export type AgentAutonomy = components["schemas"]["AgentAutonomy"];
export type EmailType = components["schemas"]["EmailType"];

export const FLOOR_STEPS: readonly number[] = Array.from(
  { length: 10 },
  (_, step) => 50 + step * 5,
);

const text = () => z.string().check(z.minLength(1));

export const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(z.string()),
});

const listOption = z.object({ id: z.uuid(), name: text() });

export const agentSettingsSchema = z.object({
  autonomy: z.enum(agentAutonomyValues),
  confidence_floor_pct: z.number().check(z.gte(50), z.lte(95)),
  release_rules: z.array(
    z.object({
      email_type: z.enum(emailTypeValues),
      rule: z.enum(releaseRuleRuleValues),
      reviewer_first: z.boolean(),
      rule_label: text(),
      editable: z.boolean(),
    }),
  ),
  kpi_report_list: z.nullable(listOption),
  list_options: z.array(listOption),
  inside_domains: z.array(z.string().check(z.minLength(1))),
  version: z.number(),
  allowed_actions: z.array(z.literal("edit")),
  withheld_actions: z.array(withheldSchema),
});

export interface AgentFormValues {
  autonomy: AgentAutonomy;
  floor: string;
  listId: string;
  reviewerFirst: Record<string, boolean>;
  domains: string[];
}

export const agentFormSchema = z
  .object({
    autonomy: z.enum(["observe", "advise", "act_with_approval"]),
    floor: z.string(),
    listId: z.string(),
    reviewerFirst: z.record(z.string(), z.boolean()),
    domains: z.array(z.string()),
  })
  .check(
    z.superRefine((values, context) => {
      values.domains.forEach((domain, index) => {
        if (isHostName(domain)) return;
        context.issues.push({
          code: "custom",
          message: "domainInvalid",
          path: ["domains", index],
          input: domain,
        });
      });
      if (values.listId) return;
      context.issues.push({
        code: "custom",
        message: "listMissing",
        path: ["listId"],
        input: values.listId,
      });
    }),
  );

export function agentValuesOf(saved: AgentSettings): AgentFormValues {
  const reviewerFirst: Record<string, boolean> = {};
  for (const rule of saved.release_rules) {
    if (rule.editable) reviewerFirst[rule.email_type] = rule.reviewer_first;
  }
  return {
    autonomy: saved.autonomy,
    floor: String(saved.confidence_floor_pct),
    listId: saved.kpi_report_list?.id ?? "",
    reviewerFirst,
    domains: [...saved.inside_domains],
  };
}

function changedRules(saved: AgentSettings, values: AgentFormValues) {
  return saved.release_rules
    .filter(({ editable }) => editable)
    .map(({ email_type, reviewer_first }) => ({
      email_type,
      reviewer_first: values.reviewerFirst[email_type] ?? reviewer_first,
      was: reviewer_first,
    }))
    .filter(({ reviewer_first, was }) => reviewer_first !== was)
    .map(({ email_type, reviewer_first }) => ({ email_type, reviewer_first }));
}

export function agentUpdateOf(
  saved: AgentSettings,
  values: AgentFormValues,
): AgentSettingsUpdate {
  const update: AgentSettingsUpdate = {};
  if (values.autonomy !== saved.autonomy) update.autonomy = values.autonomy;
  const floor = Number(values.floor);
  if (floor !== saved.confidence_floor_pct) {
    update.confidence_floor_pct = floor;
  }
  if (values.listId && values.listId !== saved.kpi_report_list?.id) {
    update.kpi_report_list_id = values.listId;
  }
  const rules = changedRules(saved, values);
  if (rules.length) update.release_rules = rules;
  if (values.domains.join() !== saved.inside_domains.join()) {
    update.inside_domains = values.domains;
  }
  return update;
}

// J10's Agent tab types and rules (J10 §6): the settings as the API answers, the form's values, and the PATCH of changed fields only.

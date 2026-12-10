import {
  dismissReasonValues,
  issueTriageAllowed_actionsValues,
  issueTriageResultOutcomeValues,
  issueTriageStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  id,
  maybeId,
  personRefSchema,
  withheldActionSchema,
} from "./common-schemas";

const actions = z.array(z.enum(issueTriageAllowed_actionsValues));

export const issueTriageSchema = z.object({
  issue_id: id,
  state: z.enum(issueTriageStateValues),
  assignee: z.nullable(personRefSchema),
  dismiss_reason: z.nullable(z.enum(dismissReasonValues)),
  version: z.number(),
  allowed_actions: actions,
  withheld_actions: z.array(withheldActionSchema),
});

export const episodeTriageSchema = z.object({
  state: z.enum(issueTriageStateValues),
  assignee: z.nullable(personRefSchema),
  allowed_actions: actions,
  withheld_actions: z.array(withheldActionSchema),
});

const problemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number(),
});

export const triageResultsSchema = z.object({
  done: z.number(),
  failed: z.number(),
  results: z.array(
    z.object({
      issue_id: id,
      episode_id: maybeId,
      outcome: z.enum(issueTriageResultOutcomeValues),
      triage: z.nullable(issueTriageSchema),
      problem: z.nullable(problemSchema),
    }),
  ),
});

export const assigneeListSchema = z.object({
  data: z.array(personRefSchema),
  truncated: z.boolean(),
});
// The Zod shapes of D2's and O16's triage answers: an issue's triage, an episode's, the bulk results and the assignees.

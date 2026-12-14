import type { components } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { daySchema, textSchema } from "./marks-schema";
import { runSchema } from "./run-schema";

export type RunRequest = components["schemas"]["RunRequest"];
export type RunsStarted = components["schemas"]["RunsStarted"];
export type RunCommandAccepted = components["schemas"]["RunCommandAccepted"];

const jobRefSchema = z.object({ id: textSchema });

export const runsStartedSchema = z.object({
  runs: z
    .array(z.object({ id: z.uuid(), day: daySchema, job: jobRefSchema }))
    .check(z.minLength(1)),
  job: jobRefSchema,
});

export const runCommandAcceptedSchema = z.object({
  run: runSchema,
  job: jobRefSchema,
});
// The Zod schemas of the run commands' answers (E2, E4, E5 §6): the runs a start made, and the run after a cancel or a retry.

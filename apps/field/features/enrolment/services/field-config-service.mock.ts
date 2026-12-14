import { ProblemError } from "@/lib/http/problem";
import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";

import {
  fieldConfigFixtures,
  serverFixtures,
} from "../mocks/enrolment.fixtures";
import { fieldConfigSchema, type FieldConfig } from "../schemas/field-config";

function answerFor(server: string): unknown {
  if (server === serverFixtures.notCellScribeHost)
    return fieldConfigFixtures.notCellScribe;
  if (currentScenario() === "tooOld") return fieldConfigFixtures.tooOld;
  return server === serverFixtures.saas
    ? fieldConfigFixtures.saas
    : fieldConfigFixtures.selfHosted;
}

export async function readFieldConfig(server: string): Promise<FieldConfig> {
  const answer = await runMock(() => answerFor(server), {
    error: problemFixtures.timeout,
    offline: problemFixtures.offline,
  });
  const parsed = fieldConfigSchema.safeParse(answer);
  if (!parsed.success) throw new ProblemError(problemFixtures.notFound);
  return parsed.data;
}
// The public field settings on mock data: the SaaS and self-hosted servers, too old, unreachable, and a host that isn't CellScribe.

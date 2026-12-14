import { z } from "zod";

export const problemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  trace_id: z.string().optional(),
  retry_after: z.number().int().optional(),
  min_app_version: z.string().optional(),
  required_roles: z.array(z.string()).optional(),
});

export type AppError = z.infer<typeof problemSchema>;

export const OFFLINE_TYPE = "/problems/offline";

export class ProblemError extends Error {
  readonly problem: AppError;

  constructor(problem: AppError) {
    super(problem.title);
    this.problem = problem;
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof ProblemError) return error.problem;
  const parsed = problemSchema.safeParse(error);
  if (parsed.success) return parsed.data;
  return {
    type: "/problems/unknown",
    title: "Something went wrong",
    status: 0,
  };
}

export function isProblem(error: unknown, type: string): boolean {
  return toAppError(error).type === type;
}

export function traceReference(problem: AppError): string | null {
  return problem.trace_id && /^[0-9a-f]{32}$/.test(problem.trace_id)
    ? problem.trace_id
    : null;
}
// The shared problem+json error: its schema, the error class services throw, and readers for its type and trace.

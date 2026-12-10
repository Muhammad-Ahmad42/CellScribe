import { appError } from "@/lib/errors";
import { pathSegment } from "@/lib/http";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

export const changesPath = (workspaceId: string, rest: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}${rest}`;

export function parsedAnswer<T>(
  schema: Parser<T>,
  data: unknown,
  what: string,
) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw appError("defect", {
      title: `The ${what} answer broke the contract.`,
    });
  }
  return result.data;
}
// D10's live services share these: the workspace path through pathSegment and Zod at the edge.

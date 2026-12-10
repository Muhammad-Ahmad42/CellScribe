import { appError } from "@/lib/errors";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

export function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw appError("defect", {
      title: `The ${what} answer broke the contract.`,
    });
  }
  return result.data;
}

export function workspacePath(workspaceId: string, path: string): string {
  return `/v1/workspaces/${encodeURIComponent(workspaceId)}${path}`;
}

export function queryOf(
  values: Readonly<Record<string, string | number | true | null | undefined>>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).flatMap(([key, value]) =>
      value === null || value === undefined || value === ""
        ? []
        : [[key, String(value)]],
    ),
  );
}
// The worklist's live services share these: an answer parsed with Zod or a defect, the workspace path, and a query without blanks.

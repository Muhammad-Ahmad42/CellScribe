import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

type Params = Readonly<Record<string, string | number | null | undefined>>;

export const cellPath = (workspaceId: string, cellId: number, rest = "") =>
  `/v1/workspaces/${pathSegment(workspaceId)}/cells/${pathSegment(String(cellId))}${rest}`;

export const workspacePath = (workspaceId: string, rest: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}${rest}`;

function paramsOf(values: Params): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).flatMap(([key, value]) =>
      value === null || value === undefined || value === ""
        ? []
        : [[key, String(value)]],
    ),
  );
}

export async function readParsed<T>(
  path: string,
  schema: Parser<T>,
  what: string,
  params: Params = {},
): Promise<T> {
  const response = await http.get<unknown>(path, {
    params: paramsOf(params),
  });
  const result = schema.safeParse(response.data);
  if (!result.success) {
    throw appError("defect", {
      title: `The ${what} answer broke the contract.`,
    });
  }
  return result.data;
}
// D5's live reads share these: the workspace and cell paths through pathSegment, a query without blanks, and Zod at the edge.

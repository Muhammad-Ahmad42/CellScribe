import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";
import type { WriteOptions } from "@/lib/store";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

export const workspacePath = (workspaceId: string, rest: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/${rest}`;

export const itemPath = (workspaceId: string, kind: string, id: string) =>
  workspacePath(workspaceId, `${kind}/${pathSegment(id)}`);

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export async function readJson<T>(
  path: string,
  schema: Parser<T>,
  options: { signal?: AbortSignal; params?: Record<string, string | number> },
): Promise<T> {
  const { signal, params } = options;
  const response = await http.get<unknown>(path, { signal, params });
  return parsed(schema, response.data, path);
}

export async function writeJson<T>(
  method: "post" | "patch",
  path: string,
  body: unknown,
  schema: Parser<T>,
  options: WriteOptions,
): Promise<T> {
  const headers = writeHeaders(options);
  const response =
    method === "post"
      ? await http.post<unknown>(path, body, { headers })
      : await http.patch<unknown>(path, body, { headers });
  return parsed(schema, response.data, path);
}
// J12's live calls through lib/http: a read or a keyed write under the workspace, its path segments escaped, each answer parsed with Zod.

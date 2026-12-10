import type { FieldErrors, FieldValues, Resolver } from "react-hook-form";

import type * as z from "@/lib/zod";

type Issue = { path: readonly PropertyKey[]; message: string; code: string };

type Leaf = { type: string; message: string };

type Tree = { [key: string]: Tree | Leaf };

const isLeaf = (node: Tree | Leaf | undefined): node is Leaf =>
  node !== undefined && typeof node.message === "string";

function place(tree: Tree, [head, ...rest]: string[], issue: Issue) {
  if (head === undefined || isLeaf(tree[head])) return;
  if (rest.length === 0) {
    if (tree[head] === undefined) {
      tree[head] = { type: issue.code, message: issue.message };
    }
    return;
  }
  const branch = (tree[head] ?? {}) as Tree;
  tree[head] = branch;
  place(branch, rest, issue);
}

export function issuesToErrors<T extends FieldValues>(
  issues: readonly Issue[],
): FieldErrors<T> {
  const tree: Tree = {};
  for (const issue of issues) {
    const path = issue.path.map(String);
    place(tree, path.length ? path : ["root"], issue);
  }
  return tree as FieldErrors<T>;
}

export function zodResolver<T extends FieldValues>(
  schema: z.ZodMiniType<T, T>,
): Resolver<T> {
  return (values) => {
    const parsed = schema.safeParse(values);
    if (parsed.success) return { values: parsed.data, errors: {} };
    return { values: {}, errors: issuesToErrors<T>(parsed.error.issues) };
  };
}
// The React Hook Form resolver over lib/zod schemas (no @hookform/resolvers): each issue becomes its field's error, the first one kept.

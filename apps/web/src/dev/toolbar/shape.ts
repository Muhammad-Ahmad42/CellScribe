export type ShapeSpec = {
  readonly [key: string]: "text" | "names" | ShapeSpec;
};

export type ShapeOf<S extends ShapeSpec> = {
  readonly [K in keyof S]: S[K] extends "text"
    ? string
    : S[K] extends "names"
      ? Readonly<Record<string, string>>
      : S[K] extends ShapeSpec
        ? ShapeOf<S[K]>
        : never;
};

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown) => typeof value === "string" && value !== "";

export function matchesShape<S extends ShapeSpec>(
  spec: S,
  value: unknown,
): value is ShapeOf<S> {
  if (!isRecord(value)) return false;
  return Object.entries(spec).every(([key, kind]) => {
    const field = value[key];
    if (kind === "text") return isText(field);
    if (kind === "names") {
      return isRecord(field) && Object.values(field).every(isText);
    }
    return matchesShape(kind, field);
  });
}
// A small shape check for plain message data on the client, where Zod's compiled parsers would trip the policy's eval ban.

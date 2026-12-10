import type { LoadStatus } from "@/lib/store";

export const COUNT_CEILING = 99;

export type CountView =
  | { kind: "pending" }
  | { kind: "none" }
  | { kind: "some"; count: number }
  | { kind: "error" };

export function countViewOf(status: LoadStatus, count: number): CountView {
  if (status === "error") return { kind: "error" };
  if (status === "empty" || (status === "ready" && count === 0)) {
    return { kind: "none" };
  }
  if (status === "ready") return { kind: "some", count };
  return { kind: "pending" };
}

export function displayCount(count: number): string {
  return count > COUNT_CEILING ? `${COUNT_CEILING}+` : String(count);
}

export function fillCount(template: string, count: number): string {
  return template.replace("{count}", String(count));
}
// What a count shows: pending, none, some or error from its store status, the "99+" form, and the number put into a message template.

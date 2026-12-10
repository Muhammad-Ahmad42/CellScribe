import { appError } from "@/lib/errors";

const DOTS_ONLY = /^\.*$/;

export function pathSegment(id: string): string {
  if (DOTS_ONLY.test(id)) {
    throw appError("not_found", { title: "Not found" });
  }
  return encodeURIComponent(id);
}
// One ID as one path segment of an API address: encoded, and refused when empty or made of dots, which the browser would resolve upwards.

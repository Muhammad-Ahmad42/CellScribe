import { START_ROUTE } from "@/lib/session/schemas/me-schema";

export function isSafePath(path: string): boolean {
  return START_ROUTE.test(path);
}
// A same-origin path in the app, checked as /v1/me checks start_route: one leading slash, then no slash, backslash or whitespace trick.

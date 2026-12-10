import { hrefFor, type SearchParams } from "@/lib/navigation";

export function signInHref(returnTo?: string): string {
  const search: SearchParams = returnTo ? { returnTo } : {};
  return hrefFor("auth.signIn", {}, search);
}
// A1's address, with a returnTo when one is kept (A2 §7, A6 §7): built from the navigation entry, never typed.

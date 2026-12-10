import type { LeaveReason } from "@/lib/unsaved";

export type UnsavedWords = { stay: string } & Record<
  LeaveReason,
  { title: string; body: string; confirm: string }
>;

export function unsavedWords(raw: (key: string) => unknown): UnsavedWords {
  return raw("unsaved") as UnsavedWords;
}
// The words of the unsaved-changes guard, from the states messages.

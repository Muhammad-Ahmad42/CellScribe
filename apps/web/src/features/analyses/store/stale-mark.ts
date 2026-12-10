import type { Fetched } from "@/lib/store";

type Marked = { stale: { last_file_at: string } | null };

export function staleOf(item: Marked | undefined): Fetched<unknown>["stale"] {
  if (!item?.stale) return null;
  return { lastArrivedAt: item.stale.last_file_at, expectedBy: null };
}
// The store's stale mark from the API's own mark on a load or a run (06 §6.4); the web never works one out.

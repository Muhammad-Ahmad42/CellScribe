import type { ResourceStore } from "@/lib/store";

export function openStore<T>(store: ResourceStore<T>) {
  const { resource, load, refresh } = store.getState();
  const held = resource.status === "ready" || resource.status === "empty";
  if (!held) void load();
  else if (!resource.refreshing) void refresh();
}
// Opens a store for a page visit: loads it when it holds nothing, else refetches in place, so a change made elsewhere shows.

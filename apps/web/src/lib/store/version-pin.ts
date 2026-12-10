import type { ResourceStore } from "@/lib/store/create-resource-store";

export interface VersionPin {
  hold(): void;
  version(): string | null;
  follow(from: string | null): void;
  advance(): Promise<void>;
}

export function createVersionPin<T>(store: ResourceStore<T>): VersionPin {
  let pinned: string | null = null;
  const current = () => store.getState().resource.version;
  return {
    hold: () => {
      pinned = current();
    },
    version: () => pinned,
    follow: (from) => {
      if (pinned === from) pinned = current();
    },
    advance: async () => {
      await store.getState().refresh();
      pinned = current();
    },
  };
}
// The version an editor opened on: its If-Match, moved by the person's own other write on it, or after a 412 has been shown.

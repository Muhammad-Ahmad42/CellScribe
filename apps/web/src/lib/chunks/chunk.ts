import type { ComponentType } from "react";

export interface Chunk<P> {
  held(): ComponentType<P> | null;
  load(): Promise<ComponentType<P>>;
}

export function createChunk<P>(
  load: () => Promise<ComponentType<P>>,
): Chunk<P> {
  let part: ComponentType<P> | null = null;
  return {
    held: () => part,
    async load() {
      part ??= await load();
      return part;
    },
  };
}
// A part's code in its own chunk (P147): kept once it has arrived, asked for again after it failed.

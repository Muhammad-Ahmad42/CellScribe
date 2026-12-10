"use client";

import { createElement } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { type Chunk, useChunk } from "@/lib/chunks";

type LoadedPartProps<P extends object> = {
  chunk: Chunk<P>;
  props: P;
  failed: string;
  access: PartErrorWords;
};

export function LoadedPart<P extends object>({
  chunk,
  props,
  failed,
  access,
}: LoadedPartProps<P>) {
  const { view, error, retry } = useChunk(chunk);
  if (error) {
    return (
      <PartError
        className="w-full max-w-sign-in-card"
        title={failed}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) return null;
  return createElement(view, props);
}
// A setup page's card in its own chunk (P147, B64): nothing until it is there, or an error with Retry for that part alone.

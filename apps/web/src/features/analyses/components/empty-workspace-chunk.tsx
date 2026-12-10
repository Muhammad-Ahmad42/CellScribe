"use client";

import { createElement } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { EmptyWorkspaceProps } from "./empty-workspace";

type EmptyWorkspaceChunkProps = EmptyWorkspaceProps & {
  access: PartErrorWords;
};

const empty = createChunk<EmptyWorkspaceChunkProps>(async () => {
  const { EmptyWorkspace: loaded } = await import("./empty-workspace");
  return loaded;
});

export function EmptyWorkspace(props: EmptyWorkspaceChunkProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(empty);
  if (error) {
    return (
      <PartError
        title={words.title}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) return null;
  return createElement(view, props);
}
// D1's empty workspace in its own chunk (P147), loaded only when no load exists yet: its own error with Retry if the code fails.

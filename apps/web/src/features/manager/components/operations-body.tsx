"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import type { OperationsRead } from "../hooks/use-operations";
import type { OperationsView } from "../hooks/use-operations-address";
import type { OperationsWords } from "../lib/operations-words";
import { OperationsContent } from "./operations-content";
import { OperationsEmpty } from "./operations-empty";
import { OperationsBodySkeleton } from "./operations-skeleton";

type BodyProps = {
  workspaceId: string;
  read: OperationsRead;
  mode: OperationsView;
  onMode: (mode: OperationsView) => void;
  words: OperationsWords;
  access: PartErrorWords;
};

export function OperationsBody(props: BodyProps) {
  const { workspaceId, read, mode, onMode, words, access } = props;
  const { shown, pending, resource } = read;
  if (shown?.days_with_data === 0) {
    return <OperationsEmpty view={shown} words={words} />;
  }
  if (shown) {
    return (
      <OperationsContent
        {...{ workspaceId, pending, mode, onMode, words, access }}
        view={shown}
        onRetry={read.retry}
      />
    );
  }
  if (resource.error) {
    return (
      <PartError
        title={words.loadFailed}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  return <OperationsBodySkeleton />;
}
// H3's body by state (H3 §8): the empty state, the cards, the whole-page error with Retry, or the skeleton.

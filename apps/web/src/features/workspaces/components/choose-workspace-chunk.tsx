"use client";

import { createChunk } from "@/lib/chunks";

import type { ChooseWorkspaceCardProps } from "./choose-workspace-card";
import { LoadedPart } from "./loaded-part";

const card = createChunk<ChooseWorkspaceCardProps>(async () => {
  const { ChooseWorkspaceCard } = await import("./choose-workspace-card");
  return ChooseWorkspaceCard;
});

export function ChooseWorkspaceChunk(props: ChooseWorkspaceCardProps) {
  return (
    <LoadedPart
      chunk={card}
      props={props}
      failed={props.words.errorTitle}
      access={props.access}
    />
  );
}
// B4 in its own chunk (P147, B64): the frame imports this entry on every page, so a failed chunk shows its error with Retry.

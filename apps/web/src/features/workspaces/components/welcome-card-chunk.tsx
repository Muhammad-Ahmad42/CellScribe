"use client";

import { createChunk } from "@/lib/chunks";

import type { WelcomeCardProps } from "./welcome-card";
import { LoadedPart } from "./loaded-part";

const card = createChunk<WelcomeCardProps>(async () => {
  const { WelcomeCard } = await import("./welcome-card");
  return WelcomeCard;
});

export function WelcomeCardChunk(props: WelcomeCardProps) {
  return (
    <LoadedPart
      chunk={card}
      props={props}
      failed={props.words.errorTitle}
      access={props.access}
    />
  );
}
// B1's card in its own chunk (P147, B64): the frame imports this entry on every page, so a failed chunk shows its error with Retry.

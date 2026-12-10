"use client";

import { createChunk } from "@/lib/chunks";

import type { CreateWorkspaceBodyProps } from "./create-workspace-body";
import { LoadedPart } from "./loaded-part";

const screen = createChunk<CreateWorkspaceBodyProps>(async () => {
  const { CreateWorkspaceScreen } = await import("./create-workspace-screen");
  return CreateWorkspaceScreen;
});

export function CreateWorkspaceChunk(props: CreateWorkspaceBodyProps) {
  return (
    <LoadedPart
      chunk={screen}
      props={props}
      failed={props.words.errorTitle}
      access={props.access}
    />
  );
}
// B3 in its own chunk (P147, B64): the frame imports this entry on every page, so a failed chunk shows its error with Retry.

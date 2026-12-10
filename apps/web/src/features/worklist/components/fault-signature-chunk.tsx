"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { FaultSignatureScreenProps } from "./fault-signature-screen";
import { FaultSignatureSkeleton } from "./fault-signature-skeleton";

const screen = createChunk<FaultSignatureScreenProps>(async () => {
  const { FaultSignatureScreen: loaded } =
    await import("./fault-signature-screen");
  return loaded;
});

export function FaultSignatures(props: FaultSignatureScreenProps) {
  const { words } = props;
  const { view, error, retry } = useChunk(screen);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{words.own.title}</h1>
        <PartError
          title={words.own.error}
          error={error}
          access={words.states}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) {
    return (
      <>
        <h1 className="sr-only">{words.own.title}</h1>
        <FaultSignatureSkeleton />
      </>
    );
  }
  return createElement(view, props);
}
// D7's screen in its own chunk (P147): its skeleton meanwhile, the page's own error with Retry if the code fails.

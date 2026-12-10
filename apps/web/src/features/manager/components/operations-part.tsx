"use client";

import type { ReactNode } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { SectionBoundary } from "@/components/feedback/section-boundary";
import { appError } from "@/lib/errors";

type PartState = { status: "ok" | "unavailable"; trace_id: string | null };

type OperationsPartProps = {
  part: PartState;
  title: string;
  access: PartErrorWords;
  onRetry: () => void;
  className?: string;
  children: ReactNode;
};

export function OperationsPart(props: OperationsPartProps) {
  const { part, title, access, onRetry, className, children } = props;
  return (
    <SectionBoundary
      title={title}
      description={access.cause.server}
      retryLabel={access.retry}
      referenceTemplate={access.reference}
    >
      {part.status === "unavailable" ? (
        <PartError
          title={title}
          className={className}
          error={appError("unavailable", {
            traceId: part.trace_id,
            cause: "timeout",
          })}
          access={access}
          onRetry={onRetry}
        />
      ) : (
        children
      )}
    </SectionBoundary>
  );
}
// One part of H3: its card, or its own error with Retry when the part is unavailable or fails to draw (0010 · R3).

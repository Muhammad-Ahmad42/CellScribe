"use client";

import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";
import type { ReadView } from "@/lib/reads";

import type { AuditEventDetail } from "../schemas/audit-schema";
import type { AuditEventDrawerProps } from "./audit-event-drawer";
import { AuditEventSections } from "./audit-event-sections";

type AuditEventContentProps = AuditEventDrawerProps & {
  read: ReadView<AuditEventDetail>;
};

const BLOCKS = ["a", "b", "c"] as const;

export function AuditEventContent(props: AuditEventContentProps) {
  const { read, words, access, seq, context } = props;
  const { resource } = read;
  if (resource.status === "error") {
    const missing = resource.error?.kind === "not_found";
    const title = missing
      ? fillTemplate(words.drawer.missing, { seq: seq ?? 0 })
      : words.drawer.errorTitle;
    if (missing) return <p className="m-0 text-secondary">{title}</p>;
    return (
      <PartError
        nested
        title={title}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  if (!resource.data) {
    return (
      <div
        aria-busy="true"
        aria-label={words.drawer.loading}
        className="flex flex-col gap-4"
      >
        {BLOCKS.map((block) => (
          <span key={block} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-6 w-full" />
          </span>
        ))}
      </div>
    );
  }
  return (
    <AuditEventSections
      detail={resource.data}
      words={words}
      context={context}
    />
  );
}
// The drawer's content (J14 §8): three blocks loading, "No event {seq}" for a 404, its own error with Retry, or the event's sections.

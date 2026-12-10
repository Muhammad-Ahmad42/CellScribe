"use client";

import { useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/lib/session";

import { useSupportAccess } from "../hooks/use-support-access";
import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import { SupportAccessBody } from "./support-access-body";

type SupportAccessCardProps = {
  workspaceId: string;
  clock: Clock;
  words: ServiceHealthWords;
  access: PartErrorWords;
};

const ROWS = ["first", "second"] as const;

export function SupportAccessCard(props: SupportAccessCardProps) {
  const { workspaceId, clock, words, access } = props;
  const headingId = useId();
  const view = useSupportAccess(workspaceId, words);
  const meId = useMe()?.user.id ?? null;
  const { resource, retry } = view;
  const data = resource.data;
  const failed = resource.status === "error" && !data;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section
        aria-labelledby={headingId}
        aria-busy={!data && !failed ? true : undefined}
      >
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-card-heading">
            {words.support.title}
          </h2>
          <p className="text-secondary text-text-muted">{words.support.line}</p>
        </div>
        {failed ? (
          <PartError
            nested
            title={words.support.errorTitle}
            error={resource.error}
            access={access}
            onRetry={retry}
          />
        ) : data ? (
          <SupportAccessBody
            {...{ workspaceId, view, clock, meId, words }}
            access={data}
          />
        ) : (
          ROWS.map((key) => (
            <div key={key} className="flex flex-col gap-2 py-3">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))
        )}
      </section>
    </Card>
  );
}
// J21's Support access card (J21 §4.2): its title and terms, then the grants and the form, their skeleton, or their own error.

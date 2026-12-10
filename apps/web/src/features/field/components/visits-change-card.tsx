"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useAccess } from "@/lib/session";
import type { Resource } from "@/lib/store";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { ChangeOption, TestPointList } from "../schemas/visits-schema";
import { VisitsPointsSection } from "./visits-points-section";

type VisitsChangeCardProps = {
  change: ChangeOption;
  points: Resource<TestPointList>;
  hasCells: boolean;
  workspaceId: string;
  words: VisitsFormWords;
  onRetry: () => void;
};

export function VisitsChangeCard(props: VisitsChangeCardProps) {
  const { change, workspaceId, words } = props;
  const open = useAccess({ capability: "changes.read", flag: "changes" });
  const { changeCard } = words;
  const summary = fillTemplate(changeCard.summary, {
    ref: change.ticket_ref ?? change.summary,
    summary: change.summary,
  });
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby="visits-change-title">
        <h2 id="visits-change-title" className="text-card-heading">
          {changeCard.title}
        </h2>
        <p className="text-secondary">{summary}</p>
        {open ? (
          <Button
            asChild
            kind="tertiary"
            size="sm"
            className="-ms-3 self-start"
          >
            <Link
              href={hrefFor("changes.verification", {
                workspaceId,
                changeId: change.id,
              })}
            >
              {changeCard.open}
            </Link>
          </Button>
        ) : null}
        <VisitsPointsSection
          resource={props.points}
          hasCells={props.hasCells}
          workspaceId={workspaceId}
          words={words}
          onRetry={props.onRetry}
        />
        <p className="text-meta text-text-muted">{changeCard.mist}</p>
      </section>
    </Card>
  );
}
// The change card (K13 §4, §8): the change's reference and summary, "Open the change", its proposed points and one Mist line.

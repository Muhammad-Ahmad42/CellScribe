"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { now } from "@/lib/clock";
import { fillTemplate, zoneOffset } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { PageWords } from "../lib/page-words";

type JoiningStepsCardProps = {
  words: PageWords["side"];
  zone: string;
  organisationId: string | null;
};

export function JoiningStepsCard({
  words,
  zone,
  organisationId,
}: JoiningStepsCardProps) {
  return (
    <Card
      asChild
      padding="screen"
      className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
    >
      <aside aria-labelledby="joining-title">
        <h2 id="joining-title" className="text-card-heading">
          {words.title}
        </h2>
        <p className="text-secondary text-text-muted">{words.send}</p>
        <p className="text-secondary text-text-muted">{words.join}</p>
        <p className="text-secondary text-text-muted">{words.resend}</p>
        <p className="text-secondary text-text-muted">
          {fillTemplate(words.zone, {
            zone: `${zone} (${zoneOffset(zone, now())})`,
          })}
        </p>
        {organisationId ? (
          <Button
            asChild
            kind="tertiary"
            size="sm"
            className="-ms-3 self-start"
          >
            <Link href={hrefFor("organisation.users", { organisationId })}>
              {words.users}
              <Icon glyph={chevronRightGlyph} />
            </Link>
          </Button>
        ) : null}
      </aside>
    </Card>
  );
}
// B6's side card (B6 §4): how joining works in three lines and the zone, with the tertiary "Open users" and its chevron.

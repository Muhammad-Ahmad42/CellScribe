"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { hrefFor } from "@/lib/navigation";

import type { PlansWords } from "../lib/plans-words";

type PlansNoPlanProps = { organisationId: string; words: PlansWords["plan"] };

export function PlansNoPlan({ organisationId, words }: PlansNoPlanProps) {
  const href = hrefFor("organisation.licence", { organisationId });
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={words.title}>
        <CardHead title={words.title} />
        <p className="text-secondary">{words.noPlan}</p>
        <p className="text-secondary text-text-muted">{words.noPlanLine}</p>
        <Button asChild size="sm" kind="secondary" className="self-start">
          <Link href={href}>{words.openLicence}</Link>
        </Button>
      </section>
    </Card>
  );
}
// J18's no-plan state (J18 §8): "No plan on this organisation", the licence line and a small "Open licence" link to J19.

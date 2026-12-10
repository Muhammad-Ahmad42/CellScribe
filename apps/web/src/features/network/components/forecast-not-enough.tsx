"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ForecastWords } from "../lib/forecast-words";

type ForecastNotEnoughProps = {
  workspaceId: string;
  loadId: string | null;
  words: ForecastWords;
};

export function ForecastNotEnough(props: ForecastNotEnoughProps) {
  const { workspaceId, loadId, words } = props;
  const canOpen = useCan("loads.read");
  const { notEnough } = words;
  return (
    <div
      data-forecast-not-enough
      className="flex flex-col items-start gap-2 px-card-inline pb-card-block max-tablet:px-4"
    >
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {notEnough.title}
      </Pill>
      <span className="text-meta text-text-muted">{notEnough.all}</span>
      {canOpen && loadId ? (
        <Button kind="tertiary" size="sm" className="-ms-3" asChild>
          <Link href={hrefFor("analyses.dataHealth", { workspaceId, loadId })}>
            {notEnough.action}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
// D8 when no cell has the history to project (D8 §8): the outline pill, its line and "Open data health" for the latest load (E4).

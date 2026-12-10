import Link from "next/link";

import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { FigureSourceWords } from "../lib/figure-source-words";
import type { Fact } from "../lib/worklist-types";

type FigureSourceFootProps = {
  workspaceId: string;
  fact: Fact | null;
  own: FigureSourceWords;
  onClose: () => void;
};

function currentLoad(fact: Fact | null) {
  if (!fact) return null;
  return fact.loads.find((load) => load.state === "current") ?? null;
}

export function FigureSourceFoot(props: FigureSourceFootProps) {
  const { workspaceId, fact, own, onClose } = props;
  const load = currentLoad(fact);
  return (
    <div className="flex w-full items-center justify-between gap-2 border-t border-glass-line pt-4 max-tablet:flex-col-reverse max-tablet:items-stretch">
      {load ? (
        <Button asChild kind="tertiary" size="sm" className="max-tablet:w-full">
          <Link
            href={hrefFor("analyses.dataHealth", {
              workspaceId,
              loadId: load.id,
            })}
            aria-label={fillTemplate(own.openHealthName, {
              file: load.file.name,
            })}
          >
            {own.openHealth}
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <Button className="max-tablet:w-full" onClick={onClose}>
        {own.close}
      </Button>
    </div>
  );
}
// O5's foot (O5 §4, §7): "Open data health" for the current load at the start, with the loads permission, and "Close" at the end.

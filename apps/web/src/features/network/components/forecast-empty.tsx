import Link from "next/link";

import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { Gate } from "@/lib/permissions";

import type { ForecastWords } from "../lib/forecast-words";

type ForecastEmptyProps = {
  workspaceId: string;
  group: string | null;
  words: ForecastWords;
  onAllGroups: () => void;
};

export function ForecastEmpty(props: ForecastEmptyProps) {
  const { workspaceId, group, words, onAllGroups } = props;
  const { empty } = words;
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block max-tablet:px-4">
      <span className="font-semibold">
        {group ? fillTemplate(empty.groupTitle, { group }) : empty.title}
      </span>
      <span className="text-meta text-text-muted">
        {group ? empty.groupLine : empty.line}
      </span>
      {group ? (
        <Button size="sm" onClick={onAllGroups}>
          {empty.groupAction}
        </Button>
      ) : (
        <Gate capability="analyses.read">
          <Button size="sm" asChild>
            <Link href={hrefFor("analyses.list", { workspaceId })}>
              {empty.action}
            </Link>
          </Button>
        </Gate>
      )}
    </div>
  );
}
// D8's two empty states (D8 §8): no forecast yet, with "Open analyses" for analysts; or none in the group, with "Show all groups".

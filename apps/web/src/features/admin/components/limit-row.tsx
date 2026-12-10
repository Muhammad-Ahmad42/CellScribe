import { Progress } from "@/components/ui/progress";
import { fillTemplate, formatCount } from "@/lib/format";

import type { PlansWords } from "../lib/plans-words";
import type { PlanLimit } from "../schemas/plans-schema";

type LimitRowProps = { limit: PlanLimit; words: PlansWords["limits"] };

function limitText({ limit, words }: LimitRowProps): string {
  if (limit.limit === null) return words.included;
  if (limit.used === null) return words.notCounted;
  const unit = limit.unit === "workspaces" ? words.workspaces : words.cells;
  return fillTemplate(words.of, {
    used: formatCount(limit.used),
    limit: formatCount(limit.limit),
    unit,
  });
}

export function LimitRow({ limit, words }: LimitRowProps) {
  const meter = limit.limit !== null && limit.used !== null;
  return (
    <li className="flex flex-col gap-2 border-t border-border py-rule-row first:border-t-0">
      <div className="flex flex-wrap justify-between gap-x-3 text-secondary">
        <span>{limit.label}</span>
        <span className="text-text-muted tabular-nums">
          {limitText({ limit, words })}
        </span>
      </div>
      {meter ? (
        <Progress
          label={limit.label}
          value={(limit.used! / limit.limit!) * 100}
          aria-valuenow={limit.used!}
          aria-valuemax={limit.limit!}
        />
      ) : null}
    </li>
  );
}
// One of J18's feature limits (J18 §4, §12): its label, "1,596 of 5,000 cells" and a meter, or "Included" when it has no limit.

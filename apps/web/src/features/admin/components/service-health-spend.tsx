import { Progress } from "@/components/ui/progress";
import { RuleRow } from "@/components/ui/rule-row";
import { fillTemplate } from "@/lib/format";

import {
  type Clock,
  clockText,
  money,
  plural,
} from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { AiSpend } from "../schemas/service-health-schema";

type ServiceHealthSpendProps = {
  spend: AiSpend;
  clock: Clock;
  words: ServiceHealthWords;
};

function stateLine(spend: AiSpend, clock: Clock, words: ServiceHealthWords) {
  const { spend: rows } = words;
  if (spend.state === "stopped") {
    return fillTemplate(rows.stopped, {
      time: clockText(spend.resets_at, clock),
    });
  }
  if (spend.state === "over") {
    return plural(spend.held_jobs, rows.heldOne, rows.heldOther);
  }
  return null;
}

function budgetLine(
  spend: AiSpend,
  budget: string | null,
  words: ServiceHealthWords,
) {
  const { spend: rows } = words;
  if (budget) return fillTemplate(rows.of, { budget });
  return spend.state === "not_metered" ? rows.notMetered : rows.noBudget;
}

export function ServiceHealthSpend({
  spend,
  clock,
  words,
}: ServiceHealthSpendProps) {
  const rows = words.spend;
  const spent = money(spend.spent, spend.currency);
  const budget =
    spend.budget === null ? null : money(spend.budget, spend.currency);
  const share =
    spend.budget && spend.budget > 0 ? (spend.spent / spend.budget) * 100 : 0;
  const line = stateLine(spend, clock, words);
  return (
    <>
      <div className="flex flex-col gap-1">
        <span className="text-figure-lg tabular-nums">{spent}</span>
        <span className="text-secondary text-text-muted tabular-nums">
          {budgetLine(spend, budget, words)}
        </span>
      </div>
      {budget ? (
        <Progress
          role="meter"
          value={Math.min(100, share)}
          label={fillTemplate(rows.meter, { spent, budget })}
        />
      ) : null}
      {line ? <p className="text-secondary">{line}</p> : null}
      <dl className="flex flex-col">
        <RuleRow
          described
          item={rows.resets}
          approver={clockText(spend.resets_at, clock)}
        />
      </dl>
    </>
  );
}
// J21's AI spend card body (J21 §4.1): today's figure against the budget, its meter full when over, held or stopped jobs, the reset time.

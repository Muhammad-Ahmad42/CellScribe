import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";
import { fillTemplate, formatInstantDayWithYear } from "@/lib/format";

import type { FigureSourceWords } from "../lib/figure-source-words";
import type { StatesWords } from "../lib/worklist-words";

type FigureSourceProblemProps = {
  error: AppError;
  own: FigureSourceWords;
  states: StatesWords;
  zone: string;
  onRetry: () => void;
};

function lines(error: AppError, own: FigureSourceWords, zone: string) {
  const { states } = own;
  if (error.status === 410) {
    const removed = error.detail
      ? formatInstantDayWithYear(error.detail, zone)
      : "";
    return {
      lead: states.gone.lead,
      line: fillTemplate(states.gone.line, { date: removed }),
    };
  }
  if (error.kind === "permission") {
    const { forbidden } = states;
    const roles = error.requiredRoles.join(states.forbidden.join);
    return {
      lead: forbidden.lead,
      line: roles
        ? fillTemplate(forbidden.line, { roles })
        : forbidden.lineNone,
    };
  }
  return { lead: states.notFound.lead, line: states.notFound.line };
}

export function FigureSourceProblem(props: FigureSourceProblemProps) {
  const { error, own, states, zone, onRetry } = props;
  const final = error.kind === "permission" || error.kind === "not_found";
  if (!final) {
    return (
      <PartError
        title={own.states.error}
        error={error}
        access={states}
        onRetry={onRetry}
      />
    );
  }
  const { lead, line } = lines(error, own, zone);
  return (
    <div role="alert" className="flex flex-col gap-1">
      <p className="m-0 font-semibold">{lead}</p>
      <p className="m-0 text-secondary text-text-muted">{line}</p>
    </div>
  );
}
// O5's errors (O5 §8): 404, 410 and 403 say so and leave Close; anything else is the part error with its reference and Retry.

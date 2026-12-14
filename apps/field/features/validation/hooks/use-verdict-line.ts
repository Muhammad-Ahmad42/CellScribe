import { useTranslations } from "use-intl";

import type { VerdictState } from "../lib/validation-view";
import type { Validation, Verdict } from "../schemas/validation";
import { useValidationFormat } from "./use-validation-format";

export function useVerdictLine(
  state: VerdictState,
  data: Validation,
  verdict: Verdict | null,
): string {
  const t = useTranslations("validation.verdict.lines");
  const format = useValidationFormat();
  const change = data.change;
  if (state === "baseline_phase") {
    const planned = change?.planned_at;
    return t("baseline_phase", {
      planned: planned ? format.dayTime(planned) : "",
    });
  }
  if (state === "not_run") {
    const done = change?.done_at;
    return t("not_run", {
      done: done ? format.dayTime(done) : "",
      count: data.points.length,
    });
  }
  if (state === "waiting_for_window") {
    const end = change ? format.dayTime(change.after_window_end) : "";
    return t("waiting_for_window", { end, zone: format.zone });
  }
  if (state === "pass" || state === "fail") {
    const when = verdict?.decided_at
      ? format.fullDayTime(verdict.decided_at)
      : "";
    return t(verdict?.field_joined ? "judgedJoined" : "judged", { when });
  }
  return t(state);
}
// The one line under K7's verdict pill: what the verdict waits for, or when CellScribe judged it.

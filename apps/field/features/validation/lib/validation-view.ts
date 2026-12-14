import type { Validation, Verdict } from "../schemas/validation";

export type VerdictState =
  | "baseline_phase"
  | "not_run"
  | "recording"
  | "waiting_for_sync"
  | Verdict["state"];

export type VerdictRead = "idle" | "ready" | "offline" | "error" | "forbidden";

export type ValidationBanner =
  | "offline"
  | "viewOnly"
  | "noBaseline"
  | "afterWindow"
  | "anotherServer"
  | "anotherPhone";

export function verdictState(
  data: Validation,
  verdict: Verdict | null,
): VerdictState {
  if (data.change?.phase === "baseline") return "baseline_phase";
  if (!data.run) return "not_run";
  if (data.run.state === "recording") return "recording";
  if (data.run.state === "saved") return "waiting_for_sync";
  return verdict?.state ?? "waiting_for_window";
}

export function hasVerdict(verdict: Verdict | null): verdict is Verdict {
  return Boolean(verdict?.decided_at);
}

export function validationBanner(
  data: Validation,
  read: VerdictRead,
  canRecord: boolean,
): ValidationBanner | null {
  if (read === "offline") return "offline";
  if (!canRecord) return "viewOnly";
  if (data.change?.phase === "validation" && !data.baseline)
    return "noBaseline";
  const { run, baseline, change } = data;
  if (
    run &&
    change &&
    Date.parse(run.started_at) > Date.parse(change.after_window_end)
  ) {
    return "afterWindow";
  }
  if (run && baseline && run.server !== baseline.server) return "anotherServer";
  if (baseline && baseline.phone.model !== data.phone.model)
    return "anotherPhone";
  return null;
}

export type ValidationAction = "run" | "view" | "back";

export type ValidationBar = {
  primary: ValidationAction | null;
  secondary: "run" | null;
};

export function validationBar(
  state: VerdictState,
  verdict: Verdict | null,
): ValidationBar {
  if (state === "baseline_phase") return { primary: "back", secondary: null };
  if (state === "not_run") return { primary: "run", secondary: null };
  if (hasVerdict(verdict)) return { primary: "view", secondary: "run" };
  return { primary: null, secondary: "run" };
}
// K7's display rules: the verdict state the phone shows, the one banner at a time, and the action bar; the API alone judges.

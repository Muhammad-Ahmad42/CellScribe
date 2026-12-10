import { fillWords } from "./format-figures";
import type {
  EpisodeTriage,
  IssueTriage,
  IssueTriageUpdate,
  TriageAction,
} from "./worklist-page-types";
import type { TriageMenuWords } from "./worklist-page-words";

export function triageReason(
  triage: IssueTriage | EpisodeTriage,
  action: TriageAction,
  words: TriageMenuWords,
): string | undefined {
  const found = triage.withheld_actions.find((item) => item.action === action);
  if (!found) return undefined;
  if (found.code === "missing_capability" && found.required_roles.length) {
    return fillWords(words.needsRoles, {
      roles: found.required_roles.join(words.rolesJoin),
    });
  }
  return found.reason;
}

export function changeBack(triage: IssueTriage): IssueTriageUpdate {
  return {
    state: triage.state,
    assignee_id:
      triage.state === "assigned" ? (triage.assignee?.id ?? null) : null,
    dismiss_reason: triage.state === "dismissed" ? triage.dismiss_reason : null,
  };
}

export const assignTo = (personId: string | null): IssueTriageUpdate => ({
  state: personId ? "assigned" : "new",
  assignee_id: personId,
  dismiss_reason: null,
});
// Triage words and changes (D2 §7, O16 §7): why an action is withheld, from required_roles; the change Undo sends back; an assignment.

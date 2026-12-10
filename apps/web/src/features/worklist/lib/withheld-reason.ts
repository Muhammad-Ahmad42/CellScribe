import { fillWords } from "./format-figures";
import type { IssueOwnWords } from "./issue-words";
import type { WithheldAction } from "./worklist-types";

export function withheldReason(
  withheld: readonly WithheldAction[],
  action: string,
  own: IssueOwnWords,
): string | undefined {
  const found = withheld.find((item) => item.action === action);
  if (!found) return undefined;
  if (found.code === "missing_capability" && found.required_roles.length) {
    return fillWords(own.needsRoles, {
      roles: found.required_roles.join(own.rolesJoin),
    });
  }
  return found.reason;
}
// Why an action is withheld (06 §8; C13): "Needs the … role." from required_roles, else the API's own reason, never a role compared.

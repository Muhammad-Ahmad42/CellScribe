import { fillTemplate } from "@/lib/format";

import type {
  AccessCell,
  PermissionRow,
  RoleSummary,
} from "../schemas/roles-schema";
import type { RolesWords } from "./roles-words";

export function cellName(words: RolesWords, cell: AccessCell): string {
  if (cell.access === "allowed") return words.allowedName;
  if (cell.access === "none") return words.noneName;
  return cell.limit_label
    ? fillTemplate(words.limitedName, { limit: cell.limit_label })
    : words.limited;
}

const paired = (roles: readonly RoleSummary[], row: PermissionRow) =>
  row.cells.flatMap((cell, index) => {
    const role = roles[index];
    return role ? [{ role, cell }] : [];
  });

export function limitLines(
  words: RolesWords,
  roles: readonly RoleSummary[],
  row: PermissionRow,
): string[] {
  return paired(roles, row).flatMap(({ role, cell }) =>
    cell.limit_label
      ? [
          fillTemplate(words.limitLine, {
            role: role.label,
            limit: cell.limit_label,
          }),
        ]
      : [],
  );
}

export type CardLines = {
  yes: string | null;
  limited: string[];
  others: boolean;
};

export function cardLines(
  words: RolesWords,
  roles: readonly RoleSummary[],
  row: PermissionRow,
): CardLines {
  const pairs = paired(roles, row);
  const allowed = pairs.filter(({ cell }) => cell.access === "allowed");
  const limited = pairs.filter(({ cell }) => cell.access === "limited");
  return {
    yes: allowed.length
      ? fillTemplate(words.cardYes, {
          roles: allowed.map(({ role }) => role.label).join(", "),
        })
      : null,
    limited: limited.map(({ role, cell }) =>
      fillTemplate(words.cardLimited, {
        role: role.label,
        limit: cell.limit_label ?? "",
      }),
    ),
    others: pairs.some(({ cell }) => cell.access === "none"),
  };
}
// J4's words for one row: each cell's name for screen readers, the Mist limit lines, and a phone card's lines.

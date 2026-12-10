import { fillTemplate, formatEither } from "@/lib/format";

import type { WithheldAction } from "../schemas/setup-schema";

const heldBy = (withheld: readonly WithheldAction[], action: string) =>
  withheld.find((each) => each.action === action);

const namesRoles = ({ code, required_roles: roles }: WithheldAction) =>
  code === "missing_capability" && roles.length > 0;

export function linkReason(
  withheld: readonly WithheldAction[],
  action: string,
  needsRoles: string,
): string | undefined {
  const held = heldBy(withheld, action);
  if (!held || !namesRoles(held)) return held?.reason;
  return fillTemplate(needsRoles, { roles: formatEither(held.required_roles) });
}

export function stepReason(
  withheld: readonly WithheldAction[],
  words: { rolePlural: string; stepHeld: string },
): string | undefined {
  const held = heldBy(withheld, "open");
  if (!held || !namesRoles(held)) return held?.reason;
  const roles = held.required_roles.map((role) =>
    fillTemplate(words.rolePlural, { role }),
  );
  return fillTemplate(words.stepHeld, { roles: formatEither(roles) });
}
// Why a link or a step is held (06 §8; B5 §7): from required_roles, else the API's own reason; never a role compared.

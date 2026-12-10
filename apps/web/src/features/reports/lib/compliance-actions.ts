import type { CompliancePack } from "../schemas/compliance-pack-schema";

export type ActionState =
  | { kind: "allowed" }
  | { kind: "withheld"; reason: string }
  | { kind: "hidden" };

type Held = { action: string; reason: string }[];

function stateOf(allowed: readonly string[], held: Held, name: string) {
  if (allowed.includes(name)) return { kind: "allowed" } as const;
  const found = held.find((each) => each.action === name);
  if (found) return { kind: "withheld", reason: found.reason } as const;
  return { kind: "hidden" } as const;
}

export function packAction(
  pack: CompliancePack,
  name: "submit" | "approve" | "reject",
): ActionState {
  return stateOf(pack.allowed_actions, pack.withheld_actions, name);
}

export function editAction(pack: CompliancePack): ActionState {
  const note = pack.cover_note;
  if (!note) return { kind: "hidden" };
  return stateOf(note.allowed_actions, note.withheld_actions, "edit");
}

export function heldFigure(pack: CompliancePack) {
  const check = pack.cover_note?.number_check;
  if (!check || check.matched >= check.total) return null;
  return check;
}
// Which of G3's actions the API offers (G3 §7): allowed, withheld with its reason so the button is disabled, or hidden.

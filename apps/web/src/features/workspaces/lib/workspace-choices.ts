import type { SearchMenuOption } from "@/components/overlays/use-search-menu";
import { fillTemplate } from "@/lib/format";
import { startHrefOf } from "@/lib/navigation";
import type { Me } from "@/lib/session";

export const SEARCH_FROM = 8;

export interface WorkspaceChoice {
  id: string;
  name: string;
  role: string | null;
  startRoute: string;
  current: boolean;
}

export function choicesOf(
  me: Me | null,
  currentId: string | null,
): WorkspaceChoice[] {
  return (me?.workspaces ?? []).map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    role: workspace.role.trim() || null,
    startRoute: startHrefOf(workspace),
    current: workspace.id === currentId,
  }));
}

export function foldText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
}

export function matchesName(option: SearchMenuOption, query: string): boolean {
  return foldText(option.label).includes(foldText(query.trim()));
}

export interface PluralForms {
  one: string;
  other: string;
}

const plurals = new Intl.PluralRules("en");

export function plural(forms: PluralForms, count: number): string {
  const form = plurals.select(count) === "one" ? forms.one : forms.other;
  return fillTemplate(form, { count });
}
// O1's choices from /v1/me: each membership with its safe start route and whether it is shown, and name matching without accents.

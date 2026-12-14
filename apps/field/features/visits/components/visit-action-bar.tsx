import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";

import { visitBar } from "../lib/visit-rules";
import type { Visit } from "../schemas/visit";

export type VisitAction = "start" | "validate" | "finish";

type VisitActionBarProps = {
  visit: Visit;
  busy: boolean;
  failed: boolean;
  onAction: (action: VisitAction) => void;
};

export function VisitActionBar({
  visit,
  busy,
  failed,
  onAction,
}: VisitActionBarProps) {
  const t = useTranslations("visits.actions");
  const bar = visitBar(visit);
  if (!bar) return null;
  const reason = bar.blocked ? t(bar.blocked) : undefined;
  const blocks = (action: VisitAction) =>
    action !== "finish" && Boolean(bar.blocked);
  const button = (action: VisitAction) => ({
    label: t(action),
    onPress: () => onAction(action),
    disabled: blocks(action),
    reason: blocks(action) ? reason : undefined,
    loading: action === "finish" && busy,
  });
  return (
    <ActionBar
      primary={button(bar.primary)}
      secondary={bar.secondary ? button(bar.secondary) : undefined}
      hint={failed ? t("finishFailed") : undefined}
    />
  );
}
// K3's action bar: start, validate or finish, disabled with its reason when the plan or the role is missing.

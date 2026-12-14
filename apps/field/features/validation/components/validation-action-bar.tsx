import { View } from "react-native";
import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";
import { Button } from "@/components/button";

import type { ValidationAction, ValidationBar } from "../lib/validation-view";

type ValidationActionBarProps = {
  bar: ValidationBar;
  canRecord: boolean;
  onAction: (action: ValidationAction) => void;
};

export function ValidationActionBar({
  bar,
  canRecord,
  onAction,
}: ValidationActionBarProps) {
  const t = useTranslations("validation.actions");
  const button = (action: ValidationAction) => {
    const blocked = action === "run" && !canRecord;
    return {
      label: t(action),
      onPress: () => onAction(action),
      disabled: blocked,
      reason: blocked ? t("noPermission") : undefined,
    };
  };
  if (bar.primary) {
    return (
      <ActionBar
        primary={button(bar.primary)}
        secondary={bar.secondary ? button(bar.secondary) : undefined}
      />
    );
  }
  if (!bar.secondary) return null;
  return (
    <View className="w-full border-t border-border bg-surface-1 px-4 py-3">
      <Button {...button(bar.secondary)} kind="secondary" size="lg" block />
    </View>
  );
}
// K7's action bar: run the validation, view the verdict or go back to the visit; a secondary button alone while a run waits.

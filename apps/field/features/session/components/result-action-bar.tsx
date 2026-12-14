import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";

type ResultActionBarProps = {
  saved: boolean;
  saving: boolean;
  canSave: boolean;
  onSave: () => void;
  onRunAgain: () => void;
  onBackToVisit: () => void;
};

export function ResultActionBar({
  saved,
  saving,
  canSave,
  onSave,
  onRunAgain,
  onBackToVisit,
}: ResultActionBarProps) {
  const t = useTranslations("session.result");
  const reason = canSave ? undefined : t("viewOnlyBody");
  const again = {
    label: t("runAgain"),
    onPress: onRunAgain,
    disabled: !canSave,
    reason,
  };
  if (saved)
    return (
      <ActionBar
        primary={{ label: t("backVisit"), onPress: onBackToVisit }}
        secondary={again}
      />
    );
  return (
    <ActionBar
      primary={{
        label: t("save"),
        onPress: onSave,
        loading: saving,
        disabled: !canSave,
        reason,
      }}
      secondary={again}
    />
  );
}
// K6's action bar: "Save results" and "Run again" before saving, then "Back to the visit" and "Run again".

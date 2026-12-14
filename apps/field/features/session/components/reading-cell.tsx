import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Reading } from "@/components/reading";

type ReadingCellProps = {
  label: string;
  value: string | null;
  unit: "dBm" | "dB";
  note: string | null;
  size?: "md" | "lg";
};

export function ReadingCell({
  label,
  value,
  unit,
  note,
  size = "lg",
}: ReadingCellProps) {
  const t = useTranslations("session");
  const spokenValue =
    value === null
      ? t("radio.spokenMissing")
      : t("radio.spokenValue", {
          value: value.replace("−", "minus "),
          unit: t(`common.spokenUnits.${unit}`),
        });
  const spoken = [label, spokenValue, note].filter(Boolean).join(", ");
  return (
    <View accessible accessibilityLabel={spoken} className="grow gap-1">
      <Reading
        label={label}
        value={value}
        unit={unit}
        missingLabel={"—"}
        size={size}
      />
      {note ? (
        <Text numberOfLines={2} className="text-meta text-text-muted">
          {note}
        </Text>
      ) : null}
    </View>
  );
}
// One radio reading with its unit and, under it, why it is missing, how LTE reports it, or that it isn't recorded.

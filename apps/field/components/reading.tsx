import { Text, View } from "react-native";

type ReadingProps = {
  label: string;
  value: string | null;
  unit: string;
  missingLabel: string;
  size?: "md" | "lg";
};

export function Reading({
  label,
  value,
  unit,
  missingLabel,
  size = "lg",
}: ReadingProps) {
  const spoken =
    value === null ? `${label}, ${missingLabel}` : `${label}, ${value} ${unit}`;
  return (
    <View accessible accessibilityLabel={spoken} className="gap-1">
      <Text numberOfLines={1} className="text-secondary text-text-muted">
        {label}
      </Text>
      <View className="flex-row items-baseline gap-1">
        <Text
          numberOfLines={1}
          className={`shrink tabular-nums text-text ${size === "lg" ? "text-reading" : "text-figure-lg"}`}
        >
          {value ?? missingLabel}
        </Text>
        {value === null ? null : (
          <Text className="text-body-mobile text-text-muted">{unit}</Text>
        )}
      </View>
    </View>
  );
}
// The Reading: a large figure with its unit beside it and its label above, in tabular numerals; a missing value says so.

import { Text, View } from "react-native";

type FactRowProps = { label: string; value: string };

export function FactRow({ label, value }: FactRowProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      className="w-full flex-row items-start gap-3"
    >
      <Text
        numberOfLines={2}
        className="shrink-0 text-secondary text-text-muted"
      >
        {label}
      </Text>
      <Text className="flex-1 text-end text-secondary tabular-nums text-text">
        {value}
      </Text>
    </View>
  );
}
// A label and its value on one line, the value end-aligned in tabular figures, read as one: K4 and K5's facts and K5's route.

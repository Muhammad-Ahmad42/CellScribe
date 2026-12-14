import { Text, View } from "react-native";

type RuleRowProps = { label: string; value: string };

export function RuleRow({ label, value }: RuleRowProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      className="flex-row flex-wrap gap-x-3 gap-y-1"
    >
      <Text className="text-secondary text-text-muted">{label}</Text>
      <Text className="flex-1 text-body-mobile text-text">{value}</Text>
    </View>
  );
}
// The RuleRow (P14): a label and its value on one line, wrapping the value under it at large font sizes.

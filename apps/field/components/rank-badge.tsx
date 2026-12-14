import { Text, View } from "react-native";

type RankBadgeProps = { value: number };

export function RankBadge({ value }: RankBadgeProps) {
  return (
    <View className="h-rank-badge w-rank-badge shrink-0 items-center justify-center rounded-rank-badge bg-primary-soft">
      <Text className="text-label tabular-nums text-primary-text">{value}</Text>
    </View>
  );
}
// The RankBadge (P14): a test point's number in a small round badge with tabular figures.

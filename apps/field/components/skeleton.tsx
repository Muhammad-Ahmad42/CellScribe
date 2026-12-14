import { View } from "react-native";

type SkeletonProps = {
  shape?: string;
  row?: boolean;
};

export function Skeleton({ shape = "h-4 w-full", row = false }: SkeletonProps) {
  if (!row) return <View className={`rounded-md bg-surface-3 ${shape}`} />;
  return (
    <View
      accessible
      accessibilityState={{ busy: true }}
      className="w-full px-4 py-1"
    >
      <View className="min-h-target-field w-full rounded-md bg-surface-3" />
    </View>
  );
}
// The Skeleton: a grey block in a given shape standing in for text or a card, or a 48 dp row read as busy, while data loads.

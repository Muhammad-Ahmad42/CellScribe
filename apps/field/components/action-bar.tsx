import type { ComponentProps } from "react";
import { Text, View } from "react-native";

import { Button } from "./button";

type BarButton = Omit<ComponentProps<typeof Button>, "kind" | "size" | "block">;

type ActionBarProps = {
  primary: BarButton;
  secondary?: BarButton & { kind?: "secondary" | "tertiary" };
  hint?: string;
};

export function ActionBar({ primary, secondary, hint }: ActionBarProps) {
  return (
    <View className="w-full gap-2 border-t border-border bg-surface-1 px-4 py-3">
      {secondary ? (
        <Button
          {...secondary}
          kind={secondary.kind ?? "secondary"}
          size="lg"
          block
        />
      ) : null}
      <Button {...primary} kind="primary" size="lg" block />
      {hint ? <Text className="text-meta text-text-muted">{hint}</Text> : null}
    </View>
  );
}
// The ActionBar (K4 §5): one primary Button and at most one secondary above it, full width at the bottom, with a hint line.

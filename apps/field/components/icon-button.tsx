import { Pressable } from "react-native";

import { hitSlopFor, metrics } from "@/lib/theme/metrics";

import { Icon, type Glyph } from "./icon";

type IconButtonProps = {
  glyph: Glyph;
  label: string;
  onPress: () => void;
  outline?: boolean;
};

export function IconButton({
  glyph,
  label,
  onPress,
  outline = false,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={hitSlopFor(metrics.controlSm)}
      onPress={onPress}
      className={`h-control-sm w-control-sm items-center justify-center rounded-control-sm active:bg-surface-3 ${outline ? "border border-control-edge bg-control-fill" : ""}`}
    >
      <Icon glyph={glyph} size="lg" />
    </Pressable>
  );
}
// The IconButton: a labelled icon whose hit slop reaches the 48 dp target (06c §8.1).

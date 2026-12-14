import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { hitSlopFor, metrics } from "@/lib/theme/metrics";

import { Icon, type Glyph } from "./icon";

export type ButtonKind = "primary" | "secondary" | "tertiary" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const KINDS: Record<
  ButtonKind,
  { box: string; label: string; pressed: string }
> = {
  primary: {
    box: "bg-primary",
    label: "text-on-primary font-semibold",
    pressed: "bg-primary-pressed",
  },
  secondary: {
    box: "border border-control-edge bg-control-fill",
    label: "text-text",
    pressed: "bg-surface-3",
  },
  tertiary: {
    box: "bg-transparent",
    label: "text-primary-text",
    pressed: "bg-primary-soft",
  },
  danger: {
    box: "bg-danger",
    label: "text-on-danger font-semibold",
    pressed: "bg-danger-pressed",
  },
};

const SIZES: Record<ButtonSize, { box: string; label: string }> = {
  sm: {
    box: "min-h-control-sm rounded-control-sm px-3",
    label: "text-control",
  },
  md: { box: "min-h-target-field rounded-md px-4", label: "text-control-lg" },
  lg: {
    box: "min-h-target-field rounded-control-lg px-btn-lg-inline",
    label: "text-control-lg",
  },
};

type ButtonProps = {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  size?: ButtonSize;
  block?: boolean;
  loading?: boolean;
  disabled?: boolean;
  reason?: string;
  icon?: Glyph;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  kind = "secondary",
  size = "md",
  block = false,
  loading = false,
  disabled = false,
  reason,
  icon,
  accessibilityHint,
}: ButtonProps) {
  const inactive = disabled || loading;
  const look = KINDS[kind];
  const shape = SIZES[size];
  const slop = size === "sm" ? hitSlopFor(metrics.controlSm) : 0;
  return (
    <View className={block ? "w-full gap-1" : "gap-1"}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={reason ?? accessibilityHint}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        hitSlop={slop}
        onPress={onPress}
        className={`flex-row items-center justify-center gap-2 ${shape.box} ${disabled ? "bg-surface-3" : look.box} ${block ? "w-full" : "self-start"}`}
      >
        {({ pressed }) => (
          <View
            className={`flex-row items-center justify-center gap-2 ${pressed && !inactive ? look.pressed : ""}`}
          >
            {loading ? (
              <ActivityIndicator size="small" className={look.label} />
            ) : icon ? (
              <Icon
                glyph={icon}
                className={disabled ? "text-text-disabled" : look.label}
              />
            ) : null}
            <Text
              numberOfLines={2}
              className={`shrink ${shape.label} ${disabled ? "text-text-disabled" : look.label}`}
            >
              {label}
            </Text>
          </View>
        )}
      </Pressable>
      {disabled && reason ? (
        <Text className="text-meta text-text-muted">{reason}</Text>
      ) : null}
    </View>
  );
}
// The Button (cs-btn on the phone): four kinds, three sizes, 48 dp targets, a loading form and a disabled reason under it.

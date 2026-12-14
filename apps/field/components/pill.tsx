import { Text, View } from "react-native";

import { Icon, type Glyph } from "./icon";

export type PillTone =
  "critical" | "warning" | "success" | "neutral" | "primary" | "outline";

const TONES: Record<PillTone, { box: string; text: string }> = {
  critical: { box: "bg-critical-soft", text: "text-critical" },
  warning: { box: "bg-warning-soft", text: "text-warning" },
  success: { box: "bg-success-soft", text: "text-success" },
  neutral: { box: "bg-neutral-soft", text: "text-neutral" },
  primary: { box: "bg-primary-soft", text: "text-primary-text" },
  outline: {
    box: "border border-border bg-transparent",
    text: "text-text-muted",
  },
};

type PillProps = {
  label: string;
  tone?: PillTone;
  size?: "md" | "sm";
  icon?: Glyph;
};

export function Pill({
  label,
  tone = "neutral",
  size = "md",
  icon,
}: PillProps) {
  const look = TONES[tone];
  const shape =
    size === "sm" ? "min-h-pill-sm px-pill-sm-pad" : "min-h-pill px-2";
  return (
    <View
      accessible
      accessibilityLabel={label}
      className={`shrink-0 flex-row items-center gap-1 self-start rounded-full ${shape} ${look.box}`}
    >
      {icon ? <Icon glyph={icon} size="sm" className={look.text} /> : null}
      <Text
        numberOfLines={1}
        className={`${size === "sm" ? "text-mark" : "text-label"} ${look.text}`}
      >
        {label}
      </Text>
    </View>
  );
}
// The Pill (cs-pill on the phone): six tones, two sizes, and a status icon beside the word, never colour alone.

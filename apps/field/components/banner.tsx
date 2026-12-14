import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
} from "lucide-react-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "./button";
import { Icon, type Glyph } from "./icon";

export type BannerTone = "info" | "warning" | "critical" | "success";

const TONES: Record<BannerTone, { box: string; mark: string; glyph: Glyph }> = {
  info: { box: "bg-tint", mark: "text-primary-text", glyph: Info },
  warning: {
    box: "bg-warning-soft",
    mark: "text-warning",
    glyph: TriangleAlert,
  },
  critical: {
    box: "bg-critical-soft",
    mark: "text-critical",
    glyph: CircleAlert,
  },
  success: { box: "bg-success-soft", mark: "text-success", glyph: CircleCheck },
};

type BannerProps = {
  tone?: BannerTone;
  compact?: boolean;
  children: ReactNode;
  lead?: string;
  detail?: ReactNode;
  action?: { label: string; onPress: () => void };
};

export function Banner({
  tone = "info",
  compact = false,
  children,
  lead,
  detail,
  action,
}: BannerProps) {
  const look = TONES[tone];
  return (
    <View
      accessibilityRole={tone === "critical" ? "alert" : undefined}
      accessibilityLiveRegion="polite"
      className={`flex-row items-start gap-banner rounded-md ${compact ? "px-3 py-banner-compact" : "px-banner-inline py-3"} ${look.box}`}
    >
      <Icon glyph={look.glyph} size="lg" className={look.mark} />
      <View className="flex-1 gap-2">
        <Text className="text-body-mobile text-text">
          {lead ? <Text className="font-semibold">{`${lead} `}</Text> : null}
          {children}
        </Text>
        {detail ? (
          <Text className="text-meta text-text-muted">{detail}</Text>
        ) : null}
        {action ? (
          <Button
            kind="tertiary"
            size="sm"
            label={action.label}
            onPress={action.onPress}
          />
        ) : null}
      </View>
    </View>
  );
}
// The Banner (cs-banner on the phone): four tones with their icon, compact, a bold lead, a detail line and one action.

import { Check } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Icon } from "@/components/icon";

import { useSessionFormat } from "../hooks/use-session-format";
import type { TestPoint } from "../schemas/session";

export type PointState = "done" | "next" | "waiting" | "stopped";

type PointRowProps = {
  point: TestPoint;
  state: PointState;
  selected: boolean;
  onSelect: () => void;
  disabled: boolean;
};

export function PointRow({
  point,
  state,
  selected,
  onSelect,
  disabled,
}: PointRowProps) {
  const t = useTranslations("session.tests");
  const format = useSessionFormat();
  const far = format.distance(point.distance_m);
  const meta = t(`pointStates.${state}`, {
    distance: `${far.value} ${far.unit}`,
  });
  const title = t("point", { k: point.number });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("pointSpoken", { k: point.number, state: meta })}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onSelect}
      className="min-h-target-field w-full flex-row items-center gap-3 border-b border-border bg-surface-1 px-4 py-2 active:bg-surface-2"
    >
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={1}
          className="text-body-mobile font-semibold text-text"
        >
          {title}
        </Text>
        <Text numberOfLines={2} className="text-secondary text-text-muted">
          {meta}
        </Text>
      </View>
      {selected ? (
        <Icon glyph={Check} size="lg" className="text-primary-text" />
      ) : null}
    </Pressable>
  );
}
// One test point on K5: "Point {k}", its state ("Done", "Next · 140 m away", "Waiting", "Stopped") and a check when selected.

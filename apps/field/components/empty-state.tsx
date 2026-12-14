import { Text, View } from "react-native";

import { Button } from "./button";
import { Icon, type Glyph } from "./icon";

type EmptyStateProps = {
  icon: Glyph;
  title: string;
  body?: string;
  action?: { label: string; onPress: () => void };
  detail?: string;
};

export function EmptyState({
  icon,
  title,
  body,
  action,
  detail,
}: EmptyStateProps) {
  return (
    <View className="w-full items-center gap-3 px-4 py-8">
      <View className="h-icon-tile w-icon-tile items-center justify-center rounded-lg bg-surface-2">
        <Icon glyph={icon} size="xl" className="text-text-muted" />
      </View>
      <Text
        accessibilityRole="header"
        className="text-center text-section-heading text-text"
      >
        {title}
      </Text>
      {body ? (
        <Text className="text-center text-body-mobile text-text-muted">
          {body}
        </Text>
      ) : null}
      {action ? (
        <Button
          kind="secondary"
          size="sm"
          label={action.label}
          onPress={action.onPress}
        />
      ) : null}
      {detail ? (
        <Text className="text-center text-meta text-text-muted">{detail}</Text>
      ) : null}
    </View>
  );
}
// The EmptyState: an icon tile, a heading, a line and one small action, centred; ErrorState reuses it with its detail line.

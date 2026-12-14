import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon } from "./icon";

type ListRowProps = {
  title: string;
  meta?: string;
  value?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function ListRow({
  title,
  meta,
  value,
  leading,
  trailing,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: ListRowProps) {
  const label =
    accessibilityLabel ?? [title, value, meta].filter(Boolean).join(", ");
  const body = (
    <>
      {leading}
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={2}
          className="text-body-mobile font-semibold text-text"
        >
          {title}
        </Text>
        {value ? (
          <Text numberOfLines={2} className="text-body-mobile text-text">
            {value}
          </Text>
        ) : null}
        {meta ? (
          <Text numberOfLines={2} className="text-secondary text-text-muted">
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? (
        <Icon glyph={ChevronRight} size="lg" className="text-text-muted" />
      ) : null}
    </>
  );
  const row = "min-h-target-field w-full flex-row items-center gap-3 px-4 py-3";
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} className={row}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      className={`${row} active:bg-surface-2`}
    >
      {body}
    </Pressable>
  );
}
// The ListRow: a title with an optional value and meta line, leading and trailing parts, and a chevron when it opens something.

import { ArrowLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { IconButton } from "./icon-button";

type PageHeaderProps = {
  title: string;
  line?: string;
  back?: { label: string; onPress: () => void };
  leading?: ReactNode;
  end?: ReactNode;
};

export function PageHeader({
  title,
  line,
  back,
  leading,
  end,
}: PageHeaderProps) {
  return (
    <View className="w-full gap-4">
      {back || end ? (
        <View className="flex-row items-center justify-between">
          {back ? (
            <IconButton
              glyph={ArrowLeft}
              label={back.label}
              onPress={back.onPress}
            />
          ) : (
            <View />
          )}
          {end}
        </View>
      ) : null}
      {leading}
      <View className="gap-1">
        <Text accessibilityRole="header" className="text-page-title text-text">
          {title}
        </Text>
        {line ? (
          <Text className="text-body-mobile text-text-muted">{line}</Text>
        ) : null}
      </View>
    </View>
  );
}
// The PageHeader, phone form: an optional back button and end action, an optional logo, the h1 and its Mist line.

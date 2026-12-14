import type { ReactNode } from "react";
import { Text, View } from "react-native";

type SettingRowProps = {
  label: string;
  help?: string;
  children: ReactNode;
  stacked?: boolean;
};

export function SettingRow({
  label,
  help,
  children,
  stacked = false,
}: SettingRowProps) {
  return (
    <View className="w-full gap-2 px-4 py-3">
      <View
        className={
          stacked
            ? "gap-2"
            : "min-h-target-field flex-row flex-wrap items-center justify-between gap-3"
        }
      >
        <Text
          numberOfLines={2}
          className="shrink text-body-mobile font-semibold text-text"
        >
          {label}
        </Text>
        {children}
      </View>
      {help ? <Text className="text-meta text-text-muted">{help}</Text> : null}
    </View>
  );
}
// A setting's row: its label, its control beside it or under it, and its help in Mist.

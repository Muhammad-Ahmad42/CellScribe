import { Switch as NativeSwitch, Text, View } from "react-native";

import { useThemeColors } from "@/lib/theme/colors";

type SwitchProps = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  help?: string;
  disabled?: boolean;
};

export function Switch({
  label,
  value,
  onChange,
  help,
  disabled = false,
}: SwitchProps) {
  const colors = useThemeColors();
  return (
    <View className="min-h-target-field w-full flex-row items-center gap-3">
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={2}
          className="text-body-mobile font-semibold text-text"
        >
          {label}
        </Text>
        {help ? (
          <Text className="text-meta text-text-muted">{help}</Text>
        ) : null}
      </View>
      <NativeSwitch
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityHint={help}
        accessibilityState={{ checked: value, disabled }}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        thumbColor={colors.switchThumb}
        trackColor={{ false: colors.borderStrong, true: colors.primaryFill }}
        ios_backgroundColor={colors.borderStrong}
        className="min-h-target-field"
      />
    </View>
  );
}
// The Switch (cs-switch on the phone): the system switch in the theme's colours, its label and help beside it, in a 48 dp row.

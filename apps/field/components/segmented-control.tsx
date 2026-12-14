import { Pressable, Text, View } from "react-native";

export type SegmentOption<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="w-full flex-row flex-wrap gap-seg rounded-md bg-surface-3 p-seg-track"
    >
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: chosen }}
            onPress={() => onChange(option.value)}
            className={`min-h-target-field grow basis-0 items-center justify-center rounded-seg-item px-3 ${chosen ? "bg-surface-1 shadow-raised" : "bg-transparent"}`}
          >
            <Text
              numberOfLines={2}
              className={`shrink text-center text-control ${chosen ? "text-text" : "text-text-muted"}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
// The SegmentedControl (cs-seg on the phone): a choice of two or three in a track, read as a radio group, each segment 48 dp high.

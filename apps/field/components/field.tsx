import type { ReactNode } from "react";
import { Text, View } from "react-native";

type FieldProps = {
  label: string;
  help?: string;
  error?: string | null;
  children: ReactNode;
};

export function Field({ label, help, error, children }: FieldProps) {
  return (
    <View className="w-full gap-field">
      <Text className="text-label text-text">{label}</Text>
      {children}
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="text-secondary text-critical"
        >
          {error}
        </Text>
      ) : help ? (
        <Text className="text-secondary text-text-muted">{help}</Text>
      ) : null}
    </View>
  );
}
// The Field: a label above its input, then the error or the help line under it.

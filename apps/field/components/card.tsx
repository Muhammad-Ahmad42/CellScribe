import type { ReactNode } from "react";
import { Text, View } from "react-native";

type CardProps = {
  title?: string;
  children: ReactNode;
  flush?: boolean;
};

export function Card({ title, children, flush = false }: CardProps) {
  return (
    <View
      className={`w-full gap-3 rounded-lg border border-border bg-surface-1 shadow-card ${flush ? "py-2" : "p-4"}`}
    >
      {title ? (
        <Text
          accessibilityRole="header"
          className={`text-section-heading text-text ${flush ? "px-4 pt-2" : ""}`}
        >
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}
// The Card: a solid surface with the card shadow from the tokens, which NativeWind turns into iOS shadow props and Android elevation.

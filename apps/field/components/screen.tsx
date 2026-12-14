import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

type ScreenProps = {
  children: ReactNode;
  bar?: ReactNode;
  scroll?: boolean;
  keyboard?: boolean;
  edges?: Edge[];
};

const COLUMN = "w-full max-w-shell-content self-center";

export function Screen({
  children,
  bar,
  scroll = true,
  keyboard = false,
  edges = ["top", "bottom"],
}: ScreenProps) {
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="grow px-4 pb-6 pt-8"
    >
      <View className={`${COLUMN} gap-6`}>{children}</View>
    </ScrollView>
  ) : (
    <View className={`flex-1 ${COLUMN}`}>{children}</View>
  );
  const content = (
    <>
      <View className="flex-1">{body}</View>
      {bar ? <View className={COLUMN}>{bar}</View> : null}
    </>
  );
  return (
    <SafeAreaView edges={edges} className="flex-1 bg-bg">
      {keyboard ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
// The Screen frame (06c §8.1): the safe area, one column at most 560 wide, a scrolling body, the keyboard-aware form and the bottom bar.

import type { ReactNode } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useReduceMotion } from "@/lib/theme/use-reduce-motion";
import { SafeAreaView } from "react-native-safe-area-context";

type SheetProps = {
  open: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
};

export function Sheet({
  open,
  title,
  closeLabel,
  onClose,
  children,
  actions,
}: SheetProps) {
  const reduceMotion = useReduceMotion();
  return (
    <Modal
      visible={open}
      transparent
      animationType={reduceMotion ? "fade" : "slide"}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={onClose}
          className="absolute inset-0 bg-scrim"
        />
        <SafeAreaView
          edges={["bottom"]}
          className="w-full rounded-t-sheet bg-surface-1"
        >
          <View className="w-full max-w-shell-content gap-4 self-center px-4 pb-4">
            <View className="h-sheet-head items-center justify-center">
              <View className="h-sheet-handle-h w-sheet-handle rounded-full bg-border-strong" />
            </View>
            <Text
              accessibilityRole="header"
              className="text-section-heading text-text"
            >
              {title}
            </Text>
            <View className="gap-3">{children}</View>
            {actions ? <View className="gap-2">{actions}</View> : null}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
// The Sheet: a bottom panel over the scrim with its handle, title, body and actions; it fades instead of sliding with reduce motion.

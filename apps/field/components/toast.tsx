import { CircleAlert, CircleCheck, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  LayoutAnimation,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";

import { hitSlopFor, metrics } from "@/lib/theme/metrics";

import { Icon } from "./icon";

export type ToastTone = "status" | "alert";

type ToastProps = {
  message: string;
  dismissLabel: string;
  onHide: () => void;
  tone?: ToastTone;
  lifetime?: number;
  action?: { label: string; onPress: () => void };
};

function fade(): void {
  LayoutAnimation.configureNext(
    LayoutAnimation.create(metrics.duration.panel, "easeOut", "opacity"),
  );
}

function useStay(message: string, lifetime: number, onHide: () => void) {
  useState(fade);
  const hide = useRef(onHide);
  useEffect(() => {
    hide.current = onHide;
  }, [onHide]);
  useEffect(() => {
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(message);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    void AccessibilityInfo.getRecommendedTimeoutMillis(lifetime).then(
      (wait?: number) => {
        if (live)
          timer = setTimeout(
            () => (fade(), hide.current()),
            Math.max(wait ?? 0, lifetime),
          );
      },
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [message, lifetime]);
}

export function Toast({
  message,
  dismissLabel,
  onHide,
  tone = "status",
  lifetime = metrics.duration.toast,
  action,
}: ToastProps) {
  useStay(message, lifetime, onHide);
  const alert = tone === "alert";
  const dismiss = () => (fade(), onHide());
  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 w-full px-4 pb-4"
    >
      <View
        accessibilityRole={alert ? "alert" : "text"}
        accessibilityLiveRegion={alert ? "assertive" : "polite"}
        className="min-h-target-field w-full flex-row items-center gap-3 rounded-md bg-inverse ps-4 shadow-raised"
      >
        <Icon
          glyph={alert ? CircleAlert : CircleCheck}
          size="lg"
          className="text-on-inverse"
        />
        <Text className="flex-1 py-3 text-body-mobile text-on-inverse">
          {message}
        </Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            onPress={action.onPress}
            className="min-h-target-field justify-center px-2"
          >
            <Text
              numberOfLines={1}
              className="shrink text-control font-semibold text-on-inverse"
            >
              {action.label}
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dismissLabel}
          hitSlop={hitSlopFor(metrics.icon.lg)}
          onPress={dismiss}
          className="min-h-target-field min-w-target-field items-center justify-center"
        >
          <Icon glyph={X} size="lg" className="text-on-inverse" />
        </Pressable>
      </View>
    </View>
  );
}
// The Toast (cs-toast on the phone): a short-lived notice in the inverse colour at the foot, announced, fading in and out with no movement.

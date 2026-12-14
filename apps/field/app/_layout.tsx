import "@/lib/i18n/polyfills";
import "@cellscribe/tokens/native/nativewind.css";
import "@/lib/theme/interop";
import "@/lib/sync/register";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ScenarioMenu } from "@/components/scenario-menu";
import { FieldIntlProvider } from "@/lib/i18n/intl-provider";
import { useBootSession, useSessionStatus } from "@/lib/session/hooks";
import { applyStoredTheme } from "@/lib/theme/theme-store";

export default function RootLayout() {
  const status = useSessionStatus();
  const boot = useBootSession();
  useEffect(() => {
    applyStoredTheme();
    void boot();
  }, [boot]);
  if (status === "loading") return null;
  return (
    <SafeAreaProvider>
      <FieldIntlProvider>
        <StatusBar />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={status === "enrolled"}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={status === "tooOld"}>
            <Stack.Screen name="update" />
          </Stack.Protected>
          <Stack.Protected guard={status === "signedOut" || status === "expired"}>
            <Stack.Screen name="sign-in" />
          </Stack.Protected>
        </Stack>
        <ScenarioMenu />
      </FieldIntlProvider>
    </SafeAreaProvider>
  );
}
// The root layout: the phone theme, copy, safe areas, and the session guard that opens sign-in, /update or the app.

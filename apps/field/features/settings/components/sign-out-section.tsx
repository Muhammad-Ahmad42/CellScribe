import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { useDeviceSession } from "@/lib/session/hooks";
import { useSyncNow, useSyncRunning } from "@/lib/sync/hooks";

import { useOpenSignOut } from "../hooks/use-settings";
import { useSignOutState } from "../hooks/use-sign-out-state";
import { announce } from "../lib/announce";
import { SignOutBanner } from "./sign-out-banner";

export function SignOutSection() {
  const t = useTranslations("settings.signOut");
  const router = useRouter();
  const state = useSignOutState();
  const syncNow = useSyncNow();
  const running = useSyncRunning();
  const openSignOut = useOpenSignOut();
  const workspaceName = useDeviceSession()?.workspace.name ?? "";
  const runSync = async () => {
    const problem = await syncNow();
    announce(
      problem ? t("syncFailed", { cause: problem.title }) : t("syncDone"),
    );
  };
  return (
    <Card title={t("title")}>
      <Text className="text-body-mobile text-text">{t("line")}</Text>
      {state.connected ? null : (
        <Text className="text-body-mobile text-text">
          {t("needsConnectionLine", { workspaceName })}
        </Text>
      )}
      <SignOutBanner state={state} />
      {state.showSyncNow ? (
        <View className="gap-1">
          <Button
            kind="secondary"
            label={running ? t("syncing") : t("syncNow")}
            loading={running}
            onPress={() => void runSync()}
          />
          {state.wifiHold ? (
            <Text className="text-meta text-text-muted">{t("wifiHold")}</Text>
          ) : null}
        </View>
      ) : null}
      {state.showOpenQueue ? (
        <Button
          kind="secondary"
          label={t("openQueue")}
          onPress={() => router.navigate("/sync")}
        />
      ) : null}
      <Button
        kind="secondary"
        label={t("signOut")}
        disabled={state.reason !== null}
        reason={state.reason ? t(`reasons.${state.reason}`) : undefined}
        onPress={openSignOut}
      />
    </Card>
  );
}
// K9's Sign out section: what signing out costs, the banner for unsynced items, "Sync now" or "Open sync queue", and "Sign out".

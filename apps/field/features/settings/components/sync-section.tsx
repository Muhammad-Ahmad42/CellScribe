import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { Switch } from "@/components/switch";
import { useSetWifiOnly, useSyncSummary } from "@/lib/sync/hooks";

import { announce } from "../lib/announce";

export function SyncSection() {
  const t = useTranslations("settings.sync");
  const summary = useSyncSummary();
  const setWifiOnly = useSetWifiOnly();
  const wifiOnly = summary?.wifi_only ?? false;
  const change = (next: boolean) => {
    setWifiOnly(next);
    announce(next ? t("nowWifi") : t("nowMobile"));
  };
  return (
    <Card title={t("title")} flush>
      <View className="w-full px-4 py-3">
        <Switch
          label={t("wifiOnly")}
          help={t("wifiOnlyHelp")}
          value={wifiOnly}
          onChange={change}
        />
      </View>
    </Card>
  );
}
// K9's Sync section: "Upload on Wi-Fi only" as the kit Switch, shared with K8 through the sync store.

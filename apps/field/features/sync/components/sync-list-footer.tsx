import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { WifiOnlyRow } from "./wifi-only-row";

type SyncListFooterProps = {
  wifiOnly: boolean | null;
  onWifiOnly: (value: boolean) => void;
};

export function SyncListFooter({ wifiOnly, onWifiOnly }: SyncListFooterProps) {
  const t = useTranslations("sync");
  return (
    <View className="w-full gap-4 pt-4">
      {wifiOnly === null ? null : (
        <WifiOnlyRow value={wifiOnly} onChange={onWifiOnly} />
      )}
      <Text className="text-secondary text-text-muted">{t("foot")}</Text>
    </View>
  );
}
// The foot of K8's list: the Wi-Fi-only setting and the line on what the phone keeps.

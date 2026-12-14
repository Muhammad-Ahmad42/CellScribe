import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Card } from "@/components/card";

import {
  useAskPermission,
  useOpenNotificationSettings,
  usePermission,
} from "../hooks/use-settings";
import { SettingRow } from "./setting-row";

export function NotificationsSection() {
  const t = useTranslations("settings.notifications");
  const permission = usePermission();
  const ask = useAskPermission();
  const openSettings = useOpenNotificationSettings();
  if (!permission) return null;
  const on = permission === "granted";
  const help = on
    ? t("helpOn")
    : permission === "denied"
      ? t("helpDenied")
      : t("helpOff");
  return (
    <Card title={t("title")} flush>
      <SettingRow label={t("row")} help={help}>
        <Text numberOfLines={1} className="shrink text-body-mobile text-text">
          {on ? t("on") : t("off")}
        </Text>
      </SettingRow>
      {on ? null : (
        <View className="px-4 pb-3">
          {permission === "undetermined" ? (
            <Button
              kind="secondary"
              label={t("turnOn")}
              onPress={() => void ask()}
            />
          ) : (
            <Button
              kind="tertiary"
              label={t("openSettings")}
              onPress={() => void openSettings()}
            />
          )}
        </View>
      )}
    </Card>
  );
}
// K9's Notifications section: the permission as "On" or "Off", with "Turn on notifications" or "Open settings".

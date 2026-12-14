import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { traceReference } from "@/lib/http/problem";
import { useWorkspaceZone } from "@/lib/session/hooks";

import {
  useDeviceDetails,
  useIsConnected,
  useRefreshDetails,
  useRefreshError,
  useRefreshing,
} from "../hooks/use-settings";
import { timeParts } from "../lib/times";

export function AccountStatus() {
  const t = useTranslations("settings.account");
  const tc = useTranslations("common");
  const connected = useIsConnected();
  const details = useDeviceDetails();
  const error = useRefreshError();
  const refreshing = useRefreshing();
  const refresh = useRefreshDetails();
  const zone = useWorkspaceZone() ?? "UTC";
  if (!connected && details) {
    const time = timeParts(details.checked_at, zone).time;
    return (
      <Text className="px-4 text-meta text-text-muted">
        {t("lastChecked", { time })}
      </Text>
    );
  }
  if (!error) return null;
  const trace = traceReference(error);
  return (
    <View className="gap-1 px-4">
      <Text className="text-meta text-text-muted">{t("refreshFailed")}</Text>
      {trace ? (
        <Text className="text-meta text-text-muted">
          {tc("reference", { traceId: trace })}
        </Text>
      ) : null}
      <Button
        kind="tertiary"
        size="sm"
        label={t("retry")}
        loading={refreshing}
        onPress={() => void refresh()}
      />
    </View>
  );
}
// The line under the Account heading: when the details were last checked offline, or why the refresh failed, with "Retry".

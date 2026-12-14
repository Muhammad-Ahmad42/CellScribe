import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";
import { Skeleton } from "@/components/skeleton";
import { useDeviceSession } from "@/lib/session/hooks";

import { useDeviceDetails } from "../hooks/use-settings";

function hostOf(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
}

export function SpeedTestSection() {
  const t = useTranslations("settings.speedTest");
  const details = useDeviceDetails();
  const workspaceName = useDeviceSession()?.workspace.name ?? "";
  const server = details?.speed_test_server;
  const missing = t("missing", { workspaceName });
  return (
    <Card title={t("title")} flush>
      {!details ? (
        <Skeleton row />
      ) : server ? (
        <ListRow
          title={t("row")}
          value={server.name}
          meta={hostOf(server.url)}
        />
      ) : (
        <ListRow
          title={t("row")}
          value="—"
          meta={missing}
          accessibilityLabel={`${t("row")}, ${missing}`}
        />
      )}
      <Text className="px-4 pb-2 text-meta text-text-muted">{t("help")}</Text>
    </Card>
  );
}
// K9's Speed tests section: the workspace's speed-test server, or a dash with its reason.

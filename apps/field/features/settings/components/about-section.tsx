import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";

import { useServerAddress } from "../hooks/use-server-address";
import { useDeviceDetails } from "../hooks/use-settings";

export function AboutSection() {
  const t = useTranslations("settings.about");
  const router = useRouter();
  const details = useDeviceDetails();
  const host = useServerAddress();
  return (
    <Card title={t("title")} flush>
      <ListRow
        title={t("server")}
        value={details?.server_name ?? "CellScribe"}
        meta={host ?? undefined}
      />
      <ListRow
        title={t("licences")}
        accessibilityHint={t("licencesHint")}
        onPress={() => router.push("/settings/licences")}
      />
    </Card>
  );
}
// K9's About section: the server this phone talks to, and the link to the open-source licences.

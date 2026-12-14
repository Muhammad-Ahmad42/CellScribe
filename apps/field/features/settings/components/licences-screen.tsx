import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";
import { PageHeader } from "@/components/page-header";
import { Screen } from "@/components/screen";

import {
  useLicences,
  useLoadLicences,
  useShowLicence,
} from "../hooks/use-settings";
import { LicenceSheet } from "./licence-sheet";

export function LicencesScreen() {
  const t = useTranslations("settings.licences");
  const tc = useTranslations("common");
  const router = useRouter();
  const licences = useLicences();
  const load = useLoadLicences();
  const show = useShowLicence();
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <Screen>
      <PageHeader
        title={t("title")}
        back={{ label: tc("back"), onPress: () => router.back() }}
      />
      <Text className="text-body-mobile text-text">{t("line")}</Text>
      <Card flush>
        {licences.map((entry) => (
          <ListRow
            key={entry.name}
            title={`${entry.name} ${entry.version}`}
            meta={entry.licence}
            onPress={() => show(entry.name)}
          />
        ))}
      </Card>
      <LicenceSheet />
    </Screen>
  );
}
// The open-source licences screen: one row per part with its licence, each opening its notice.

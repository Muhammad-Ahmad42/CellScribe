import {
  Activity,
  GitCompare,
  MapPin,
  MessageSquare,
  RadioTower,
} from "lucide-react-native";
import { Platform, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Icon, type Glyph } from "@/components/icon";
import { PageHeader } from "@/components/page-header";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { Visit } from "../schemas/visit";

const KIND_ICON: Record<Visit["kind"], Glyph> = {
  issue: Activity,
  complaint: MessageSquare,
  change: GitCompare,
  site: MapPin,
};

type VisitHeaderProps = {
  visit: Visit;
  onBack: () => void;
  onRadio: () => void;
};

export function VisitHeader({ visit, onBack, onRadio }: VisitHeaderProps) {
  const t = useTranslations("visits.visit");
  const format = useVisitFormat();
  const time = format.time(visit.due_at);
  const count = visit.cells.length;
  const radio =
    Platform.OS === "android" ? (
      <Button
        kind="tertiary"
        size="sm"
        icon={RadioTower}
        label={t("radio")}
        onPress={onRadio}
      />
    ) : null;
  return (
    <View className="w-full gap-2">
      <PageHeader
        title={t("title", { site: visit.site.code })}
        back={{ label: t("back"), onPress: onBack }}
        end={radio}
      />
      <Text
        accessibilityLabel={t("dueSpoken", { time, zone: format.zone, count })}
        className="text-secondary tabular-nums text-text-muted"
      >
        {t("due", { time, count })}
      </Text>
      <View className="flex-row items-center gap-2">
        <Icon glyph={KIND_ICON[visit.kind]} className="text-text-muted" />
        <Text numberOfLines={2} className="flex-1 text-secondary text-text">
          {visit.reason}
        </Text>
      </View>
    </View>
  );
}
// K3's header: back to Today, "Radio view" on Android, the title, the due line and the reason with its kind's icon.

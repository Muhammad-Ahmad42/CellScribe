import { CircleAlert, TriangleAlert, Info } from "lucide-react-native";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { Glyph } from "@/components/icon";
import { Pill, type PillTone } from "@/components/pill";

import type { VisitContext } from "../schemas/session";

type Issue = NonNullable<VisitContext["open_issue"]>;

const LOOK: Record<Issue["severity"], { tone: PillTone; glyph: Glyph }> = {
  critical: { tone: "critical", glyph: CircleAlert },
  major: { tone: "warning", glyph: TriangleAlert },
  minor: { tone: "neutral", glyph: Info },
};

export function OpenIssueLine({ issue }: { issue: Issue }) {
  const t = useTranslations("session");
  return (
    <View className="flex-row items-center gap-2">
      <Text numberOfLines={2} className="flex-1 text-secondary text-text">
        {t("radio.openIssue", { kpi: issue.kpi_name })}
      </Text>
      <Pill
        size="sm"
        label={t(`common.severity.${issue.severity}`)}
        tone={LOOK[issue.severity].tone}
        icon={LOOK[issue.severity].glyph}
      />
    </View>
  );
}
// The serving cell's open issue on K4: the KPI's name and its severity pill, an icon and a word.

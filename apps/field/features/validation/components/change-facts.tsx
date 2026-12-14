import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";

import { useValidationFormat } from "../hooks/use-validation-format";
import type { ValidationChange } from "../schemas/validation";

export function ChangeFacts({ change }: { change: ValidationChange }) {
  const t = useTranslations("validation.change");
  const format = useValidationFormat();
  const rows = [
    { key: "what", value: change.summary },
    { key: "reference", value: change.ticket_ref ?? t("noReference") },
    {
      key: "done",
      value: change.done_at ? format.fullDayTime(change.done_at) : t("notDone"),
    },
    {
      key: "window",
      value: t("windowValue", {
        days: change.window_days,
        end: format.dayTime(change.after_window_end),
      }),
    },
  ] as const;
  return (
    <Card title={t("heading")} flush>
      <View>
        {rows.map((row) => (
          <ListRow key={row.key} title={t(row.key)} value={row.value} />
        ))}
      </View>
      <Text className="px-4 pb-2 text-meta text-text-muted">
        {t("zone", { zone: format.zone })}
      </Text>
    </Card>
  );
}
// K7's change card: what was changed, its reference, when it was done and its judging window, with the zone named.

import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";

import { useSessionFormat } from "../hooks/use-session-format";
import type { SessionResult } from "../schemas/results";

export function MarkedPoints({ marked }: { marked: SessionResult["marked"] }) {
  const t = useTranslations("session.result");
  const format = useSessionFormat();
  if (marked.length === 0) return null;
  return (
    <Card title={t("marked")} flush>
      <View>
        {marked.map((row) => (
          <ListRow
            key={row.number}
            title={t("markedRow", { n: row.number })}
            meta={t("markedValue", {
              time: format.time(row.taken_at),
              cell: row.cell,
              rsrp: format.signed(row.rsrp) ?? "—",
            })}
          />
        ))}
      </View>
    </Card>
  );
}
// K6's marked points: one row per point marked on K4, with its time, serving cell and RSRP.

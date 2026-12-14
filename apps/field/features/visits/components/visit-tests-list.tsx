import { CircleCheck, CircleX, Clock, Smartphone } from "lucide-react-native";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import type { Glyph } from "@/components/icon";
import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";
import { Pill, type PillTone } from "@/components/pill";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { VisitSession } from "../schemas/visit";

const LOOK: Record<
  VisitSession["sync_state"],
  { tone: PillTone; glyph: Glyph }
> = {
  saved: { tone: "neutral", glyph: Smartphone },
  waiting: { tone: "neutral", glyph: Clock },
  synced: { tone: "success", glyph: CircleCheck },
  failed: { tone: "critical", glyph: CircleX },
};

type VisitTestsListProps = {
  sessions: VisitSession[];
  onOpen: (sessionId: string) => void;
};

export function VisitTestsList({ sessions, onOpen }: VisitTestsListProps) {
  const t = useTranslations("visits.tests");
  const format = useVisitFormat();
  return (
    <Card title={t("title")} flush={sessions.length > 0}>
      {sessions.length === 0 ? (
        <Text className="text-secondary text-text-muted">{t("none")}</Text>
      ) : null}
      {sessions.map((session) => (
        <ListRow
          key={session.id}
          title={t("row", {
            from: format.time(session.started_at),
            to: format.time(session.ended_at),
            plan: session.plan_name,
          })}
          onPress={() => onOpen(session.id)}
          trailing={
            <Pill
              size="sm"
              label={t(session.sync_state)}
              tone={LOOK[session.sync_state].tone}
              icon={LOOK[session.sync_state].glyph}
            />
          }
        />
      ))}
    </Card>
  );
}
// K3's tests on this visit: one row per saved session with its sync state, opening K6, or "No tests yet."

import { CircleCheck, CirclePlay } from "lucide-react-native";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { ListRow } from "@/components/list-row";
import { Pill } from "@/components/pill";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { Visit } from "../schemas/visit";

type VisitRowProps = {
  visit: Visit;
  offline: boolean;
  onOpen: (visitId: string) => void;
};

function noteFor(
  visit: Visit,
  offline: boolean,
): "detailsMissing" | "detailsDownloading" | "waitingToSync" | null {
  if (!visit.plan) return offline ? "detailsMissing" : "detailsDownloading";
  if (
    visit.state === "done" &&
    visit.sessions.some((session) => session.sync_state !== "synced")
  ) {
    return "waitingToSync";
  }
  return null;
}

export function VisitRow({ visit, offline, onOpen }: VisitRowProps) {
  const t = useTranslations("visits.today");
  const format = useVisitFormat();
  const time = format.time(visit.due_at);
  const site = t("site", { code: visit.site.code });
  const note = noteFor(visit, offline);
  const stateLabel =
    visit.state === "in_progress"
      ? t("inProgress")
      : visit.state === "done"
        ? t("done")
        : null;
  const meta = note ? `${visit.reason}\n${t(note)}` : visit.reason;
  const spoken = [time, site, visit.reason, stateLabel, note ? t(note) : null]
    .filter(Boolean)
    .join(", ");
  return (
    <ListRow
      title={site}
      meta={meta}
      onPress={() => onOpen(visit.id)}
      accessibilityLabel={`${spoken}.`}
      accessibilityHint={t("rowHint")}
      leading={
        <Text
          numberOfLines={1}
          className="shrink-0 text-card-heading tabular-nums text-text"
        >
          {time}
        </Text>
      }
      trailing={
        stateLabel ? (
          <Pill
            size="sm"
            label={stateLabel}
            tone={visit.state === "done" ? "success" : "neutral"}
            icon={visit.state === "done" ? CircleCheck : CirclePlay}
          />
        ) : null
      }
    />
  );
}
// A K2 visit row: the due time, the site, the reason with any note, a state pill and the chevron; one button for TalkBack.

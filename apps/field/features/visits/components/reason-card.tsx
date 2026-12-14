import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { Visit } from "../schemas/visit";
import { ChangeCard } from "./change-card";

type ReasonCardProps = { visit: Visit };

export function ReasonCard({ visit }: ReasonCardProps) {
  const t = useTranslations("visits.reason");
  const format = useVisitFormat();
  if (visit.change) return <ChangeCard change={visit.change} />;
  const complaint = visit.complaint;
  if (!complaint) return null;
  const received = `${format.day(complaint.received_at)} · ${format.time(complaint.received_at)}`;
  return (
    <Card title={t("complaint")}>
      <Text className="text-section-heading text-text">{complaint.place}</Text>
      <Text className="text-body-mobile text-text">
        {t("complaintWindow", {
          summary: complaint.summary,
          from: format.dayNumber(complaint.from_day),
          to: format.day(complaint.to_day),
        })}
      </Text>
      <Text className="text-secondary text-text-muted">
        {t("received", { when: received })}
      </Text>
    </Card>
  );
}
// K3's reason card: the complaint behind the visit (place, window, when received, no customer details), or the change card.

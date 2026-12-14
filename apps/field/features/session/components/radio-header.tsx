import { useTranslations } from "use-intl";

import { PageHeader } from "@/components/page-header";

import { useServingLine } from "../hooks/use-serving-line";
import { pillStateFor } from "../lib/pill-state";
import type { RadioReading } from "../schemas/radio";
import type { FieldSession } from "../schemas/session";
import { SessionStatePill } from "./session-state-pill";

type RadioHeaderProps = {
  title: string;
  reading: RadioReading | null;
  session: FieldSession | null;
  onBack: () => void;
};

export function RadioHeader({
  title,
  reading,
  session,
  onBack,
}: RadioHeaderProps) {
  const t = useTranslations("session.common");
  const line = useServingLine(reading);
  return (
    <PageHeader
      title={title}
      line={line}
      back={{ label: t("back"), onPress: onBack }}
      end={<SessionStatePill state={pillStateFor(session, reading)} />}
    />
  );
}
// The header of K4 and K5: back, the title, "Serving: {cell} · {mode}" and the session's state pill at the end.

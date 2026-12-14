import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react-native";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import { Card } from "@/components/card";
import { EmptyState } from "@/components/empty-state";

import { useValidationFormat } from "../hooks/use-validation-format";
import { useVerdictLine } from "../hooks/use-verdict-line";
import type { VerdictRead, VerdictState } from "../lib/validation-view";
import type { Validation, Verdict } from "../schemas/validation";
import { VerdictPill } from "./verdict-pill";

const bold = (chunks: ReactNode) => (
  <Text className="font-semibold">{chunks}</Text>
);

type VerdictCardProps = {
  state: VerdictState;
  data: Validation;
  verdict: Verdict | null;
  read: VerdictRead;
  readAt: string | null;
  changed: Verdict["state"] | null;
  onRetry: () => void;
};

export function VerdictCard({
  state,
  data,
  verdict,
  read,
  readAt,
  changed,
  onRetry,
}: VerdictCardProps) {
  const t = useTranslations("validation.verdict");
  const tc = useTranslations("common");
  const format = useValidationFormat();
  const line = useVerdictLine(state, data, verdict);
  const judged = data.run?.state === "synced";
  if (judged && read === "error") {
    const retry = { label: tc("tryAgain"), onPress: onRetry };
    return (
      <Card title={t("heading")}>
        <EmptyState
          icon={CircleAlert}
          title={t("errorTitle")}
          body={t("errorBody")}
          action={retry}
        />
      </Card>
    );
  }
  return (
    <Card title={t("heading")}>
      <VerdictPill state={state} />
      <Text className="text-body-mobile text-text">
        {judged && read === "forbidden" ? t("forbidden") : line}
      </Text>
      {state === "fail" ? (
        <Banner tone="critical" compact>
          {t.rich("failed", { b: bold })}
        </Banner>
      ) : null}
      {readAt ? (
        <Text className="text-meta text-text-muted">
          {t("asOf", { time: format.time(readAt) })}
        </Text>
      ) : null}
      <Text
        accessibilityLiveRegion="polite"
        className="text-meta text-text-muted"
      >
        {changed ? t("spoken", { state: t(`states.${changed}`) }) : ""}
      </Text>
    </Card>
  );
}
// K7's verdict card: the pill, its one line, the failed banner, the offline "as of" line, the error state and the live region.

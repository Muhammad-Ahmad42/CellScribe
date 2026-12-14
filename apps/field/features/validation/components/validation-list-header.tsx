import { View } from "react-native";
import { useTranslations } from "use-intl";

import { PageHeader } from "@/components/page-header";

import {
  validationBanner,
  type VerdictRead,
  type VerdictState,
} from "../lib/validation-view";
import type { Validation, Verdict } from "../schemas/validation";
import { ChangeFacts } from "./change-facts";
import { ValidationBanner } from "./validation-banner";
import { ValidationFixtureMenu } from "./validation-fixture-menu";
import { VerdictCard } from "./verdict-card";

type ValidationListHeaderProps = {
  state: VerdictState;
  data: Validation;
  verdict: Verdict | null;
  read: VerdictRead;
  readAt: string | null;
  changed: Verdict["state"] | null;
  canRecord: boolean;
  onBack: () => void;
  onRetry: () => void;
};

export function ValidationListHeader(props: ValidationListHeaderProps) {
  const { data, read, canRecord, onBack } = props;
  const t = useTranslations("validation");
  const subtitle = t("subtitle", {
    site: data.site,
    reference: data.change?.ticket_ref ?? "",
  });
  return (
    <View className="w-full gap-6 pb-6">
      <PageHeader
        title={t("title")}
        line={subtitle}
        back={{ label: t("back"), onPress: onBack }}
      />
      <VerdictCard {...props} />
      <ValidationBanner
        kind={validationBanner(data, read, canRecord)}
        data={data}
      />
      {data.change ? <ChangeFacts change={data.change} /> : null}
      <ValidationFixtureMenu visitId={data.visit_id} />
    </View>
  );
}
// The top of K7's list: the header, the verdict card first, the one banner and the change, above the point cards.

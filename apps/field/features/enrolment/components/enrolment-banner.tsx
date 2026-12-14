import type { ReactNode } from "react";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Banner, type BannerTone } from "@/components/banner";

import type {
  BannerKey,
  EnrolmentBanner as BannerState,
} from "../store/enrolment-store";

const TONES: Record<BannerKey, BannerTone> = {
  offline: "warning",
  unreachable: "critical",
  noBrowser: "critical",
  cancelled: "info",
  refused: "critical",
  serviceDown: "critical",
  misconfigured: "critical",
  tookTooLong: "info",
  otherPerson: "warning",
  rateLimited: "warning",
  signInTooOld: "info",
  signInExpired: "info",
  codeOffline: "warning",
  codeUnreachable: "critical",
  setupFailed: "critical",
};

type EnrolmentBannerProps = {
  banner: BannerState;
  values: Record<string, string | number>;
  action?: { label: string; onPress: () => void };
};

export function EnrolmentBanner({
  banner,
  values,
  action,
}: EnrolmentBannerProps) {
  const t = useTranslations();
  const bold = (chunks: ReactNode) => (
    <Text className="font-semibold">{chunks}</Text>
  );
  return (
    <Banner
      tone={TONES[banner.key]}
      action={action}
      detail={
        banner.reference
          ? t("common.reference", { traceId: banner.reference })
          : undefined
      }
    >
      {t.rich(`enrolment.banner.${banner.key}`, { ...values, b: bold })}
    </Banner>
  );
}
// One K1 banner by its key: the tone, the exact copy with its bold lead, the reference and an optional action.

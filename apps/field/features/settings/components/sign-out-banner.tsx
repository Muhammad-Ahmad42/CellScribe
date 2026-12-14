import type { ReactNode } from "react";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import { traceReference } from "@/lib/http/problem";

import { useSignOutError } from "../hooks/use-settings";
import type { SignOutState } from "../hooks/use-sign-out-state";

const bold = (chunks: ReactNode) => (
  <Text className="font-semibold">{chunks}</Text>
);

export function SignOutBanner({ state }: { state: SignOutState }) {
  const t = useTranslations("settings.signOut");
  const tc = useTranslations("common");
  const error = useSignOutError();
  if (error) {
    const trace = traceReference(error);
    return (
      <Banner
        tone="critical"
        detail={trace ? tc("reference", { traceId: trace }) : undefined}
      >
        {t.rich("signOutFailed", { b: bold })}
      </Banner>
    );
  }
  if (!state.banner) return null;
  return (
    <Banner tone="warning">
      {t.rich(state.banner, { b: bold, count: state.count })}
    </Banner>
  );
}
// The banner of the sign-out section: items waiting, failed or blocked by changed access, or the sign-out that failed.

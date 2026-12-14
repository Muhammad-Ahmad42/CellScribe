import {
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleHelp,
  CircleX,
  Clock,
  CloudOff,
  Hourglass,
} from "lucide-react-native";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import type { Glyph } from "@/components/icon";
import { Pill, type PillTone } from "@/components/pill";

import type { VerdictState } from "../lib/validation-view";

const LOOKS: Record<VerdictState, { tone: PillTone; icon: Glyph }> = {
  baseline_phase: { tone: "neutral", icon: CircleDashed },
  not_run: { tone: "neutral", icon: CircleDashed },
  recording: { tone: "primary", icon: CircleDot },
  waiting_for_sync: { tone: "neutral", icon: CloudOff },
  waiting_for_window: { tone: "neutral", icon: Clock },
  checking: { tone: "neutral", icon: Hourglass },
  pass: { tone: "success", icon: CircleCheck },
  fail: { tone: "critical", icon: CircleX },
  not_enough_data: { tone: "outline", icon: CircleHelp },
};

export function VerdictPill({ state }: { state: VerdictState }) {
  const t = useTranslations("validation.verdict");
  const look = LOOKS[state];
  const label = t(`states.${state}`);
  return (
    <View accessible accessibilityLabel={t("spoken", { state: label })}>
      <Pill label={label} tone={look.tone} icon={look.icon} />
    </View>
  );
}
// D9's verdict pills on the phone, with K7's own: each state an icon and a word, read as "Verdict: {state}".

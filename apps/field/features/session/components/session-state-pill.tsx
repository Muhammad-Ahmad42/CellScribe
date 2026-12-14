import {
  Circle,
  CircleDashed,
  CircleDot,
  CirclePause,
  CloudCheck,
  SignalZero,
  Smartphone,
} from "lucide-react-native";
import { useTranslations } from "use-intl";

import type { Glyph } from "@/components/icon";
import { Pill, type PillTone } from "@/components/pill";

import type { PillState } from "../lib/pill-state";

const LOOK: Record<PillState, { tone: PillTone; glyph: Glyph }> = {
  recording: { tone: "primary", glyph: CircleDot },
  paused: { tone: "neutral", glyph: CirclePause },
  noSignal: { tone: "warning", glyph: SignalZero },
  notRecording: { tone: "outline", glyph: Circle },
  stopped: { tone: "neutral", glyph: CircleDashed },
  saved: { tone: "neutral", glyph: Smartphone },
  synced: { tone: "success", glyph: CloudCheck },
};

export function SessionStatePill({ state }: { state: PillState }) {
  const t = useTranslations("session.common.pill");
  return (
    <Pill label={t(state)} tone={LOOK[state].tone} icon={LOOK[state].glyph} />
  );
}
// The session's state pill (K4 §5, one map for K4 to K8): an icon and a word for recording, paused, no signal, not saved, saved and synced.

import {
  CircleX,
  CloudCheck,
  CloudOff,
  RefreshCw,
  Wifi,
} from "lucide-react-native";
import { useTranslations } from "use-intl";

import type { Glyph } from "@/components/icon";
import { Pill, type PillTone } from "@/components/pill";

import type { SyncStep } from "../schemas/results";

const LOOK: Record<SyncStep, { tone: PillTone; glyph: Glyph }> = {
  waiting: { tone: "neutral", glyph: CloudOff },
  waitingForWifi: { tone: "neutral", glyph: Wifi },
  uploading: { tone: "neutral", glyph: RefreshCw },
  failed: { tone: "critical", glyph: CircleX },
  synced: { tone: "success", glyph: CloudCheck },
};

export function SyncPill({ state }: { state: SyncStep }) {
  const t = useTranslations("session.result.sync");
  return (
    <Pill label={t(state)} tone={LOOK[state].tone} icon={LOOK[state].glyph} />
  );
}
// K6's sync pill once saved, in K8's words: syncs when back online, waiting for Wi-Fi, syncing, couldn't upload, synced.

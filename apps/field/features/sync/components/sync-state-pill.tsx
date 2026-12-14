import {
  Ban,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  Upload,
  Wifi,
  WifiOff,
} from "lucide-react-native";
import { useTranslations } from "use-intl";

import type { Glyph } from "@/components/icon";
import { Pill, type PillTone } from "@/components/pill";

import type { RowState, SyncView } from "../lib/sync-view";

type PillState = Exclude<SyncView, "loading"> | RowState;

const LOOKS: Record<PillState, { tone: PillTone; icon: Glyph }> = {
  waiting: { tone: "neutral", icon: Clock },
  waitingForWifi: { tone: "neutral", icon: Wifi },
  uploading: { tone: "neutral", icon: Upload },
  incomplete: { tone: "warning", icon: CircleAlert },
  failed: { tone: "critical", icon: CircleX },
  synced: { tone: "success", icon: CircleCheck },
  offline: { tone: "neutral", icon: WifiOff },
  stopped: { tone: "critical", icon: Ban },
};

type SyncStatePillProps = {
  state: PillState;
  count?: number;
};

export function SyncStatePill({ state, count = 0 }: SyncStatePillProps) {
  const t = useTranslations("sync.pill");
  const look = LOOKS[state];
  return <Pill tone={look.tone} icon={look.icon} label={t(state, { count })} />;
}
// The sync state Pill of K8: an icon and a word per state, critical when an item couldn't upload.

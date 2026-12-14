import {
  Ban,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  CloudOff,
  RefreshCw,
  Wifi,
} from "lucide-react-native";
import { Pressable, Text } from "react-native";

import type { SyncState } from "@/lib/sync/sync-schema";

import { Icon, type Glyph } from "./icon";

const LOOK: Record<SyncState, { glyph: Glyph; tone: string }> = {
  synced: { glyph: CircleCheck, tone: "text-success" },
  waiting: { glyph: Clock, tone: "text-neutral" },
  waitingForWifi: { glyph: Wifi, tone: "text-neutral" },
  syncing: { glyph: RefreshCw, tone: "text-neutral" },
  offline: { glyph: CloudOff, tone: "text-warning" },
  failed: { glyph: CircleX, tone: "text-critical" },
  stopped: { glyph: Ban, tone: "text-critical" },
};

type SyncStatusProps = {
  state: SyncState;
  line: string;
  hint: string;
  onPress: () => void;
};

export function SyncStatus({ state, line, hint, onPress }: SyncStatusProps) {
  const look = LOOK[state];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={line}
      accessibilityHint={hint}
      accessibilityLiveRegion="polite"
      onPress={onPress}
      className="min-h-target-field w-full flex-row items-center gap-3 border-b border-border bg-surface-1 px-4 py-3 active:bg-surface-2"
    >
      <Icon glyph={look.glyph} size="lg" className={look.tone} />
      <Text numberOfLines={2} className="flex-1 text-secondary text-text">
        {line}
      </Text>
      <Icon glyph={ChevronRight} size="lg" className="text-text-muted" />
    </Pressable>
  );
}
// The SyncStatus (compact): the phone's sync state as an icon and one line, the whole strip opening the sync queue.
